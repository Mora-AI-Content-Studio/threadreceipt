#!/usr/bin/env node
// Checks what search engines and agents rely on, against a live deployment. It never calls X: conversions use the
// synthetic samples, and the one real-looking link is sent as a HEAD request, which the site answers without X.
//
//   node scripts/check-live-site.mjs [base] [old-host ...]
//   node scripts/check-live-site.mjs https://threadreceipt.com threadreceipt.vercel.app www.threadreceipt.com
//
// Exits 1 if any check fails. Prints one line per check.
const base = (process.argv[2] ?? 'https://threadreceipt.com').replace(/\/+$/, '')
const oldHosts = process.argv.slice(3)
const host = new URL(base).host
const SAMPLE = '/ada_example/status/2060000000000000005'
const SAMPLE_THREAD = '/ada_example/status/2060000000000000015?thread=1'

let failed = 0
function check(name, ok, detail = '') {
  if (!ok) failed++
  console.log(`${ok ? 'pass' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`)
}
const get = (path, init = {}) => fetch(path.startsWith('http') ? path : base + path, { redirect: 'manual', ...init })
const text = async (path, init) => {
  const res = await get(path, init)
  return { res, body: await res.text() }
}
const attr = (html, re) => html.match(re)?.[1]

// The page a person and a search engine see.
{
  const { res, body } = await text('/', { headers: { accept: 'text/html' } })
  check('home page answers 200', res.status === 200, String(res.status))
  const title = attr(body, /<title>([^<]*)<\/title>/)
  check(
    'title names X (Twitter) and Markdown',
    /X \(Twitter\)/.test(title ?? '') && /Markdown/.test(title ?? ''),
    title,
  )
  const desc = attr(body, /<meta name="description" content="([^"]*)"/)
  check('meta description is specific', (desc ?? '').length >= 80 && /Twitter/.test(desc ?? ''), desc)
  check('one h1', (body.match(/<h1[\s>]/g) ?? []).length === 1)
  const canonical = attr(body, /<link rel="canonical" href="([^"]*)"/)
  check('canonical is this host', canonical?.replace(/\/$/, '') === base, canonical)
  check('Markdown alternate is linked', body.includes(`type="text/markdown" href="${base}/index.md"`))
  check('favicon is declared', /<link rel="icon"/.test(body))
  check('no noindex on the page', !/<meta name="robots"[^>]*noindex/.test(body) && !res.headers.get('x-robots-tag'))
  const ld = attr(body, /<script type="application\/ld\+json">([^<]*)<\/script>/)
  let graph = null
  try {
    graph = JSON.parse(ld ?? '')
  } catch {}
  check('JSON-LD parses as a WebApplication', graph?.['@type'] === 'WebApplication', graph?.['@type'])
  check('JSON-LD names the author', graph?.author?.['@type'] === 'Person' && Boolean(graph?.author?.name))
  check('author is named on the page too', Boolean(graph?.author?.name) && body.includes(graph.author.name))
  check('footer links the sitemap', body.includes('href="/sitemap.xml"'))

  // Share cards: the tags, and the images fetched the way X and Facebook fetch them.
  const meta = (key) =>
    attr(body, new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`))?.replace(/&amp;/g, '&')
  check('twitter:card is summary_large_image', meta('twitter:card') === 'summary_large_image')
  for (const [tag, agent] of [
    ['og:image', 'facebookexternalhit/1.1'],
    ['twitter:image', 'Twitterbot/1.0'],
  ]) {
    const url = meta(tag)
    check(`${tag} is absolute on this host`, Boolean(url?.startsWith(`${base}/`)), url)
    if (!url) continue
    const img = await get(url, { headers: { 'user-agent': agent } })
    const bytes = new Uint8Array(await img.arrayBuffer())
    const png = bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
    const view = new DataView(bytes.buffer)
    const size = png ? `${view.getUint32(16)}x${view.getUint32(20)}` : 'not a PNG'
    check(`${tag} loads for ${agent.split('/')[0]} at 1200x630`, img.status === 200 && size === '1200x630', size)
    check(`${tag} has alt text`, Boolean(meta(`${tag}:alt`)))
  }
  for (const key of ['og:title', 'og:description', 'og:url', 'twitter:title', 'twitter:description']) {
    check(`${key} is set`, Boolean(meta(key)))
  }

  // The favicon search engines read: the declared .ico must decode (every PNG frame 8-bit RGBA, which Turbopack and
  // some browsers require) and carry a frame larger than 48 px, as Google recommends.
  const icoHref = attr(body, /<link rel="icon" href="([^"]*\.ico[^"]*)"/)
  const ico = icoHref ? new Uint8Array(await (await get(icoHref)).arrayBuffer()) : new Uint8Array()
  const frames = []
  if (ico.length > 6 && ico[2] === 1) {
    const v = new DataView(ico.buffer)
    for (let i = 0; i < v.getUint16(4, true); i++) {
      const e = 6 + 16 * i
      const w = ico[e] || 256
      const off = v.getUint32(e + 12, true)
      const isPng = ico[off + 1] === 0x50
      frames.push({ w, rgba: !isPng || (ico[off + 24] === 8 && ico[off + 25] === 6) })
    }
  }
  check('favicon.ico decodes', frames.length > 0, frames.map((f) => f.w).join(','))
  check(
    'favicon.ico has a frame larger than 48 px',
    frames.some((f) => f.w > 48),
  )
  check('favicon.ico PNG frames are 8-bit RGBA', frames.length > 0 && frames.every((f) => f.rgba))
}

// Files for crawlers and agents.
{
  const { res, body } = await text('/robots.txt')
  check('robots.txt answers', res.status === 200)
  check('robots keeps crawlers off swapped links', /Disallow: \/\*\/status\//.test(body))
  check('robots lets Claude-User fetch', /User-Agent: Claude-User/i.test(body))
  check('robots points to the sitemap', body.includes(`Sitemap: ${base}/sitemap.xml`))
}
{
  const { body } = await text('/sitemap.xml')
  const locs = [...body.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1])
  check(
    'sitemap lists the home page on this host',
    locs.length >= 1 && locs.every((l) => l.startsWith(base)),
    locs.join(' '),
  )
  check('sitemap has no build-time lastmod', !body.includes('<lastmod>'))
}
{
  const { res, body } = await text('/llms.txt')
  check('llms.txt answers as text', res.status === 200 && /text\/plain/.test(res.headers.get('content-type') ?? ''))
  check('llms.txt starts with an H1 and a summary', /^# .+\n\n> /.test(body))
  check('llms.txt explains the link swap', body.includes(`replace \`x.com\` or \`twitter.com\` with \`${host}\``))
}
{
  // The setup guide the page's "Paste this prompt into your coding agent" points at.
  const { res, body } = await text('/setup.md')
  check(
    'setup.md answers as Markdown',
    res.status === 200 && /text\/markdown/.test(res.headers.get('content-type') ?? ''),
  )
  check('setup.md starts with its title', body.startsWith('# Set up threadreceipt'))
  check('setup.md names the plugin install', body.includes('claude plugin install threadreceipt@threadreceipt'))
}
{
  const { res, body } = await text('/', { headers: { accept: 'text/markdown' } })
  check('/ serves Markdown to agents that ask for it', res.status === 200 && body.startsWith('# '))
  check(
    'index.md lists the statuses',
    ['complete', 'partial', 'unknown', 'unavailable'].every((s) => body.includes(`\`${s}\``)),
  )
}

