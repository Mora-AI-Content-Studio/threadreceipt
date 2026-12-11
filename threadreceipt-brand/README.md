# threadreceipt brand kit

Everything that defines the threadreceipt brand, built with the `/brand` skill and kept in one folder.

## Start here

| File | What it is |
| --- | --- |
| [`guidelines.pdf`](guidelines.pdf) | The brand guidelines: idea, logo, symbol, scaling, colour, type, imagery, voice and the brand in use (16 pages, 16:9). |
| [`board.png`](board.png) | The brand board: the brand on one page. |
| [`brand.json`](brand.json) | The source of truth: every colour, gradient, typeface, picture rule, voice line and decision. The PDF, the board and `tokens.css` are built from it. |
| [`logo/`](logo) | Lockup, symbol, wordmark, mono, reversed and favicon as SVG, with PNG exports in `logo/png/`. |
| [`tokens.css`](tokens.css), [`kit.css`](kit.css) | Colours, type, gradients and grain as CSS custom properties. |
| [`review/index.html`](review/index.html) | The site design review: what was asked, every round with its scores, the copy fixes and open decisions. |

## The brand in short

- **Idea:** one cell per post, coloured by what came back. This line explains the system; it is not site copy.
- **Mark:** a "t" built from seven square cells, and a Valley Sans wordmark whose "i" is dotted with the same cell.
- **Colour:** Tobia Donadon's Mason palette, used exactly:
  - yellow `#f2e54b`
  - black `#000000`
  - page `#fffaea`
  - cream `#f6ecd3`
  - forest `#196118` (complete)
  - cobalt `#0e80c7` (partial only)
  - graphite `#464646` (not verified)

  On the site, status colours mean status only.
- **Type:** Valley Sans (SIL Open Font Licence). Headings are set at 700, body and controls at 400. The face has no 500, so the site keeps 700 for headings even though Arc's rule says 400/500.
- **Pictures:** public-domain prints from the Art Institute of Chicago (CC0), mostly Félix Vallotton, treated in two inks: forest on yellow, or black on yellow. Cobalt is never a print ink. One print per section on the site, and the logo never sits on a print. Credits are in `brand.json` under `imagery.sources` and on the site.
- **Voice:** plain nouns and active verbs, with no slogans and no hype. Copy is checked against the humanizer patterns and the voice guide.

## On the site (`apps/web`)

- **Hero:** *The Shower* (1894) runs full bleed behind a centred page-colour sheet holding the tool. The header is a page-colour bar over the print.
- **Result:** the page opens on a sample result, status first, with the frontmatter folded.
- **Further down:** *Box Office* sits behind the status key and *Print Fanciers* beside what the tool won't do.
- **Records:** the design rounds, scores and screenshots are in `review/`. The structure is in `docs/design/page-plan.md`.

## Rebuild

The scripts are those of the `/brand` skill. From the repository root, with `$BRAND` set to the skill's scripts folder:

```bash
node "$BRAND/guide.mjs" threadreceipt-brand    # board.png, guidelines.pdf, guidelines.png, tokens.css, kit.css
node "$BRAND/check.mjs" threadreceipt-brand    # the checker; 0 fail is required, warnings are accepted in brand.json
node threadreceipt-brand/review/harness/run.mjs threadreceipt-brand/review/harness/app.json <round>   # site checks
```

To treat a print in the two inks, run `python3 .work/treat.py <scan> <out.png> "#196118" "#f2e54b"`.

## Not in git

These are gitignored, regenerable or not ours to publish:
- tile renders
- raw scans
- unused font files
- review-round screenshots
- reference screenshots of third-party sites and of Tailark Pro blocks
