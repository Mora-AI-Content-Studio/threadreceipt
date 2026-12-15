// What an agent sees: the link swap, /llms.txt, /index.md and robots.txt. The link swap is a transport, so for every
// sample it must return exactly what the page's convertUrl returns.
import { describe, expect, it } from 'vitest'
import robots from '../app/robots'
import { indexMd, llmsTxt, sampleSwapUrl } from '../lib/agent-docs'
import { convertUrl, SAMPLES } from '../lib/convert'
import { respondToSwap } from '../lib/link-swap'
import { STATUS_VIEW } from '../lib/status'

const req = (path: string, accept = 'text/markdown, */*') =>
  new Request(`https://threadreceipt.test${path}`, { headers: { accept } })

describe('link swap', () => {
  for (const s of SAMPLES) {
    it(`${s.id}: same Markdown as the page`, async () => {
      const path = new URL(s.url).pathname
      const res = await respondToSwap(req(`${path}${s.thread ? '?thread=1' : ''}`), path, {})
      const page = await convertUrl(s.url, s.thread)
      if (page.kind !== 'result') throw new Error(`expected a result, got ${page.kind}`)
      expect(res.status).toBe(200)
      expect(res.headers.get('content-type')).toBe('text/markdown; charset=utf-8')
      expect(res.headers.get('x-threadreceipt-status')).toBe(page.result.status)
      expect(res.headers.get('x-robots-tag')).toBe('noindex, nofollow')
      expect(res.headers.get('cache-control')).toBe('private, no-store')
      // The fetch time differs between the two calls; everything else is the same.
      const strip = (md: string) => md.replace(/^fetched_at: .*$/m, '')
      expect(strip(await res.text())).toBe(strip(page.markdown))
    })
  }

  it('returns JSON with ?format=json', async () => {
    const path = new URL(SAMPLES[0]?.url ?? '').pathname
    const res = await respondToSwap(req(`${path}?format=json`), path, {})
    expect(res.headers.get('content-type')).toBe('application/json; charset=utf-8')
    expect(JSON.parse(await res.text()).schemaVersion).toBe(1)
  })

  it('serves browsers the same text as text/plain, so it shows instead of downloading', async () => {
    const path = new URL(SAMPLES[0]?.url ?? '').pathname
    const res = await respondToSwap(req(path, 'text/html,application/xhtml+xml,*/*;q=0.8'), path, {})
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8')
  })

  it('never calls X unless both switches are on, and points to the other ways', async () => {
    const env = { LIVE_CONVERSION: 'on', X_BEARER_TOKEN: 'x' }
    const res = await respondToSwap(req('/someone/status/1234567890'), '/someone/status/1234567890', env)
    expect(res.status).toBe(503)
    const text = await res.text()
    expect(text).toContain('/api/mcp')
    expect(text).toContain('npx threadreceipt')
  })

  it('HEAD and embedded loads never reach the live gate', async () => {
    // A live env whose only budget is zero: reaching the gate reads through FxTwitter alone (ADR 0011), here a closed
    // local port, so the post can't be read or confirmed and the answer is budget-used, not live-off. No network.
    const env = {
      LIVE_LINK_SWAP: 'on',
      LIVE_CONVERSION: 'on',
      X_BEARER_TOKEN: 'x',
      LIVE_BUDGET_USD: '0',
      FXTWITTER_BASE_URL: 'http://127.0.0.1:9',
    }
    const path = '/someone/status/1234567890'
    const head = new Request(`https://threadreceipt.test${path}`, { method: 'HEAD' })
    expect(await (await respondToSwap(head, path, env)).text()).toContain('only the sample posts')
    const img = new Request(`https://threadreceipt.test${path}`, {
      headers: { 'sec-fetch-dest': 'image', 'sec-fetch-mode': 'no-cors' },
    })
    expect(await (await respondToSwap(img, path, env)).text()).toContain('only the sample posts')
    const agent = await respondToSwap(req(path), path, env)
    expect(await agent.text()).toContain('budget is used up')
  })

  it('rejects a path that is not a post', async () => {
    const res = await respondToSwap(req('/someone/status/abc'), '/someone/status/abc', {})
    expect(res.status).toBe(400)
  })
})

describe('agent docs', () => {
  it('llms.txt has the llmstxt.org shape and the swap instruction', () => {
    const txt = llmsTxt({})
    expect(txt.startsWith('# threadreceipt\n\n> ')).toBe(true)
    expect(txt).toContain(sampleSwapUrl())
    expect(txt).toContain('converts the sample posts only')
    const live = { LIVE_LINK_SWAP: 'on', LIVE_CONVERSION: 'on', X_BEARER_TOKEN: 't', LIVE_BUDGET_USD: '5' }
    expect(llmsTxt(live)).not.toContain('sample posts only')
    // The gate would refuse without a token, so the docs must not promise live conversion.
    expect(llmsTxt({ LIVE_LINK_SWAP: 'on', LIVE_CONVERSION: 'on' })).toContain('sample posts only')
  })

  it('index.md lists every status and every reason the core knows', async () => {
    const md = indexMd({})
    for (const s of ['complete', 'partial', 'unknown', 'unavailable'] as const) {
      expect(md).toContain(STATUS_VIEW[s].description)
    }
    const { REASONS } = await import('threadreceipt')
    for (const r of REASONS.filter((x) => x.status !== 'user_supplied')) {
      expect(md).toContain(`\`${r.code}\``)
    }
  })
})

describe('robots.txt', () => {
  it('keeps crawlers off the API and swapped links, and lets user fetchers read swapped links', () => {
    const rules = robots().rules
    if (!Array.isArray(rules)) throw new Error('expected rule groups')
    const all = rules.find((r) => r.userAgent === '*')
    expect(all?.disallow).toEqual(['/api/', '/*/status/', '/i/'])
    const fetchers = rules.find((r) => Array.isArray(r.userAgent) && r.userAgent.includes('Claude-User'))
    expect(fetchers?.disallow).toBe('/api/')
  })
})
