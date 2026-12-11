# README images

- `social-preview.png` (1280 by 640): the repository's social preview, the picture shown when a link to the repo is
  shared. GitHub doesn't read it from the repo: upload it under Settings, General, Social preview. The seven-cell t,
  drawn on the logo's own grid (cell 14, pitch 16), is a window onto the same print, framing the guard. Black field,
  cream lockup with a yellow dot, headline "A receipt for every thread." and the four labels.
- `readme-banner-light.png` and `readme-banner-dark.png`: the banner at the top of the root README. GitHub picks one
  through `<picture>` and `prefers-color-scheme`. Both are 1660 by 415 px (4 to 1), shown at up to about 830 px.
- Light: the lockup in black on yellow `#f2e54b`, with the dot of the i in forest `#196118`. Dark: the lockup in page
  cream `#fffaea` on the dark surface `#161616`, with a yellow dot. `#161616` was chosen over pure black, which
  disappears into GitHub's dark page (`#0d1117`).
- The print is Box Office (1893) by Félix Vallotton, from the Art Institute of Chicago (public domain, CC0,
  https://www.artic.edu/artworks/52819). It is recoloured in two inks: black on yellow. The credit line is in the README's
  Licence section.
- The banner was laid out in HTML from the outlined logo SVGs and the recoloured print, rendered at 2x in a headless
  browser, then resized to 1660 px and reduced to 64 colours (about 60 KB each). The layout files belong to the brand
  work and aren't in this repository; to change the banner, replace the two PNGs and keep the size and the credit.
