# Third-party notices

## Arc UI (free components)

`apps/web/components/arc/` holds free components from Arc (https://uiarc.dev), installed with the shadcn CLI:
alert, badge, button, checkbox, chip-group, code-block, copy-button, empty-state, input, json-viewer,
segmented-control, skeleton and theme-switch, plus `foundation.css` and the motion tokens. They are used under
Arc's licence (https://uiarc.dev/license). Re-read it before the repository is published, and before any Pro item
is added. `code-block.tsx` carries one local change, recorded in
`docs/design/page-plan.md`.

## Arc UI Pro (one component, not MIT)

`apps/web/components/arc/tool-call/` is the Arc Pro "Tool call" component, used under the Arc Pro licence
(https://uiarc.dev/license, "Open-source projects": Pro source may be part of an open-source end product, with the
Arc Pro notice kept in each file and noted as outside the project's licence; the folder's `LICENSE.md` says so too). Copyright Elia Kuratli. These files are
**not** covered by this repository's MIT licence and may not be copied out of this app or reused as a library, kit or
template. Only the website uses them; the npm package and the Claude plugin contain no Arc code.

The free Arc components added for the result view (tabs, text-shimmer, expandable-text, avatar) are MIT, like the
others above.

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
