// Local stand-in for the X API during e2e (the base-URL lock allows http://127.0.0.1 only for tests). It answers
// from the P01 recording: post 2060000000000000001 answers 200, and any other request answers 503.
import { readFileSync } from 'node:fs'
import { serveStandIn } from '../../../fixtures/x-standin.ts'

const P01 = JSON.parse(readFileSync(new URL('../../../fixtures/recordings/P01.json', import.meta.url), 'utf8'))
await serveStandIn(P01, Number(process.argv[2] ?? 3499))
