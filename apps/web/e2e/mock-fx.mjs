// Local stand-in for FxTwitter (api.fxtwitter.com/2/status/{id}) during e2e. It answers the FxTwitter fixtures F01
// (a photo with alt text) and F03 (a structured article with images); any other post is FxTwitter's 404, so the
// site falls back to the X stand-in (mock-x.mjs). The image URLs in them are fulfilled by the spec, not by X.
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'

const lookups = Object.assign(
  {},
  // fx-long-article.json is e2e-only and synthetic (F03's shape with six headings), for the contents list.
  JSON.parse(readFileSync(new URL('./fx-long-article.json', import.meta.url), 'utf8')).lookups,
  ...['F01', 'F03'].map(
    (id) =>
      JSON.parse(readFileSync(new URL(`../../../fixtures/recordings/${id}.json`, import.meta.url), 'utf8')).lookups,
  ),
)
const port = Number(process.argv[2] ?? 3500)
createServer((req, res) => {
  if (req.url === '/health') return res.end('ok')
  const id = req.url?.match(/^\/2\/status\/(\d+)$/)?.[1]
  const hit = id ? lookups[id] : undefined
  res.writeHead(hit?.status ?? 404, { 'content-type': 'application/json' })
  res.end(JSON.stringify(hit?.body ?? { code: 404, message: 'NOT_FOUND' }))
}).listen(port, '127.0.0.1')
