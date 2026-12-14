import { describe, expect, it } from 'vitest'
import { standInFetch } from '../../../fixtures/x-standin.ts'
import type { Recording } from '../src/index.ts'
import { handle, MCP_SERVER_VERSION, READ_POST_TOOL, readPost } from '../src/mcp.ts'
import { loadRecording, manifest } from './helpers.ts'

const TOKEN = 'sekret-token-value-123'

// A fake X API that answers lookups from a fixture recording and records the Authorization header it saw.
function fakeX(caseId: string) {
  const c = manifest.cases.find((x) => x.id === caseId)
  if (!c) throw new Error(caseId)
  const rec = loadRecording(c) as { lookups: Record<string, { status: number; body: unknown }> }
  const auth: string[] = []
  const f = (async (input: URL | string, init?: RequestInit) => {
    const u = new URL(String(input))
    auth.push(new Headers(init?.headers).get('authorization') ?? '')
    const id = /\/2\/tweets\/(\d+)$/.exec(u.pathname)?.[1]
    const res = id ? rec.lookups[id] : undefined
    return new Response(JSON.stringify(res?.body ?? {}), { status: res?.status ?? 404 })
  }) as typeof fetch
  return { f, auth, url: c.url }
}

describe('local MCP server (stdio protocol)', () => {
  it('answers initialize with its name, version and the tools capability', async () => {
    const res = (await handle(
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } },
      TOKEN,
    )) as {
      result: { protocolVersion: string; serverInfo: { name: string; version: string }; capabilities: object }
    }
    expect(res.result.protocolVersion).toBe('2025-06-18')
    expect(res.result.serverInfo).toMatchObject({ name: 'threadreceipt', version: MCP_SERVER_VERSION })
    expect(res.result.capabilities).toHaveProperty('tools')
  })

  it('falls back to a supported protocol version', async () => {
    const res = (await handle({ id: 1, method: 'initialize', params: { protocolVersion: '1999-01-01' } }, TOKEN)) as {
      result: { protocolVersion: string }
    }
    expect(res.result.protocolVersion).toBe('2025-06-18')
  })

  it('lists exactly one read-only tool, the same as the site', async () => {
    const res = (await handle({ id: 2, method: 'tools/list' }, TOKEN)) as { result: { tools: unknown[] } }
    expect(res.result.tools).toEqual([READ_POST_TOOL])
    expect(READ_POST_TOOL.annotations.readOnlyHint).toBe(true)
  })

  it('ignores notifications and rejects unknown methods and tools', async () => {
    expect(await handle({ method: 'notifications/initialized' }, TOKEN)).toBeNull()
    expect(await handle({ id: 3, method: 'resources/list' }, TOKEN)).toMatchObject({ error: { code: -32601 } })
    expect(await handle({ id: 4, method: 'tools/call', params: { name: 'delete_post' } }, TOKEN)).toMatchObject({
      error: { code: -32602 },
    })
  })
})

describe('read_post', () => {
  it('without a token, says where to set it and calls nothing', async () => {
    const { f, auth, url } = fakeX('P01')
    const out = await readPost({ url }, undefined, f)
    expect(out.isError).toBe(true)
    expect(out.content[0]?.text).toMatch(/plugin.*Configure/)
    expect(auth).toEqual([])
  })

  it('rejects bad arguments before any request', async () => {
    const { f, auth } = fakeX('P01')
    expect((await readPost({}, TOKEN, f)).isError).toBe(true)
    expect((await readPost({ url: 'https://x.com/a/status/1', format: 'html' }, TOKEN, f)).isError).toBe(true)
    expect((await readPost({ url: 'https://x.com/a/status/1', thread: 'yes' }, TOKEN, f)).isError).toBe(true)
    expect((await readPost({ url: 'https://example.com/not-x' }, TOKEN, f)).isError).toBe(true)
    expect(auth).toEqual([])
  })

  it('converts a post with the same pipeline as the CLI, sending the token only in the header', async () => {
    const { f, auth, url } = fakeX('P01')
    const out = await readPost({ url }, TOKEN, f)
    const text = out.content[0]?.text ?? ''
    expect(out.isError).toBeUndefined()
    expect(text).toMatch(/^---\nschema_version: 1/)
    expect(text).toContain('status: complete')
    expect(text).toContain('> A plain post with one line of authored text.')
    expect(auth).toEqual([`Bearer ${TOKEN}`])
    expect(text).not.toContain(TOKEN)
  })

  it('returns JSON when asked, and the token never appears in it', async () => {
    const { f, url } = fakeX('P01')
    const out = await readPost({ url, format: 'json' }, TOKEN, f)
    const json = JSON.parse(out.content[0]?.text ?? '{}')
    expect(json.status).toBe('complete')
    expect(out.content[0]?.text).not.toContain(TOKEN)
  })

  it('reports an unavailable post as a result, not a tool error', async () => {
    const { f, url } = fakeX('E01')
    const out = await readPost({ url }, TOKEN, f)
    expect(out.isError).toBeUndefined()
    expect(out.content[0]?.text).toContain('status: unavailable')
  })
})

describe('read_post against the stand-in X API', () => {
  it('reads a thread with a missing middle post and reports the gap', async () => {
    const c = manifest.cases.find((x) => x.id === 'T03')
    if (!c) throw new Error('T03 missing from the manifest')
    const { fetch, paths } = standInFetch(loadRecording(c) as Recording)
    const out = await readPost({ url: c.url, thread: true, format: 'json' }, TOKEN, fetch)
    expect(out.isError).toBeFalsy()
    const r = JSON.parse(out.content[0]?.text ?? '{}')
    expect(r.status).toBe(c.expect.status)
    expect(r.reasons).toEqual(c.expect.reasons)
    expect(paths.some((p) => p.startsWith('/2/tweets/search/all'))).toBe(true)
  })
})
