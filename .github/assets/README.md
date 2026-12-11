# README images

- `readme-banner-light.png` and `readme-banner-dark.png`: the banner at the top of the root README. GitHub picks one
  through `<picture>` and `prefers-color-scheme`. Both are 1660 by 415 px (4 to 1), shown at up to about 830 px.
- Light: the lockup in black on yellow `#f2e54b`, with the dot of the i in forest `#196118`. Dark: the lockup in page
  cream `#fffaea` on the dark surface `#161616`, with a yellow dot. `#161616` was chosen over pure black, which
  disappears into GitHub's dark page (`#0d1117`).
- The print is Box Office (1893) by Félix Vallotton, from the Art Institute of Chicago (public domain, CC0,
  https://www.artic.edu/artworks/52819). It is recoloured in two inks: black on yellow. The credit line is in the README's
  Licence section.
- The source files are in the local brand folder (`threadreceipt-brand/readme/`, which is not committed):
  `banner.html` lays out the banner, and `render.mjs` renders it at 2x with Playwright. The PNGs were then resized to
  1660 px and reduced to 64 colours (about 60 KB each). A version with the print in green ink was considered and kept
  there as an alternative.