// The link swap and the MCP server, with samples only.
{
  const { res, body } = await text(SAMPLE, { headers: { accept: 'text/markdown' } })
  check('link swap converts a sample', res.status === 200 && body.startsWith('---\nschema_version: 1'))
  check('swap sends the status header', res.headers.get('x-threadreceipt-status') === 'complete')
  check('swap is never indexed', (res.headers.get('x-robots-tag') ?? '').includes('noindex'))
  check('swap is never cached', (res.headers.get('cache-control') ?? '').includes('no-store'))
  check('swap sends nosniff', res.headers.get('x-content-type-options') === 'nosniff')
  const thread = await get(SAMPLE_THREAD, { headers: { accept: 'text/markdown' } })
  check('swap thread sample is never complete', thread.headers.get('x-threadreceipt-status') !== 'complete')
  const head = await get('/someone/status/1234567890', { method: 'HEAD' })
  check('HEAD on a real-looking link never converts', head.status === 503, String(head.status))
}
{
  const res = await get('/api/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
  })
  const body = await res.text()
  check('MCP lists read_post', res.status === 200 && body.includes('"read_post"'))
}

// The MCP Registry's proof of domain control (ADR 0009): served as is, no redirect.
{
  const res = await get('/.well-known/mcp-registry-auth')
  const body = await res.text()
  check('MCP Registry proof is served', res.status === 200 && /^v=MCPv1; k=ed25519; p=\S+/.test(body))
}

// IndexNow's key file (scripts/indexnow.mjs): the key is public by design.
{
  const res = await get('/2c702616260acf0484d47554fd2bdb54.txt')
  check(
    'IndexNow key file is served',
    res.status === 200 && (await res.text()).trim() === '2c702616260acf0484d47554fd2bdb54',
  )
}

// Old hosts redirect here, except the MCP endpoint.
for (const old of oldHosts) {
  const res = await get(`https://${old}/llms.txt?x=1`)
  check(`${old} redirects permanently`, res.status === 308 && res.headers.get('location') === `${base}/llms.txt?x=1`)
  const mcp = await get(`https://${old}/api/mcp`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
  })
  check(`${old} still answers MCP`, mcp.status === 200)
}

console.log(failed ? `\n${failed} failed` : '\nall passed')
process.exit(failed ? 1 : 0)
