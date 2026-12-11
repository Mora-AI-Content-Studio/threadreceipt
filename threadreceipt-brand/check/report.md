# threadreceipt: check

**0 fail, 8 warn, 18 pass**

## WARN
- [pixels] the favicon is thin at 16 px (46% of the shape survives). Look at it in a tab.
- [pixels] the logo is 7.9 times wider than tall. It will be tiny in a square avatar and on a phone header: a stacked or compact version is needed.
- [imagery] made without an image model: no rendered symbol, no photographs. The board is flatter than the standard. Say so in the hand-over.
- [measured] lockup (board/lockup.png) is flat: 99% of it is four plain colours and it has no grain (0). Give it light, grain and shadow from kit.css, or build it on a picture.
- [measured] crop (board/crop.png) has no grain (0; film grain is 0.6 to 3). Put the grain class on its root.
- [measured] app4 (tiles/profile.png) has no grain (0; film grain is 0.6 to 3). Put the grain class on its root.
- [measured] app5 (tiles/receipt.png) has no grain (0.16; film grain is 0.6 to 3). Put the grain class on its root.
- [board] no tile shows the symbol's silhouette at work (the symbol as a window onto a picture or gradient, or cropped huge). Add "silhouette" or "crop" to board.tiles, or let a picture sit inside the symbol's shape on a poster (a mask of logo/symbol.svg around an <img>).

## PASS
- [strategy] one idea, 9 words: "One cell per post, coloured by what came back."
- [colour] the brand colour #f2e54b (yellow) is clear of all 4 competitors (nearest: x-md (mdfromx.com), distance 25.5).
- [colour] #000000 on #fffaea (text): 20.11
- [colour] #000000 on #f2e54b (text): 16.08
- [colour] #000000 on #f6ecd3 (text): 17.86
- [colour] #fffaea on #000000 (text): 20.11
- [colour] #f2e54b on #000000 (text): 16.08
- [colour] #fffaea on #196118 (text): 7.28
- [colour] #196118 on #fffaea (text): 7.28
- [colour] #464646 on #fffaea (text): 9.04
- [colour] #0e80c7 on #fffaea (ui): 4.08
- [logo] the symbol has 35 points.
- [pixels] the favicon has its own ground plate.
- [pixels] the logo holds at its minimum size of 96 px (24% survives).
- [gradients] "Lamp" is defined in full (linear, grain 0.3).
- [gradients] "Press room" is defined in full (radial, grain 0.32).
- [gradients] "Proof sheet" is defined in full (mesh, grain 0.28).
- [measured] the lit symbol keeps the symbol's silhouette (96% agreement).
