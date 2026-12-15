// How many X requests one conversion may make. Read by ingest (which enforces them), the reason text, the CLI help
// and the site's budget, so raising a limit changes all of them together.

/** Search pages per thread: the first page plus up to three follow-ups. */
export const MAX_SEARCH_PAGES = 4

/** Lookups of a missing parent per thread, spent only when search missed one: the linked post's chain first. */
export const MAX_PARENT_LOOKUPS = 2

/** Entries read from FxTwitter's unrolled thread (ADR 0011); the rest are left out, and the result says posts may be missing. */
export const MAX_FX_THREAD_ENTRIES = 200

/** The most requests a thread conversion makes: the linked post, its root, parent lookups and search pages. */
export const MAX_THREAD_REQUESTS = 2 + MAX_PARENT_LOOKUPS + MAX_SEARCH_PAGES

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
/** A small count in words, as reason text reads ("four pages"); digits past ten. */
export const inWords = (n: number) => WORDS[n] ?? String(n)
