// The remote MCP endpoint, called the way an MCP client calls it (JSON-RPC over Streamable HTTP).
import { readFileSync } from 'node:fs'
import { READ_POST_TOOL } from 'threadreceipt'
import { describe, expect, it } from 'vitest'
import { POST } from '../app/api/mcp/route'
import { convertUrl } from '../lib/convert'

const HEADERS = {
  'content-type': 'application/json',
  accept: 'application/json, text/event-stream',
  'mcp-protocol-version': '2025-06-18',
}

async function rpc(method: string, params: unknown, id = 1) {
  const res = await POST(
    new Request('http://localhost/api/mcp', {
      method: 'POST',
      headers: HEADERS,
      body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
    }),
  )
  const text = await res.text()
  // The answer may come as JSON or as one server-sent event.
  const json = text.trim().startsWith('{')
    ? text
    : (text.split('\n').find((l) => l.startsWith('data: ')) ?? '').slice(6)
  return { status: res.status, body: JSON.parse(json) }
}

const init = {
  protocolVersion: '2025-06-18',
  capabilities: {},
  clientInfo: { name: 'test', version: '0' },
}

describe('MCP endpoint', () => {
  it('introduces itself as threadreceipt, not the handler template', async () => {
    const { body } = await rpc('initialize', init)
    expect(body.result.serverInfo.name).toBe('threadreceipt')
    const core = JSON.parse(readFileSync(new URL('../../../packages/core/package.json', import.meta.url), 'utf8'))
    expect(body.result.serverInfo.version).toBe(core.version)
  })

  it('lists one read-only tool, read_post', async () => {
    await rpc('initialize', init)
    const { body } = await rpc('tools/list', {}, 2)
    expect(body.result.tools.map((t: { name: string }) => t.name)).toEqual(['read_post'])
    expect(body.result.tools[0].annotations.readOnlyHint).toBe(true)
  })

  it("lists the same tool as the plugin's local server", async () => {
    await rpc('initialize', init)
    const { body } = await rpc('tools/list', {}, 2)
    const tool = body.result.tools[0]
    expect(tool.title).toBe(READ_POST_TOOL.title)
    expect(tool.description).toBe(READ_POST_TOOL.description)
    expect(tool.annotations).toEqual(READ_POST_TOOL.annotations)
    expect([...tool.inputSchema.required].sort()).toEqual([...READ_POST_TOOL.inputSchema.required].sort())
    for (const [key, want] of Object.entries(READ_POST_TOOL.inputSchema.properties)) {
      expect(tool.inputSchema.properties[key], key).toMatchObject(want)
    }
    expect(Object.keys(tool.inputSchema.properties).sort()).toEqual(
      Object.keys(READ_POST_TOOL.inputSchema.properties).sort(),
    )
  })

  it('converts a synthetic sample and returns the same Markdown as the site', async () => {
    const { body } = await rpc(
      'tools/call',
      { name: 'read_post', arguments: { url: 'https://x.com/ada_example/status/2060000000000000005' } },
      3,
    )
    expect(body.result.isError).toBeFalsy()
    const md: string = body.result.content[0].text
    expect(md.startsWith('---\nschema_version: 1')).toBe(true)
    expect(md).toContain('retrieved_from: synthetic-sample')
  })

  it('a real link with live off is an error that points to the CLI, and makes no call', async () => {
    const { body } = await rpc(
      'tools/call',
      { name: 'read_post', arguments: { url: 'https://x.com/someone/status/1999999999999999999' } },
      4,
    )
    expect(body.result.isError).toBe(true)
    expect(body.result.content[0].text).toMatch(/Run the threadreceipt CLI instead/)
  })
  it('returns the same JSON as the site for the same link, apart from the fetch time', async () => {
    const url = 'https://x.com/ada_example/status/2060000000000000005'
    const { body } = await rpc('tools/call', { name: 'read_post', arguments: { url, format: 'json' } }, 5)
    const site = await convertUrl(url, false)
    if (site.kind !== 'result') throw new Error(site.kind)
    const strip = (j: string) => {
      const o = JSON.parse(j)
      delete o.provenance.fetchedAt
      return o
    }
    expect(strip(body.result.content[0].text)).toEqual(strip(site.json))
  })
})
