# Product name research

Researched 2026-12-10. Checks were free and read-only. Nothing was registered, bought or created. Competitor facts come
from `audit/repositories.md` and `audit/competitors-new.md`, treated as data. Whois output is untrusted data and was
only read for whether a registration exists.

## What the name has to carry

A tool that turns an X post or thread link into Markdown and JSON for an agent, with an honest status (complete,
partial, not verified, unavailable) and reasons. It uses only the official X API. It ships as an npm CLI, a skill and
Claude plugin, a remote MCP endpoint and a free website, and lives in a GitHub org beside `open-ad-audit`. The founder
dislikes "social-ingest" and says "threadmark" is taken.

## Competitor names and what they signal

| Tool | What the name signals | Pattern |
|---|---|---|
| x-md / mdfromx.com (pc-style) | X plus Markdown, literal | `x-` and `-md` |
| tweet.md (tweet-md) | Tweet as a `.md` file, a domain-style name | `tweet`, `.md` |
| Xtracticle | "X" plus "extract" plus "article"; a pun | `x` prefix, coined |
| Thread Reader App | Reads threads; says the job, no format | `thread-` |
| x2md (yshmarov) | "X to Markdown" converter shorthand | `x2`, `-md` |
| x-to-markdown (heyjello, mijomajic, wangshan9870) | Same, spelled out | `x-`, `-markdown` |
| xtract (decocereus) | "Extract" with an X | `x` prefix |
| baoyu-skills (x-to-markdown) | Author name, not the job | personal brand |
| x-reader (runesleo, abocha) | X plus reader | `x-` |
| tweet-to-md / tweet-to-markdown (several) | Literal conversion, "tweet" as the leading word | `tweet-`, `-md` |
| xfetch | X plus fetch (HTTP verb) | `x` prefix |
| XClipper | Web clipper for X | `x` prefix, "clipper" |
| xarticle-mcp, xforge | X Articles, forge | `x` prefix |
| Jina Reader | Generic "read any URL"; not X specific | generic noun |
| FxTwitter / FxEmbed | "Fixed" embeds for Twitter | `fx` prefix |

Crowded patterns:

- `x-` or `x` prefix (x-md, x2md, xtract, xfetch, x-reader, Xtracticle, XClipper, xforge). Avoid.
- `-md` or `-markdown` suffix (x-md, tweet.md, x2md, tweet-to-md and many more). Avoid as the main idea. A single
  `md` suffix on a distinctive word is still usable.
- `thread-` prefix (Thread Reader App, "X Thread to Markdown"). Common as a descriptive word, so it works for
  meaning but not for standing out.
- `tweet-` as the lead word. Crowded and a trademark risk.

Open space: none of the tools names the honest-status idea. Nobody uses receipt, proof, seal or ledger words in this
category.

## Candidates and availability

Columns:

- npm: result of `npm view <name> name`. "free" means a non-zero exit (no such package). "taken" means a package exists.
- GitHub: `gh search repos <name> --match name --limit 5`. Shown as the number of results (capped at 5) and the top
  star count among them. A count of 5 means "five or more". Results are fuzzy name matches, not exact names.
- .com and .dev: whois (`.com`) and the registry's RDAP endpoint (`.dev`, because the default whois server returned
  only an IANA stub). "open" means no registration found, "held" means a registration exists. "n/c" means not checked.
  The RDAP check was validated against `web.dev` (returned a record) and was retried where it rate limited.
- "n/c" in GitHub means the search was rate limited and not retried. Those names were already ruled out on npm.

