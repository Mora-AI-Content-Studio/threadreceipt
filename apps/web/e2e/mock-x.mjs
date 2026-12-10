// Local stand-in for the X API during e2e (the base-URL lock allows http://127.0.0.1 only for tests).
// Post 2060000000000000001 answers with the P01 fixture; any other id answers 503.
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'

const P01 = JSON.parse(readFileSync(new URL('../../../fixtures/recordings/P01.json', import.meta.url), 'utf8')).lookups[
  '2060000000000000001'
].body
const port = Number(process.argv[2] ?? 3499)

createServer((req, res) => {
  if (req.url === '/health') return res.end('ok')
  const ok = req.url?.startsWith('/2/tweets/2060000000000000001')
  res.writeHead(ok ? 200 : 503, { 'content-type': 'application/json' })
  res.end(JSON.stringify(ok ? P01 : { title: 'Service Unavailable' }))
}).listen(port, '127.0.0.1')
