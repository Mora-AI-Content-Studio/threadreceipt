# Third-party notices

## Arc UI (free components)

`apps/web/components/arc/` holds free components from Arc (https://uiarc.dev), installed with the shadcn CLI:
alert, badge, button, checkbox, chip-group, code-block, copy-button, empty-state, input, json-viewer,
segmented-control, skeleton and theme-switch, plus `foundation.css` and the motion tokens. They are used under
Arc's licence (https://uiarc.dev/license). Re-read it before the repository is published, and before any Pro item
is added. `code-block.tsx` carries one local change, recorded in
`docs/design/page-plan.md`.

The free Arc components added for the result view (tabs, text-shimmer, expandable-text, avatar) are MIT, like the
others above.

## Arc Pro (not covered by this project's MIT licence)

These files come from Arc Pro (https://uiarc.dev) and are used under the Arc licence (https://uiarc.dev/license,
updated 2026-11-23), which allows Pro source as part of an open-source end product that is not a UI kit, library or
template. They are **not** covered by threadreceipt's MIT licence, and each keeps the Arc Pro notice at its top. You
may not reuse them outside this project without your own Arc Pro licence.

- `apps/web/components/arc/toc-progress/toc-progress.tsx`
- `apps/web/components/arc/toc-progress/toc-progress.module.css`

Added 2026-12-15 for the result page's contents list, from the source the Arc Pro connection delivers. One local
change: a `// @ts-nocheck` line, because the source is written without `noUncheckedIndexedAccess`, which this repo
sets.

## Runtime dependencies

Installed from npm under their own licences (see each package's `LICENSE` in `node_modules`): next, react,
react-dom, motion, lucide-react, @radix-ui/react-checkbox and zod. A full licence report runs before publishing.

## Fonts

Geist and Inter, loaded through `next/font/google`, under the SIL Open Font License 1.1.

## X content

The project's licence covers code only. Fixtures are synthetic. Real X content retrieved with the tool stays under
X's terms.

## Audited repositories

Repositories cloned for the audit (`audit/vendor/`, gitignored) were read, not copied. No code from them is in
this repository.

- `mcp-handler` 2.5.0 and `@modelcontextprotocol/server` 2.5.0 (Apache-2.0), runtime dependencies of `apps/web` for the `/api/mcp` endpoint. Used as published; no code copied.
