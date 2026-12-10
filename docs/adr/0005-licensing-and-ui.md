# 0005. Licence and UI library

Status: proposed, 2026-12-09. The licence and Arc Pro use are founder decisions.

## Context

The founder has Arc Pro. Arc's licence lets Pro components ship inside an open-source end product only with Pro
notices kept and the files excluded from the project's licence, never as a library or template (bundle `05-ui-arc.md`,
to re-read at uiarc.dev/license before any Pro file enters the repo).

## Decision (recommended)

- Project licence: MIT.
- UI: free Arc components only in the public repo. Arc Pro is used privately for the design workflow and audits
  (design-system generation, full-page planning, accessibility, responsive and motion audits), not as shipped code.
- Every Arc component used is listed with its tier in the design-system inventory.

## Why

Contributors can build and fork the site without an Arc seat, and the repo has one licence with no excluded files.
The components the page needs (input, segmented control, code block, JSON viewer, badge, empty state, file dropzone,
kbd) are free tier (`list_components`, 2026-12-09).

## Consequences

If the founder chooses Pro components, they go in a clearly separated folder with Arc's notice, and
`THIRD_PARTY_NOTICES` and the licence file exclude them.
