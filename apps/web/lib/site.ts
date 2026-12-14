// The site's public address and the words that describe it, in one place for the page, the metadata, the manifest
// and the Markdown served to agents. A fork sets NEXT_PUBLIC_SITE_URL to its own address.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://threadreceipt.com').replace(/\/+$/, '')
export const SITE_HOST = new URL(SITE_URL).host

export const SITE_NAME = 'threadreceipt'
export const REPO = 'https://github.com/Mora-AI-Content-Studio/threadreceipt'
export const NPM = 'https://www.npmjs.com/package/threadreceipt'

/** Who made it: named on the page, in the JSON-LD and in the Markdown for agents. */
export const AUTHOR = {
  name: 'Justin Tomlinson',
  url: 'https://justin-tomlinson.vercel.app/',
  id: 'https://justin-tomlinson.vercel.app/#person',
  github: 'https://github.com/jut147',
} as const

/** One description: the meta description, the JSON-LD, the manifest and llms.txt all use it. */
export const SITE_DESCRIPTION =
  'Turn an X (Twitter) post or thread into Markdown or JSON for an agent, and see whether it is the whole source or what is missing.'

/** What the tool refuses to do. The page and the Markdown version both list these. */
export const NEVER = [
  'Fill a missing post with generated text.',
  'Use session cookies or logins. It reads public posts through FxTwitter or the official X API, and says which.',
  "Call a result complete when it can't check.",
] as const

/**
 * Hosts that permanently redirect to SITE_URL, such as the old vercel.app address or the www name. Comma separated, set
 * at build time; empty in a fork or a local build, so nothing redirects there.
 */
export const REDIRECT_HOSTS = (process.env.SITE_REDIRECT_HOSTS ?? '')
  .split(',')
  .map((h) => h.trim().toLowerCase())
  .filter((h) => h && h !== SITE_HOST)
