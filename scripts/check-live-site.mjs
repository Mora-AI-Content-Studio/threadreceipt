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
