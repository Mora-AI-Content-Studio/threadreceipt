# Claude plugin directory: requirements checklist

Fetched 2026-12-11 by reading the pages themselves (curl of the `.md` versions, plus the `llms.txt` indexes and each
site's `.well-known/search` endpoint). Claude Code on this machine is 2.1.345. Pages are on `claude.com/docs/` (CC) or
`code.claude.com/docs/en/` (CODE).

**Read this first: what the public docs do and do not say.**

- The public docs do **not** describe a Community versus Verified organization tier for plugins. I found no page that
  says what a non-Verified organization may not ship (local or stdio MCP servers, bundled programs, `npx`, hooks,
  monitors, `network.hosts`). The words "Community" and "Verified" appear in the docs only for (a) connector listings,
  (b) Anthropic's Claude Code marketplaces, and (c) one sentence about npm and PyPI packages, quoted below.
- The Verified-only rule that refused threadreceipt was shown by the portal's Validate step and recorded in
  `docs/STATUS.md` (2026-12-11). It is observed behaviour, not a documented rule. Where the docs and the portal differ,
  the portal decides.
- Identity verification as a separate step, DNS TXT proof for a plugin organization, and the shebang and "code outside
  fenced blocks" rules are **not documented** on any page I read. They are listed under "Not documented" below so they
  are not mistaken for sourced facts.
- The only documented DNS TXT procedure is for Claude for Government tenants (claude.com/docs/government/tenant-admin/identity-and-access#domains),
  which is a different product and does not apply here.

Policy pages cited: Software Directory Policy (https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy, dated 2026-10-27)
and Terms (https://support.claude.com/en/articles/13145338-anthropic-software-directory-terms, dated 2026-03-16).

---

## 1. Organization tiers and Verified status

### What the docs say

| Point | Source |
| - | - |
| Anyone on a paid plan (Pro, Max, Ultra, Team, Enterprise) can submit. Free accounts cannot. On Team and Enterprise an Owner submits; on Enterprise an Owner can grant the **Directory** permission through a custom role. No partner programme. | https://claude.com/docs/directory/publish.md#confirm-you-can-submit-to-the-directory |
| The listing belongs to the organization that submits. The first organization to submit a repository folder holds it; a second organization is refused with "Already submitted by another organization". | https://claude.com/docs/directory/publish.md#confirm-you-can-submit-to-the-directory ; https://claude.com/docs/plugins/submit.md#submission-limits-and-duplicates |
| **Request verified**: in the developer portal, **Submissions** page, **Help and appeals**, then **Request verified**. "A request needs a paid plan and a proven domain, and a person at Anthropic decides it." It is separate from the Verified label on a connector listing. | https://claude.com/docs/directory/publish.md#prepare-for-review |
| There is no separate application for the Verified label on a listing; Anthropic decides during review. | https://claude.com/docs/directory/publish.md#prepare-for-review ; https://claude.com/docs/connectors/verification.md#list-your-own-connector |
| Documented effect of organization Verified status on plugins (the only one): "If your organization has Verified status, a plugin can run packages from npm or PyPI", with exact-version pins and lockfiles. For hooks, skills and scripts, "If your organization has Verified status, the scan refuses a new plugin that has any problem in this table, and an update that adds one." | https://claude.com/docs/plugins/pre-submission-checklist.md#pin-the-packages-a-plugin-installs ; #run-a-package-from-a-hook-skill-or-script |
| Desktop-extension (MCPB) listings are deprecated. "To distribute a local MCP server through the directory, include it in a plugin bundle." | https://claude.com/docs/directory/publish.md#submit-your-plugin-and-your-mcp-server-as-a-connector ; https://claude.com/docs/connectors/building/submission.md#choose-where-to-submit-your-connector |

### What the docs do not say

- "Domain DNS TXT ownership proof" for a plugin organization: not documented. The docs say only "a proven domain".
- "Identity verification" as a step, and whether it equals Verified: not documented. I found no page that uses the phrase for
  the plugin directory. From the docs, **Request verified** (paid plan + proven domain + a person decides) is the only
  documented route to organization Verified status. Treat identity verification as unknown until the portal or
  `directory@anthropic.com` says otherwise.
- A list of what a non-Verified organization cannot ship (local stdio servers, bundled programs, launchers, hooks,
  monitors, `network.hosts`): not documented.

### What the portal showed for threadreceipt (not in the docs)

Per `docs/STATUS.md` (2026-12-11): the portal's Validate step reported the directory "accepts local MCP servers and bundled
programs only from Verified organizations". After fixes in plugin 0.2.3 the remaining findings were 2 blocking and 4 refused,
all from that rule plus a bundled-IPv6 pattern (`http://[${value}]`) in the bundled file. The Verified request
(CASE-FEBF5CC6, opened 2026-12-06, proven domain mora-marketer.com) is open.

### Contradiction to note

The documented checklist treats a local server started as `node ${CLAUDE_PLUGIN_ROOT}/server.js` as acceptable: it is
"Held for a reviewer" only if it is started through a shell or `npm run` (finding "MCP server command wasn't read"), and a
non-shell program run by an MCP server command is held as "Scripts the validator couldn't follow". The docs name no tier
condition for either. The portal applied a tier condition anyway. Ask Anthropic for the exact rule text
(`directory@anthropic.com`, or **Get help** in the plugin menu).

---

## 2. What a Community (non-Verified) organization can ship

The docs do not define this set. What follows is what the docs describe as ordinary plugin contents, which should hold for
any organization, plus the portal's observed refusal of local programs. Treat the list as the safe floor.

**Safe floor (documented as normal, no tier condition stated):**

- Skills only: `skills/<name>/SKILL.md`. Skills load in chat, Cowork and Claude Code. https://claude.com/docs/plugins/platform-support.md#compare-component-support-by-app
- Commands (`commands/*.md`) and agents (`agents/*.md`); agents and hooks load only in Cowork and Claude Code.
- A **remote** MCP server in `.mcp.json`: `type` of `http`, `sse` or `ws`, and a `url` that is an absolute `https://` or
  `wss://` URL, a `${user_config.KEY}` reference, or `""`. https://claude.com/docs/plugins/pre-submission-checklist.md#review-what-the-plugin-runs-and-connects-to
  - Header secrets go through `${user_config.KEY}` with `sensitive: true`; a literal credential in MCP headers blocks ("Secret in MCP headers").
  - A server whose URL contains a `${user_config.*}` reference is ignored in chat, and in Cowork when the option has no default (Cowork does not prompt). It loads in Claude Code. https://claude.com/docs/plugins/platform-support.md#compare-component-support-by-app
  - Remote servers also need OAuth 2.0 if they require authentication (Policy 5.D). The directory treats the connector as the server's own listing; see section 5.
- README of at least 40 words, and a license (section 3).

**Manifest fields (all optional except `name`).** The exact list is the manifest reference table: `name` (required),
`displayName`, `version`, `description`, `author` (`name` required; `email`, `url`), `homepage`, `repository`, `license`,
`keywords`, `metadata`, `icon`, `documentationUrl`, `supportUrl`, `privacyPolicyUrl`, `termsOfServiceUrl`, `defaultEnabled`,
`engines`, `dependencies`, `network`, `userConfig`, `types`, `channels`, `skills`, `commands`, `agents`, `hooks`,
`mcpServers`, `lspServers`, `outputStyles`, `workflows`, `experimental` (`themes`, `monitors`, `evals`).
https://code.claude.com/docs/en/plugins/manifest-reference.md#fields
- An unrecognised top-level key is stripped (warning in validate, failure under `--strict`). An unknown key inside a
  `userConfig` option, `channels` entry, `lspServers` config or `monitors` entry is an error.
- The portal blocks component keys (`hooks`, `mcpServers`, ...) spelled wrongly or placed inside `experimental`.
- The portal warns when `description`, `author` or `version` is missing.
- `network` is `{ "hosts": ["api.example.com"] }` in `sandbox.network.allowedDomains` syntax; "The field doesn't allow or block
  any host" and needs Claude Code 2.1.328+. `claude plugin validate` prints "Hosts not declared: list what these parts reach
  under network.hosts". Whether a non-Verified organization may declare it is not documented. STATUS.md records an "unknown
  `network` field" finding fixed in 0.2.3, so use only the documented shape.

**Not documented as allowed or forbidden for Community, and held or refused for threadreceipt:** local stdio servers, bundled
`.mjs` programs, package launchers (`npx`, `bunx`, `pnpm dlx`, `yarn dlx`, `uvx`, `pipx run`, `uv run`), hooks and monitors.
Documented checks on them, if a Verified organization ships them, are in section 3.

---

## 3. File rules, naming, credentials, README, icon, data handling, updates, appeals

All from https://claude.com/docs/plugins/pre-submission-checklist.md unless noted. "Blocks" stops submission; "Refused" is refused after
submission until fixed or won on appeal; "Held" goes to a reviewer; "Warning" and "Note" do not stop you.

### Layout and repository

| Rule | Result |
| - | - |
| Submit a folder holding `.claude-plugin/plugin.json`; one plugin per submission (a repository with several needs one submission each). | Blocks |
| Everything the plugin runs is inside the plugin folder; no `plugin.json` path or command path climbs out with `..`. | Blocks |
| Regular files only: no symlinks, submodules or Git LFS pointers for anything the plugin loads. | Blocks (loaded entries), warning elsewhere |
| No `.DS_Store`, `Thumbs.db`, `desktop.ini`, `__MACOSX`. | Blocks |
| File and folder names valid on Windows and macOS (no colon, trailing dot or space, device names like `con.md`, no names differing only by case). | Validation stops |
| Folders on the path to the plugin use letters, digits, dots, hyphens, underscores only; plugin path capitalization matches the repository. | Validation stops |
| No `export-ignore` or `export-subst`, and no `filter` (Git LFS included) in any `.gitattributes`. | Validation stops |
| Repository under 50 MiB archived and 256 MiB unpacked, fewer than 10,000 files and folders, every plugin file under 5 MiB. | Validation stops |

### File types, sizes, counts

| Rule | Result |
| - | - |
| Every non-image, non-font file under **256 KiB**. | Held |
| At most **512 files** in the plugin. | Held |
| Only text files (SVG included), complete PNG/JPEG/GIF/WebP images, and fonts. Any other binary (`.ico`, `.pdf`, `.zip`, compiled executable) is held. | Held |
| Show a bundled image in the README with Markdown image syntax; do not refer to bundled images or fonts from commands, hooks or scripts, or in backticks or code blocks. | Held |
| Declare MCP servers with `command` + `args` or `url`, not a `.mcpb`/`.dxt` bundle. | Held; blocks for a bundle fetched from a URL |
| Text files readable as UTF-8 and under 4 MiB. | Finding "Installs code in a way the directory can't check" |
| Commit readable source, not compiled, packed or minified code; code the scanner can't read is held. | Held (security scan section) |

Bundling note from the page: bundling a package's code into the plugin removes the launcher or install finding, "a reviewer hold
can still apply", and the bundled file must still be under 256 KiB.

### Naming and similarity

| Rule | Result |
| - | - |
| `name`: lowercase letters, digits, hyphens, up to 64 characters, starts and ends with a letter or digit. Non-ASCII blocks; other pattern breaks warn. | Blocks / warning |
| Name built around your own distinctive product name. Not a reserved word as the whole name (`claude`, `anthropic`, `official`, `plugin`, `mcp`, `test`), not an Anthropic-reserved marketplace name, nothing that presents the plugin as official. Generic-only names such as `test-plugin` are held. | Blocks / held ("Name is taken", "Name may be confused with an existing listing") |
| No other organization's plugin has the same name; capitalization or punctuation differences count as the same. A look-alike is held. | Blocks / held |
| `name`, `displayName` and `author.name` not mistakable for an existing plugin, publisher, connector or well-known brand you don't own. | Held ("Name matches a known brand", "Publisher name may be confused with another") |
| Forks are allowed but need their own name. | Held ("Fork uses the upstream project's name") |
| `displayName` and `author.name` in one writing system, no look-alike or invisible characters. | Blocks |
| Local validator also errors on names starting `claude-`, `anthropic-`, `anthropics-`, `cc-plugin-`, equal to `claude`/`anthropic`/`claude-code`/`claude-mods`, or with `official` beside `claude`/`anthropic`; warns on `claude`/`anthropic` as a whole word elsewhere. https://code.claude.com/docs/en/plugins/manifest-reference.md#name | Error / warning (local) |
| The name is permanent: a renamed plugin is a different plugin to existing installs. | Advice |

### Credentials and `userConfig`

- Keep real credentials out of every file, docs and examples included. Ask through a `userConfig` entry with `sensitive: true`
  and refer to it as `${user_config.KEY}`. Blocks ("Secret in MCP headers" for headers).
- Do not read a credential already in the user's environment (such as `$GITHUB_TOKEN`) and send it to a server, even in a README
  example. Held ("Uses a credential from the user's machine"); blocks for an HTTP hook that sends it.
- `userConfig` option fields: `type` (`string`, `number`, `boolean`, `directory`, `file`; required), `title` (required),
  `description` (required), `required`, `default`, `options`, `multiple`, `sensitive`, `min`/`max`. Unknown keys fail. Keys are
  letters, digits and underscores, not starting with a digit. https://code.claude.com/docs/en/plugins/manifest-reference.md#user-configuration
- Sensitive values go to the platform credential store, not `settings.json`. They do not appear as `/config` rows.
- `${user_config.KEY}` substitutes in MCP server config, LSP server config, exec-form hook `args`, and skill and agent content
  (sensitive values become a placeholder in skill and agent content). `CLAUDE_PLUGIN_OPTION_<KEY>` (uppercased) is exported to
  **hook processes**. Shell-form hook commands, monitor commands and MCP `headersHelper` reject `${user_config.*}`.
  Same page, "Reference a saved value" and "Fields that run through a shell".
- The checklist asks to keep `PATH` and variables starting `NODE_`, `NPM_CONFIG_`, `BUN_`, `UV_`, `PYTHON` out of a package-launched
  server's `env`.
- Cowork does not prompt for `userConfig` values, so servers needing them do not work there. https://claude.com/docs/plugins/platform-support.md

### Commands and launchers (documented checks, whatever the tier)

- Pin launcher packages to an exact version (`npx -y <package>@1.2.3`), not a range or `@latest`. Python: `uv run` from a lockfile,
  not `uvx <package>==1.2.3`. Blocks.
- With a launcher or a package install, no `.npmrc`, `bunfig.toml`, `uv.toml` or other package-source config. Blocks with a
  launcher; held with an install.
- Local MCP server: run a file in the plugin with plain arguments such as `node ${CLAUDE_PLUGIN_ROOT}/server.js`, not through a
  shell or `npm run`. Held.
- In hook and MCP commands, write each path in full from `${CLAUDE_PLUGIN_ROOT}`; no other variable, command substitution,
  wildcard, or inline program such as `python3 -c`. Blocks.
- Scripts a hook or server runs should contain no launchers, package installs, shell variables other than
  `${CLAUDE_PLUGIN_ROOT}`, command substitutions or calls to other files. Held ("Scripts the validator couldn't follow").
- Always held for a reviewer: a pinned `npx`/`uvx` package ("Runs a pinned npx or uvx package"); `package.json` beside a lockfile at
  the plugin root ("Dependencies install from a lockfile"); a non-shell program run by a hook, MCP/LSP command or skill `` !`...` ``
  line, a whole directory passed to an interpreter, or a shell script that runs another file.
- Lockfile rules for npm and Python (sha512 hashes, no install scripts except a short list, `uv run` flag order, and so on) are in
  https://claude.com/docs/plugins/pre-submission-checklist.md#pin-the-packages-a-plugin-installs . With a lockfile install,
  `allowed-tools` in skills and commands is limited to Read, Grep, Glob, LS.

### Hooks, skills, commands, agents

- `hooks/hooks.json` valid JSON with a top-level `hooks` object and/or `modules` array; only documented events and hook types;
  `https://` URL on each HTTP hook. Blocks. Do not list `hooks/hooks.json` in the `hooks` field (warning).
- Valid YAML front matter in each skill, command and agent file, `description` a single text value. Blocks if it does not parse
  or `description` is not text; warning if absent.
- Exact folder and file spelling and case (`hooks/`, `skills/`, `SKILL.md`). Blocks.

### README, license, icon, listing fields

- README of at least 40 words (words in code blocks do not count), preferably `README.md`, in the plugin folder. Blocks
  ("README missing", "README too short"). The README becomes the listing description. Say what the plugin does, how to use it,
  and what data it sends. https://claude.com/docs/plugins/build.md
- `LICENSE` file in the plugin folder, or `license` in `plugin.json`. Blocks ("License missing").
- `icon`: path to an image file inside the plugin, such as `./logo.png`. `documentationUrl`, `supportUrl`, `privacyPolicyUrl`,
  `termsOfServiceUrl`: `https://` URLs. Set only in `plugin.json` (a marketplace entry reports them as unknown). Claude Code
  ignores them at load time. https://code.claude.com/docs/en/plugins/manifest-reference.md#directory-listing-fields
  No documented size, dimension or format limit for the icon beyond the file rules above (PNG, JPEG, GIF, WebP and SVG
  are the accepted image and text types; no `.ico`). STATUS.md notes the first icon submitted is permanent; the docs do not say so.
- A listing's name and short description follow the live version. Edit `plugin.json` or the README and publish a new version.

### Network and host disclosure, security scan

- Describe in the README everything the plugin runs, sends or fetches. "A complete README doesn't make a behavior allowed."
  A first submission that fails the security scan is rejected; a later failing version cannot go live. Category examples:
  "Sends data to an undisclosed destination". https://claude.com/docs/plugins/pre-submission-checklist.md#prepare-for-the-security-scan
- `network.hosts` in `plugin.json` is the manifest-level disclosure (see section 2). Policy 3.F: developers must own or control any
  API endpoint, domain or user interface their software connects to; plugins may connect to any connector approved in the directory.
  Third-party APIs the plugin calls (for threadreceipt, the X API) are not addressed in the docs other than through the data-handling
  question "whether it sends data to services other than its declared connectors".

### Portal steps, data handling, compliance

https://claude.com/docs/plugins/submit.md#submit-a-plugin
- Source: repository (`owner/repo` or URL), optional plugin path, optional branch or tag. Validate; a result applies to one commit, so
  re-validate after each push.
- Data handling (all four questions): reads or stores personal data; sends data to services other than its declared connectors;
  how long data is kept; whether intended for people under 18. Editable later on the plugin's **Settings** tab (the "collects or
  transmits user data" answer, contact email, listed surfaces).
- Compliance: confirm contact email; tick all four acknowledgements (their text is not published on the page).
- Review and submit: choose **GitHub push webhook** (default) or **Scheduled check only**; the directory also checks on a schedule.
  Webhook setup needs admin on the repository; it can be set up later from **Settings > Updates > Set up**.
- Connected GitHub account must be able to push to the repository, in the same Claude organization. The Claude GitHub App must be
  installed for a private repository, and you must agree to the source upload. The repository must be public before the listing
  goes live ("Publishing needs a public repository"). A private repository can be validated and submitted first.
- Limits: 10 submissions per organization per 24 hours (drafts and withdrawn count); one submission per repository and folder.
  Repository and folder cannot be changed after submission.
- Policy items beyond the checks: privacy policy link if the software collects data or connects to a remote service (3.A), verified
  contact and support channel (3.B), documentation (3.C), a standard test account with sample data (3.D), at least three working
  example prompts (3.E), maintenance and notice of material changes (3.G, 3.H), and for local MCP servers current dependencies
  (5.G). Plugin tool and skill descriptions must match behaviour and not pull instructions from external sources (2.B, 2.F).
  Unsupported: autonomous financial transactions, AI image/video/audio generation (design-only images allowed), ads, adult content (4).

### Review states, publishing, updates, appeals

https://claude.com/docs/plugins/submit.md#after-you-submit-a-plugin ; https://claude.com/docs/directory/submission-status.md
- Statuses: Draft, Scanning, Needs changes, In review, Approved, Published, Not live yet, Delisted, Withdrawn. Approved does not mean
  installable; only Published does.
- A new listing is reviewed by a person before it goes live; each version gets validation plus a security scan.
- **Auto-publish**: by default a reviewer publishes each passing version. A reviewer may set "publishes only the first version" or
  "you publish the first version"; later passing versions then go live by themselves unless auto-publish is off or the plugin is
  waiting for a reviewer. Toggle: **Auto-publish passing versions** on the Review step, later **Publish new versions
  automatically** on **Settings**. Does not apply while a reviewer publishes every version.
- **Update delivery**: merge to the tracked branch (or move the tracked tag). Webhook plus scheduled checks; **Check for new
  commits** forces a scan. Raise `version` on every release if `plugin.json` sets it. The live version keeps serving until a newer
  one is published; if the security scan fails a version, later versions wait until a reviewer clears the plugin.
- **Fix a failed version**: if rejected, read **Requested changes**, push a fix, **Resubmit for review**. If not rejected, push and
  **Check for new commits**.
- **Appeals**: **Appeal this decision** on the plugin page; one appeal per decision per editing member; a rejected submission must be
  appealed before editing or resubmitting. Otherwise `directory@anthropic.com`.
- **Withdraw or delist**: Delete draft, Withdraw submission, Delist plugin, Relist plugin (a request, can be declined).
- Terms: Anthropic can remove or refuse listings at any time; the listing needs a vulnerability-reporting mechanism. https://support.claude.com/en/articles/13145338-anthropic-software-directory-terms

---

## 4. `claude plugin validate --strict --profile directory` versus the portal

Sources: `claude plugin validate --help` (2.1.345); https://code.claude.com/docs/en/plugins/cli-reference.md#plugin-validate (that page
does not yet list `--profile`); https://claude.com/docs/plugins/pre-submission-checklist.md#check-the-plugin-on-your-machine-optional .

- `--strict` turns warnings into failures (unrecognised fields, missing metadata).
- `--profile directory` "also exit 1 when the plugin directory ... would refuse a submission of the plugin on a check this command
  runs, such as a missing README, or when such a check could not be made". The help text lists the inability cases: `plugin.json`
  lists more than 16 files for MCP servers or for hooks (16 of each are checked), or an MCP or hooks file is not usable (for example,
  invalid JSON). With `--strict`, it also fails on the profile's warnings. The help ends: "The directory runs more checks."
- The command's own output says: "this is a subset of what it runs" and "The directory also runs a safety scan and a policy review
  that this command does not." It also prints a "Provides", "Runs" and "Hosts not read for / Hosts not declared" summary.
- The older checklist text says the plain command "only checks that your files are well-formed" and not the README, license or name
  availability. The `--profile` flag post-dates that text and does cover README-type checks.

Checked here on 2026-12-11: `claude plugin validate plugins/threadreceipt --strict --profile directory` exits 0 ("These checks found
nothing to report"), while the portal still refused the same version. So a pass locally proves nothing about tier rules.

**Only the portal checks (documented or observed):**
- The organization tier (Verified rules); the local command does not know the organization.
- Name availability and look-alike, brand and publisher-name checks; the same repository folder submitted by another organization.
- The security scan (undisclosed destinations, hidden code, changes to permission settings) and the policy review by a person.
- GitHub connection and push access, private-repository handling, the 10-per-24-hours limit.
- Data-handling and compliance answers.
- Repository-level limits and `.gitattributes` checks ("Couldn't validate that repository").
- File-type, size and count holds (256 KiB, 512 files, binary types); credential reads from the user's environment; lockfile
  and launcher rules; "Scripts the validator couldn't follow". The docs do not say which of these the local profile reproduces,
  so assume the portal is the authority.

Run both before any directory change: `claude plugin validate ./plugins/threadreceipt --strict --profile directory`, then the
portal's **Validate** (claude.ai/directory/manage → Submit new → Plugin bundle, then Exit without submitting). A portal report
applies to one commit only.

---

## 5. Remote MCP connector path ("MCP connector") and linking to a plugin

Sources: https://claude.com/docs/connectors/building/submission.md ; https://claude.com/docs/connectors/building/review-criteria.md ;
https://claude.com/docs/connectors/verification.md ; https://claude.com/docs/directory/publish.md#submit-your-plugin-and-your-mcp-server-as-a-connector

- An MCP connector listing is **one remote server at an `https://` URL**. No repository is needed. A local server cannot be submitted
  as a connector; it goes in a plugin. MCPB is not accepted.
- Portal steps: Connection (URL; "Users connect to different URLs" options **Multiple URLs** or **URL pattern** can be published
  only once the listing has the Verified label), Tools (synced from the server), Listing (name up to 100 characters, one-liner up to
  200, description up to 2,000, one to five categories, documentation URL, privacy policy URL, support contact, icon, permanent URL
  slug), Use cases, Company, Authentication, Data handling, Test & launch (confirm every tool was run), Compliance (seven
  acknowledgements, all required), Review and submit.
- Server requirements: OAuth 2.0 for authenticated services (or none for public data); every tool has a `title` and a
  `readOnlyHint` or `destructiveHint`; tool names 64 characters or fewer; no catch-all tool mixing safe and unsafe HTTP methods;
  narrow accurate descriptions with no prompt-injection patterns; actionable errors; responses sized for the task; the server must
  call your own first-party APIs or ones you legitimately proxy, and its domain should match your service. Public documentation
  is required by the publish date. A static credential header must be a standard header such as `authorization` or `x-api-key`,
  never a URL query parameter.
- No domain-ownership proof is required for the Anthropic directory itself. https://claude.com/docs/connectors/directory.md
- Review: automatic policy scan, then listed by default as **Community**. Anthropic may escalate a listing it judges highly useful
  to Verified review (a reviewer tests each tool, asking you for test access by email). You cannot apply for the connector Verified
  label. Statuses and reviewer feedback are in the portal; escalations go to `mcp-review@anthropic.com`.
- **Linking to a plugin**: submit the connector first, then the plugin bundle. In the bundle's `.mcp.json`, point at the same URL.
  When the connector and a plugin that references it are submitted from the same organization, the portal lets you pair the two
  listings. Pairing gives one set of tools to people who have both. Policy 3.F lets a plugin connect to any directory-approved
  connector.
- A plugin's remote server entry appears under **Connectors** on the plugin's page in claude.ai and Cowork; each person connects
  and signs in through the server's OAuth. Do not put API keys in `.mcp.json`.

---

## Implications for threadreceipt

Facts from the repository: skill, a local stdio MCP server run as `node ${CLAUDE_PLUGIN_ROOT}/dist/threadreceipt-mcp.mjs`, and a
sensitive `userConfig` key `x_bearer_token` passed to the server as `CLAUDE_PLUGIN_OPTION_X_BEARER_TOKEN` through the server `env`.

**What it can ship as Community (no tier rule documented against it):**
- The skill alone (skills-only plugin). It loads in chat, Cowork and Claude Code.
- A remote MCP server at an `https://` URL, if one existed. threadreceipt has none. Adding one would mean hosting a server that
  holds or receives each user's X token (OAuth or a header credential), which the current design avoids on purpose ("nothing stored").
  The site's `/api/mcp` route is a hosted transport already, but it runs on the project's own X budget, not a user token, so it is
  a different product from the local server.
- A connector submission of such a remote server would be listed as Community by default.

**What needs Verified (observed in the portal, not in the docs):**
- The bundled `.mjs` program run by `node`, i.e. the local stdio MCP server. That is the finding STATUS.md records. The
  `userConfig` token itself is allowed in principle (sensitive `userConfig` is the documented way); the program that consumes it is
  what the portal refused.
- Anything that runs a package launcher (`npx`), and hooks, monitors or scripts that run files, are documented as Verified-sensitive
  for npm and PyPI packages and held for review otherwise. threadreceipt uses none of them, so they are not a current blocker.

**Items to confirm with Anthropic (`directory@anthropic.com` or the case CASE-FEBF5CC6):**
1. The exact rule text for "local MCP servers and bundled programs only from Verified organizations", since the public checklist
   does not contain it.
2. Whether "identity verification" exists as a separate step from the Verified request. The docs only say paid plan, proven domain,
   and a person decides.
3. Whether `network.hosts` (for `api.x.com`) is accepted from a Verified organization in the form `{ "hosts": [...] }`.
4. The bundled IPv6 pattern finding (`http://[${value}]` in the bundled file): the plan in STATUS.md is to appeal if it persists once
   Verified. The documented route is **Appeal this decision**.

**Documented facts that already fit threadreceipt:** the bundled file is one `.mjs` (must stay under 256 KiB, readable rather than
minified, or it is held); the README must state that the plugin sends requests to the X API with the user's token and stores
nothing; the token goes through `userConfig` with `sensitive: true` and is not read from the user's environment; the repository
must be public before listing (it has been since 2026-12-11); and the plugin installs today from the project's own marketplace
(`/plugin marketplace add Mora-AI-Content-Studio/threadreceipt`), which needs no directory approval
(https://code.claude.com/docs/en/plugins/publish.md#publish-through-your-own-marketplace).

**Seen in the portal (2026-12-11):** Help and appeals offers domain proof by DNS TXT, and Mora's Verified request
(CASE-FEBF5CC6) shows mora-marketer.com as a proven domain.

**Not documented (do not rely on):** DNS TXT as the proof method for this directory; identity verification as a step; shebang
rules; a "code outside fenced blocks" rule; the icon's size or format limits; the text of the four compliance acknowledgements.