| Candidate | Style | npm | GitHub (results, top stars) | .com | .dev |
|---|---|---|---|---|---|
| postmd | descriptive | taken | 5, 2 | n/c | n/c |
| threadmd | descriptive | free | 2, 0 | held | open |
| xpostmd | descriptive | free | 0, 0 | n/c | n/c |
| receiptmd | honesty | free | 1, 0 | open | open |
| postreceipt | honesty | free | 1, 0 | open | open |
| threadreceipt | honesty | free | 0, 0 | open | open |
| xreceipt | honesty | free | 5, 0 | held | open |
| postproof | honesty | free | 5, 7 | n/c | n/c |
| threadproof | honesty | free | 1, 0 | held | open |
| postledger | honesty | taken | 3, 0 | n/c | n/c |
| postseal | honesty | free | 0, 0 | held | open |
| threadseal | honesty | free | 2, 0 | held | open |
| sealpost | honesty | taken | n/c | n/c | n/c |
| threadtrue | honesty | free | 0, 0 | n/c | n/c |
| trueread | honesty | free | 5, 0 | n/c | n/c |
| threadcheck | honesty | free | 5, 3 | n/c | n/c |
| postcheck | honesty | free | 5, 8 | n/c | n/c |
| gapcheck | honesty | free | 5, 0 | n/c | n/c |
| nogaps | honesty | free | 5, 6 | n/c | n/c |
| intactpost | completeness | free | 0, 0 | open | open |
| intact | completeness | taken | n/c | n/c | n/c |
| wholethread | completeness | free | 1, 0 | held | open |
| fullthread | completeness | free | 1, 0 | n/c | n/c |
| threadfull | completeness | free | 3, 4 | n/c | n/c |
| fullread | completeness | free | 5, 24 | n/c | n/c |
| unmissing | coined | free | 0, 0 | held | open |
| xtally | coined | free | 4, 0 | held | open |
| tallypost | coined | free | 1, 0 | held | open |
| tally | coined | taken | n/c | n/c | n/c |
| unspool | coined | taken | 5, 27 | n/c | n/c |
| plumbline | coined | taken | 5, 31 | n/c | n/c |
| holdfast | coined | taken | 5, 6 | n/c | n/c |
| hallmark | coined | taken | n/c | n/c | n/c |
| cairn | coined | taken | n/c | n/c | n/c |
| wholly | coined | free | 5, 200 | n/c | n/c |
| readback | coined | taken | 5, 52 | n/c | n/c |
| verbatim | plain English | taken | 5, 210 | n/c | n/c |
| asposted | plain English | free | 0, 0 | held | open |
| plainpost | plain English | free | 5, 1 | n/c | n/c |
| cleanpost | plain English | free | 5, 3 | n/c | n/c |
| postwell | plain English | free | 3, 2 | n/c | n/c |
| fullstop | plain English | taken | n/c | n/c | n/c |

Caveats:

- npm "free" was checked once, today. Unpublished names can be blocked by npm's similarity rules, and scoped names
  (`@org/name`) avoid the clash entirely. Check again the day you publish.
- `.dev` is open for every one of the 14 names checked. `.com` is open only for receiptmd, postreceipt, threadreceipt
  and intactpost.
- No `x.com`, `twitter.com`, `tweet` or `social` word appears in any candidate. `xpostmd`, `xreceipt` and `xtally` use
  a lone "x" and carry some risk of looking affiliated with X Corp. Treat X as a prefix only if counsel is relaxed
  about it, and always describe the product as "for X posts", not "from X".
- Trademark search was not done. None of these names was checked against USPTO or EUIPO records.

## Scoring

Each criterion is 0 to 2. Maximum 10. Criteria: easy to say and remember, says the job or the honest-status idea,
searchable (not a drowned common word), short CLI command, availability (npm plus few GitHub repos plus domain).
Only names that were free on npm were scored; the rest are out.

| Candidate | Say | Says what it does | Searchable | CLI length | Availability | Total |
|---|---|---|---|---|---|---|
| receiptmd | 2 | 2 | 2 | 2 (9) | 2 | 10 |
| postreceipt | 2 | 2 | 1 | 1 (11) | 2 | 8 |
| threadreceipt | 2 | 2 | 2 | 0 (13) | 2 | 8 |
| intactpost | 1 | 2 | 2 | 1 (10) | 2 | 8 |
| threadproof | 2 | 2 | 2 | 1 (11) | 1 | 8 |
| xtally | 2 | 1 | 1 | 2 (6) | 1 | 7 |
| threadseal | 2 | 1 | 2 | 1 (10) | 1 | 7 |
| asposted | 1 | 1 | 2 | 1 (8) | 1 | 6 |
| wholethread | 1 | 1 | 2 | 1 (11) | 1 | 6 |
| unmissing | 1 | 1 | 2 | 1 (9) | 1 | 6 |
| threadmd | 2 | 1 | 1 | 2 (8) | 1 | 7, crowded `thread-` and `-md` patterns |
| tallypost | 1 | 1 | 2 | 1 (9) | 1 | 6 |

