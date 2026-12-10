#!/usr/bin/env node
// CLI transport. Owns argv, environment, stdin, file writes and exit codes; all conversion happens in the core.
import { constants, realpathSync } from 'node:fs'
import { lstat, open, readFile, stat } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { InputError } from './errors.ts'
import { ingest, MAX_PARENT_LOOKUPS, MAX_SEARCH_PAGES } from './ingest.ts'
import { HINTS, REASONS, type Status } from './reasons.ts'
import { render } from './render.ts'
import { recordedSource, xApiSource } from './sources.ts'
import type { IngestInput, XSource } from './types.ts'

const EXIT: Record<Status, number> = { complete: 0, partial: 3, unknown: 3, user_supplied: 3, unavailable: 4 }
const USAGE = 2
const INTERNAL = 1

const HELP = `threadreceipt: turn an X post or thread into Markdown or JSON that says what it did and didn't get.

Usage
  threadreceipt <x-post-url> [--thread] [--json] [-o file]
  threadreceipt <x-post-url> --import response.json     use a saved official-API response (never "complete")
  threadreceipt --text [<x-post-url>] < pasted.txt      wrap pasted text, marked as not checked against X

Options
  --thread        include the author's thread (up to ${2 + MAX_PARENT_LOOKUPS + MAX_SEARCH_PAGES} requests; never "complete",
                  since X search can miss posts; default is the single post)
  --json          print JSON instead of Markdown
  -o, --output    write to a file instead of stdout
  --import FILE   read a recording ({ "lookups": {...}, "conversation": {...} }) instead of calling X
  --text          read pasted text from stdin
  --reasons       list every status reason and exit
  -h, --help      show this help

Environment
  X_BEARER_TOKEN  official X API bearer token (needed unless --import or --text). Never printed.

Exit codes
  0 complete   3 partial, unknown or pasted text   4 unavailable   2 usage error   1 internal error
`

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = []
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer)
  return Buffer.concat(chunks).toString('utf8')
}

async function checkOutputPath(path: string): Promise<void> {
  const target = resolve(path)
  const dir = await stat(dirname(target)).catch(() => null)
  if (!dir?.isDirectory()) throw new InputError(`Output folder does not exist: ${dirname(path)}`)
  const info = await lstat(target).catch(() => null)
  if (info?.isSymbolicLink()) throw new InputError(`Refusing to write through a symbolic link: ${path}`)
  if (info?.isDirectory()) throw new InputError(`Output path is a directory: ${path}`)
}

async function safeWrite(path: string, data: string): Promise<void> {
  // O_NOFOLLOW closes the gap between the check above and the write: a symlink created in between makes open fail.
  const flags = constants.O_WRONLY | constants.O_CREAT | constants.O_TRUNC | constants.O_NOFOLLOW
  const handle = await open(resolve(path), flags, 0o644).catch(() => {
    throw new InputError(`Could not write ${path}`)
  })
  try {
    await handle.writeFile(data, 'utf8')
  } finally {
    await handle.close()
  }
}

async function readImport(path: string): Promise<unknown> {
  const text = await readFile(path, 'utf8').catch(() => {
    throw new InputError(`Could not read the import file: ${path}`)
  })
  try {
    return JSON.parse(text)
  } catch {
    throw new InputError('The import file is not valid JSON.')
  }
}

export async function main(argv: string[], env: NodeJS.ProcessEnv): Promise<number> {
  let args: ReturnType<typeof parse>
  try {
    args = parse(argv)
  } catch (err) {
    process.stderr.write(`${(err as Error).message}\n\n${HELP}`)
    return USAGE
  }
  const { values, positionals } = args
  if (values.help) {
    process.stdout.write(HELP)
    return 0
  }
  if (values.reasons) {
    for (const r of REASONS) process.stdout.write(`${r.code}\t${r.status}\t${r.text}\n`)
    for (const h of HINTS) process.stdout.write(`${h.code}\thint\t${h.text}\n`)
    return 0
  }

  const url = positionals[0]
  try {
    let input: IngestInput
    let source: XSource | undefined
    if (values.text) {
      input = url ? { text: await readStdin(), url } : { text: await readStdin() }
    } else {
      if (!url) throw new InputError('Give an X post link.')
      input = { url }
      if (values.import) {
        source = recordedSource(await readImport(values.import), { trust: 'import' })
      } else {
        const token = env.X_BEARER_TOKEN?.trim()
        if (!token) throw new InputError('Set X_BEARER_TOKEN to an official X API bearer token, or use --import.')
        source = xApiSource(token, env.X_API_BASE_URL ? { baseUrl: env.X_API_BASE_URL } : {})
      }
    }
    if (values.output) await checkOutputPath(values.output)
    const result = await ingest(input, { source, scope: values.thread ? 'thread' : 'post' })
    const output = render(result, values.json ? 'json' : 'markdown')
    if (values.output) {
      await safeWrite(values.output, output)
      process.stderr.write(`${result.status}: wrote ${values.output}\n`)
    } else {
      process.stdout.write(output)
    }
    return EXIT[result.status]
  } catch (err) {
    if (err instanceof InputError) {
      process.stderr.write(`${err.message}\n`)
      return USAGE
    }
    process.stderr.write(`Internal error: ${(err as Error)?.name ?? 'unknown'}\n`)
    return INTERNAL
  }
}

function parse(argv: string[]) {
  return parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      thread: { type: 'boolean' },
      json: { type: 'boolean' },
      output: { type: 'string', short: 'o' },
      import: { type: 'string' },
      text: { type: 'boolean' },
      reasons: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  })
}

function invokedDirectly(): boolean {
  const entry = process.argv[1]
  if (!entry) return false
  try {
    return realpathSync(entry) === realpathSync(fileURLToPath(import.meta.url))
  } catch {
    return false
  }
}
if (invokedDirectly()) {
  main(process.argv.slice(2), process.env).then(
    (code) => {
      process.exitCode = code
    },
    () => {
      process.exitCode = INTERNAL
    },
  )
}