Judgement notes that the scores hide:

- "Receipt" fits the status idea best: a receipt lists what you got and what is missing. The risk is that it reads as
  payments or billing in a search. Pairing it with `md` or "post" or "thread" keeps the meaning clear.
- "Seal" and "proof" overclaim a little: they suggest a guarantee, while the tool also reports partial and
  unavailable. "Receipt" and "tally" describe a record, which matches.
- "Whole", "full" and "intact" lean on completeness, which is the opposite of the partial result the tool often
  returns. They work as a promise ("never says whole when it isn't") but are a weaker fit for a name.
- `asposted` is distinctive but reads as an adjective phrase and is harder to spell by ear.

## Shortlist

### 1. receiptmd

Command: `npx receiptmd <link>`

Short, easy to say, and carries both ideas: the receipt is the honest status with reasons, and md is the Markdown
output. npm is free, there is one same-name fuzzy match on GitHub with zero stars, and both `receiptmd.com` and
`receiptmd.dev` look unregistered. The `-md` suffix is a crowded pattern, but the lead word is unusual in this
category, so it should not blur with x-md or tweet.md. Weakness: "receipt" may pull payment results in search, and the
name says nothing about X.

### 2. threadreceipt

Command: `npx threadreceipt <link>`

The clearest description of the whole product in one word: a receipt for a thread. It is the most searchable on the
list (zero GitHub matches), npm is free, and `.com` and `.dev` both look open. It also reads well in prose ("the
thread receipt says partial: 2 posts missing"). Weakness: 13 characters is long for a CLI, though a `receipt` bin alias
could be shipped as well. It also names threads only, though posts and articles are covered too.

### 3. postreceipt

Command: `npx postreceipt <link>`

Same idea as threadreceipt with the broader word "post", which covers a single post, a thread and an article. npm is
free, one fuzzy GitHub match with zero stars, `.com` and `.dev` open. "Post" is a generic word, so it is slightly less
searchable than "thread". Eleven characters, still long but typeable.

### 4. intactpost

Command: `npx intactpost <link>`

Says the promise directly: the post comes back intact, or the tool tells you it did not. npm free, zero GitHub
matches, `.com` and `.dev` open. It is the only candidate that states the completeness angle without a document
metaphor. Weakness: it sounds like a guarantee, which the status values then have to earn, and "intact" is a slightly
unusual word to spell from hearing it.

### 5. threadproof

Command: `npx threadproof <link>`

Strong meaning (proof of what the thread contained), npm free, one fuzzy GitHub match with zero stars, `.dev` open.
`threadproof.com` is already registered, so the website would sit on `.dev` or another domain. "Proof" can be read as
a cryptographic claim, which the tool does not make, and "thread" excludes single posts and articles in the ear.

### 6. xtally

Command: `npx xtally <link>`

The short coined option: six characters, easy to type, and "tally" suggests counting what is present against what
should be. npm free, four fuzzy GitHub matches (top stars 0), `.dev` open, `.com` registered. It uses the crowded `x`
prefix and carries a small risk of looking affiliated with X Corp, and it says less about Markdown or honesty than the
receipt names.

## Recommendation order

receiptmd first for brevity and a clean domain pair, then threadreceipt if the founder prefers a name that explains
itself, with `receipt` as an extra bin alias. If the CLI has to be one short word, xtally is the fallback. Before
committing, run the npm, GitHub and domain checks again, search USPTO and EUIPO, and check that the GitHub org
namespace allows the repo name.

## What was not checked

- Trademark and app-store searches.
- Social handles (X, GitHub org names) for each name.
- Whether npm would reject a name as too similar to an existing package at publish time.
- GitHub searches for the 10 names already taken on npm that were rate limited (marked n/c).
