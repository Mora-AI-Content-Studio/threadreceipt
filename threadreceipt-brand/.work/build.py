#!/usr/bin/env python3
"""Builds the directions page and the logo files for each direction from the outlined SVGs.
Run from threadreceipt-brand/:  python3 .work/build.py"""
import re, json, html
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def paths(svg_file):
    s = (ROOT / svg_file).read_text()
    vb = [float(x) for x in re.search(r'viewBox="([^"]+)"', s).group(1).split()]
    ps = re.findall(r'<path[^>]*?id="([^"]+)"[^>]*?d="([^"]+)"', s) or [(f"p{i}", d) for i, d in enumerate(re.findall(r'd="([^"]+)"', s))]
    if not ps:
        ps = [(f"p{i}", d) for i, d in enumerate(re.findall(r'\bd="([^"]+)"', s))]
    return vb, ps


def g(ps, fill, accent=None, accent_ids=()):
    out = []
    for pid, d in ps:
        f = accent if (accent and pid in accent_ids) else fill
        out.append(f'<path d="{d}" fill="{f}"/>')
    return "".join(out)


# ---------------------------------------------------------------- directions
D = {
    "a": dict(
        key="a", name="Cells", palette="Outrider",
        font="Faustina", font_file="faustina-500", body_font="Faustina", mono=False,
        sym="a/symbol.svg", word="a/wordmark.svg", dot_ids=("add0",),
        idea="Every result is a column of posts, and each post gets a colour for what came back.",
        mark="A lowercase t built from seven square cells, one per post. At 16 px the gutters close and it reads as a solid t; large, the cells show and can take the status colours.",
        hand="The dot of the i is a square cell, in the colour for complete on the colour lockup.",
        world="A field of status cells: each row stands for a thread, each cell for a post, coloured by what was retrieved. These rows are illustrative; the built version would draw them from the test fixtures' real results.",
        why_type="Faustina 500, a sturdy text serif chosen from an 18-face specimen of the name (also weighed: Libertinus Serif, Cardo, Aleo, Bitter). A serif is rare among developer tools, and its open counters keep 13 letters readable small.",
        colours=[  # exact, sampled from the Outrider board
            ("Putty", "#d7d1b9", "Ground, mats, borders", 34),
            ("Paper", "#fffcf3", "Page and cards", 26),
            ("Ink", "#272727", "Logo, text, buttons", 22),
            ("Green", "#679e41", "Complete, only", 6),
            ("Orange", "#fea346", "Partial, only", 6),
            ("Blue", "#478dff", "Not verified, only", 6),
        ],
        tints=["#f4eed8", "#abdc5f", "#cbe733", "#fee28f", "#fede65", "#86f0fe", "#76d6ff", "#404038", "#34421f", "#fffceb"],
        ground="#d7d1b9", paper="#fffcf3", ink="#272727", brand="#272727", dot="#679e41",
        s_complete="#679e41", s_partial="#fea346", s_unknown="#478dff",
        light=dict(background="#fffcf3", surface="#fffcf3", **{"surface-muted": "#f4eed8"}, foreground="#272727",
                   **{"text-secondary": "#404038", "text-muted": "#6b6a62", "border": "#d7d1b9", "border-strong": "#bfb89c",
                      "accent": "#272727", "accent-strong": "#272727", "accent-foreground": "#fffcf3",
                      "success": "#477c1b", "warning": "#9c5900", "info": "#1f65d3", "danger": "oklch(53% .18 10)"}),
        dark=dict(background="#272727", surface="#2e2e2c", **{"surface-muted": "#404038"}, foreground="#fffcf3",
                  **{"text-secondary": "#d7d1b9", "text-muted": "#b3af9d", "border": "#404038", "border-strong": "#5a5a50",
                     "accent": "#fffcf3", "accent-strong": "#ffffff", "accent-foreground": "#272727",
                     "success": "#abdc5f", "warning": "#fea346", "info": "#76d6ff", "danger": "oklch(71% .155 8)"}),
        contrast="Light: text 14.6:1, muted 4.7:1 on the muted surface, badges 5.2 to 6.0:1. Dark: text 14.6:1, muted 4.75:1 on the muted surface, badges 5.7 to 7.5:1.",
        nearest="Ink and putty sit with no competitor. Green, orange and blue only ever mark a status. The blue is 4.9 from Thread Reader's blue (#3b7bbf), so it never owns a surface.",
        risk="The cell letter is close in spirit to Outrider's own pixel r, and pixel marks are common in developer tools now (Astral's uv is one).",
    ),
    "b": dict(
        key="b", name="Stub", palette="Mason",
        font="Valley Sans", font_file="valley-sans-700", body_font="Valley Sans", mono=False,
        sym="b/symbol.svg", word="b/wordmark.svg", dot_ids=("add0",),
        idea="The stub is the part you keep: proof of what you got, and what you didn't.",
        mark="A ticket stub: a block with a bite out of each side and one clean cut that leaves the stub. It reads as a ticket at 16 px and fills a square avatar.",
        hand="The dot of the i is a tiny stub with both bites taken out.",
        world="Félix Vallotton's print Box Office (zincograph, 1893), a crowd waiting at a ticket window, printed in two of Mason's inks. Public domain (Art Institute of Chicago, CC0).",
        why_type="Valley Sans 700, a broad grotesk chosen from an 18-face specimen of the name (also weighed: 42dot Sans, M PLUS 2, Encode Sans Semi Condensed). Wide, even letters hold a 13-letter name together at README size.",
        colours=[  # exact, sampled from the Mason board
            ("Yellow", "#f2e54b", "Owns the brand: avatar, card, highlights", 30),
            ("Cream", "#f6ecd3", "Ground", 22),
            ("Page", "#fffaea", "Page and cards", 18),
            ("Black", "#000000", "Logo, text", 16),
            ("Forest", "#196118", "Buttons, links, complete", 10),
            ("Cobalt", "#0e80c7", "Partial, only", 4),
        ],
        tints=["#fff58b", "#4eab50", "#67c6ff", "#464646", "#f3eddf", "#bcb5a3"],
        ground="#f2e54b", paper="#fffaea", ink="#000000", brand="#f2e54b", dot="#000000",
        s_complete="#196118", s_partial="#0e80c7", s_unknown="#464646",
        light=dict(background="#fffaea", surface="#fffaea", **{"surface-muted": "#f3eddf"}, foreground="#000000",
                   **{"text-secondary": "#464646", "text-muted": "#64625c", "border": "#f6ecd3", "border-strong": "#bcb5a3",
                      "accent": "#196118", "accent-strong": "#084809", "accent-foreground": "#fffaea",
                      "success": "#196118", "warning": "#0071b3", "info": "#464646", "danger": "oklch(53% .18 10)"}),
        dark=dict(background="#000000", surface="#141414", **{"surface-muted": "#1f1f1c"}, foreground="#fffaea",
                  **{"text-secondary": "#f6ecd3", "text-muted": "#a8a397", "border": "#2a2a26", "border-strong": "#464646",
                     "accent": "#f2e54b", "accent-strong": "#fff58b", "accent-foreground": "#000000",
                     "success": "#4eab50", "warning": "#67c6ff", "info": "#bcb5a3", "danger": "oklch(71% .155 8)"}),
        contrast="Light: text 20:1, muted 5.2:1 on the muted surface, button 7.3:1, badges 6.2 to 9.8:1. Dark: text 20:1, muted 6.6:1, button 16:1, badges 6.8 to 9.8:1.",
        nearest="Yellow is 25.5 from the nearest competitor colour (x-md's green), the furthest of any colour in either palette. Yellow only ever means the brand: partial is cobalt, not verified is grey (as the site already shows it), so the owner colour never says something is missing. Cobalt is 2.5 from Thread Reader's blue, so it is kept to that one job.",
        risk="Black on yellow can read as a warning sign, so the yellow is a ground and a highlight and never carries a status or sits behind an error. A ticket is a common icon; the clean cut and the kept stub are what make it this one. At 16 px the thin cut closes, so the favicon is redrawn heavier: no side margin, a cut twice as wide."
    ),
    "c": dict(
        key="c", name="Quote", palette="Outrider, dark",
        font="Iosevka Etoile", font_file="iosevka-etoile-700", body_font="Iosevka Aile", mono=True,
        sym="c/symbol.svg", word="c/wordmark.svg", dot_ids=("add0",),
        idea="Quoted, never rewritten: the post's own words, and a note of what's missing.",
        mark="A pair of square closing quotation marks. Every post comes out as a block quote, and the tool never fills a gap with made-up text.",
        hand="The dot of the i is a single square quote mark.",
        world="Grain gradients in the Outrider palette on an ink ground, set like a terminal.",
        why_type="Iosevka Etoile 700, a slab monospace chosen from an 18-face specimen of the name (also weighed: Pitagon Sans Mono, JetBrains Mono, Lilex). The body is Iosevka Aile, its proportional sibling.",
        colours=[
            ("Ink", "#272727", "Ground", 48),
            ("Paper", "#fffcf3", "Text, logo", 24),
            ("Lime", "#cbe733", "Owns the brand: button, quote mark", 12),
            ("Putty", "#d7d1b9", "Secondary text", 8),
            ("Orange", "#fea346", "Partial, only", 4),
            ("Blue", "#76d6ff", "Not verified, only", 4),
        ],
        tints=["#404038", "#34421f", "#abdc5f", "#fede65", "#86f0fe"],
        ground="#272727", paper="#fffcf3", ink="#272727", brand="#cbe733", dot="#cbe733",
        s_complete="#abdc5f", s_partial="#fea346", s_unknown="#76d6ff",
        light=dict(background="#fffcf3", surface="#fffcf3", **{"surface-muted": "#f4eed8"}, foreground="#272727",
                   **{"text-secondary": "#404038", "text-muted": "#6b6a62", "border": "#d7d1b9", "border-strong": "#bfb89c",
                      "accent": "#34421f", "accent-strong": "#272727", "accent-foreground": "#cbe733",
                      "success": "#477c1b", "warning": "#9c5900", "info": "#1f65d3", "danger": "oklch(53% .18 10)"}),
        dark=dict(background="#272727", surface="#2e2e2c", **{"surface-muted": "#404038"}, foreground="#fffcf3",
                  **{"text-secondary": "#d7d1b9", "text-muted": "#b3af9d", "border": "#404038", "border-strong": "#5a5a50",
                     "accent": "#cbe733", "accent-strong": "#e2f27a", "accent-foreground": "#272727",
                     "success": "#abdc5f", "warning": "#fea346", "info": "#76d6ff", "danger": "oklch(71% .155 8)"}),
        contrast="Dark: text 14.6:1, muted 4.75:1 on the muted surface, button 10.7:1, badges 5.7 to 7.5:1. Light: button 7.7:1, badges 5.2 to 6.0:1.",
        nearest="A lime on near-black is where Astral (uv, ruff) already lives, and a dark monospace page is the category's default (x-md, tweet.md).",
        risk="It is the expected look for a developer tool. The quote mark is also a stock icon for testimonials; squaring it helps, but not enough to own it.",
    ),
}

# ---------------------------------------------------------------- svg builders


def lockup_svg(d, fg, dot=None, h=None, sym_fill=None, word_fill=None):
    """Symbol left of the wordmark, symbol height = ascender height, baseline aligned."""
    svb, sps = paths(d["sym"])
    wvb, wps = paths(d["word"])
    asc = 140.0
    s = asc / 64.0
    gap = 46
    wx = asc + gap - wvb[0]
    width = asc + gap + wvb[2]
    top = min(-asc, wvb[1]) - 4
    bottom = wvb[1] + wvb[3] + 4
    sym = f'<g transform="translate(0,{-asc}) scale({s})">{g(sps, sym_fill or fg)}</g>'
    word = f'<g transform="translate({wx},0)">{g(wps, word_fill or fg, dot, d["dot_ids"])}</g>'
    hh = f' height="{h}"' if h else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 {top:.1f} {width + 4:.1f} {bottom - top:.1f}"{hh} role="img" aria-label="threadreceipt">{sym}{word}</svg>'


def word_svg(d, fg, dot=None, h=None):
    vb, ps = paths(d["word"])
    hh = f' height="{h}"' if h else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{" ".join(str(v) for v in vb)}"{hh} role="img" aria-label="threadreceipt">{g(ps, fg, dot, d["dot_ids"])}</svg>'


def symbol_svg(d, fg, bg=None, pad=0, size=None, radius=0, cells=None):
    vb, ps = paths(d["sym"])
    sz = f' width="{size}" height="{size}"' if size else ""
    span = 64 + 2 * pad
    back = f'<rect x="{-pad}" y="{-pad}" width="{span}" height="{span}" rx="{radius}" fill="{bg}"/>' if bg else ""
    if cells:  # colour each cell of the A symbol by status
        body = "".join(f'<path d="{dd}" fill="{cells[i % len(cells)]}"/>' for i, (_, dd) in enumerate(ps))
    else:
        body = g(ps, fg)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-pad} {-pad} {span} {span}"{sz} role="img" aria-label="threadreceipt symbol">{back}{body}</svg>'


def favicon_svg(d, fg, bg):
    if d["key"] == "b":  # redrawn heavier for 16 px: no side padding, wider cut
        vb, ps = paths("b/favicon-symbol.svg")
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 70 70"><rect x="-3" y="-3" width="70" height="70" rx="12" fill="{bg}"/>{g(ps, fg)}</svg>'
    return symbol_svg(d, fg, bg, pad=6, radius=14)


# ---------------------------------------------------------------- write logo files
for k, d in D.items():
    out = ROOT / k
    (out / "symbol-black.svg").write_text(symbol_svg(d, "#000"))
    (out / "symbol-mono.svg").write_text(symbol_svg(d, "currentColor"))
    (out / "lockup.svg").write_text(lockup_svg(d, d["ink"], d["dot"] if k != "b" else None))
    (out / "lockup-mono.svg").write_text(lockup_svg(d, "currentColor"))
    (out / "lockup-reversed.svg").write_text(lockup_svg(d, d["paper"], d["dot"] if k == "c" else None))
    (out / "favicon.svg").write_text(favicon_svg(d, d["paper"] if k != "b" else "#000", d["ink"] if k != "b" else d["brand"]))
    (out / "avatar.svg").write_text(symbol_svg(d, d["ink"] if k != "c" else d["brand"], d["ground"] if k != "c" else d["ink"], pad=22))

# ---------------------------------------------------------------- pieces of the page

GRAIN = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>\")"


def status_grid(d, rows=7, cols=26, cell=34, gap=6, seed=3):
    """A field of status cells. Each row is one thread; a row is mostly one status, as real results are."""
    import random
    r = random.Random(seed)
    col = {"c": d["s_complete"], "p": d["s_partial"], "u": d["s_unknown"]}
    out = []
    for y in range(rows):
        n = r.randint(9, cols)
        kind = r.choice("ccccpu")
        for x in range(n):
            if kind == "c":
                c = col["c"]
            elif kind == "p":
                c = "none" if r.random() < .28 else col["p"]
            else:
                c = col["u"] if x < n - 1 else "none"
            if c == "none":
                out.append(f'<rect x="{x*(cell+gap)+2}" y="{y*(cell+gap)+2}" width="{cell-4}" height="{cell-4}" fill="none" stroke="{d["ink"]}" stroke-width="3" stroke-dasharray="5 4"/>')
            else:
                out.append(f'<rect x="{x*(cell+gap)}" y="{y*(cell+gap)}" width="{cell}" height="{cell}" fill="{c}"/>')
    W = cols * (cell + gap)
    H = rows * (cell + gap)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMinYMin slice" width="100%" height="100%">{"".join(out)}</svg>'


def tokens_css(d, theme):
    t = d[theme]
    return ";".join(f"--{k}:{v}" for k, v in t.items())


def site_mock(d, theme):
    t = d[theme]
    fg = t["foreground"]
    dot = d["dot"] if (d["key"] == "a" and theme == "light") or d["key"] == "c" else None
    head = lockup_svg(d, fg, dot, h=22)
    df = f"'{d['font']}'"
    bf = f"'{d['body_font']}'"
    return f'''
<div class="site" style="{tokens_css(d, theme)};--font-display:{df},serif;--font-body:{bf},system-ui">
  <div class="site-nav">{head}<span class="site-links"><span>Command line</span><span>Agent skill</span><span>GitHub</span></span></div>
  <div class="site-body">
    <h4 class="site-h">Turn an X post into Markdown your agent can trust</h4>
    <p class="site-lede">Every result says whether it is the whole source: complete, partial, not verified or unavailable.</p>
    <div class="site-form"><span class="site-input">https://x.com/user/status/123</span><span class="site-btn">Convert</span></div>
    <div class="site-badges">
      <span class="bdg" style="--tone:var(--success)"><i></i>Complete</span>
      <span class="bdg" style="--tone:var(--warning)"><i></i>Partial</span>
      <span class="bdg" style="--tone:var(--info)"><i></i>Not verified</span>
      <span class="bdg" style="--tone:var(--danger)"><i></i>Unavailable</span>
    </div>
    <div class="site-out"><span class="mk">---</span><br>status: <b>partial</b><br>reasons: [thread_search_incomplete]<br><span class="mk">---</span><br>&gt; The first post of the thread, quoted as written.</div>
  </div>
</div>'''


def readme_mock(d, theme):
    dark = theme == "dark"
    bg, fg, sub, line = ("#0d1117", "#e6edf3", "#9198a1", "#3d444d") if dark else ("#ffffff", "#1f2328", "#59636e", "#d1d9e0")
    if d["key"] == "b":
        logo = lockup_svg(d, "#fffaea" if dark else "#000000", h=44)
    elif d["key"] == "c":
        logo = lockup_svg(d, "#fffcf3" if dark else "#272727", d["brand"] if dark else "#477c1b", h=44)
    else:
        logo = lockup_svg(d, "#fffcf3" if dark else "#272727", d["dot"], h=44)
    return f'''
<div class="gh" style="background:{bg};color:{fg};--line:{line};--sub:{sub}">
  <div class="gh-bar"><span class="gh-file">README.md</span></div>
  <div class="gh-body">
    <div class="gh-logo">{logo}</div>
    <p>Turns an X post or thread into Markdown or JSON for an agent, and says whether the result is the whole source.</p>
    <p class="gh-sub">Every result is labelled <b>complete</b>, <b>partial</b>, <b>not verified</b> or <b>unavailable</b>.</p>
  </div>
</div>'''


def social_card(d):
    k = d["key"]
    line = "A receipt for every thread you give your agent."
    if k == "a":
        lock = lockup_svg(d, d["ink"], d["dot"], h=58)
        return f'''
<div class="card lit" style="background:{d['ground']}">
  <div class="card-grid">{status_grid(d)}</div>
  <div class="card-sheet" style="background:{d['paper']};color:{d['ink']}">
    <div>{lock}</div>
    <p style="font-family:'Faustina';font-size:38px;line-height:1.12;margin:0">{line}</p>
    <p class="card-legend"><i style="background:{d['s_complete']}"></i>complete <i style="background:{d['s_partial']}"></i>partial <i style="background:{d['s_unknown']}"></i>not verified <i class="hollow"></i>missing</p>
  </div>
</div>'''
    if k == "b":
        lock = lockup_svg(d, "#000000", h=54)
        return f'''
<div class="card lit" style="background:{d['ground']}">
  <img class="card-art" src="imagery/b-boxoffice-green.png" alt="">
  <div class="card-sheet" style="background:#fffaea;color:#000">
    <div>{lock}</div>
    <p style="font-family:'Valley Sans';font-weight:700;font-size:40px;line-height:1.08;letter-spacing:-.01em;margin:0">{line}</p>
    <p class="card-legend" style="font-family:'Valley Sans'"><i style="background:#196118"></i>complete <i style="background:#0e80c7"></i>partial <i style="background:#464646"></i>not verified</p>
  </div>
</div>'''
    lock = lockup_svg(d, d["paper"], d["brand"], h=50)
    big = symbol_svg(d, d["brand"])
    return f'''
<div class="card lit-dark" style="background:{d['ink']}">
  <div class="card-quote">{big}</div>
  <div class="card-mono" style="color:{d['paper']}">
    <div>{lock}</div>
    <p style="font-family:'Iosevka Etoile';font-size:36px;line-height:1.2;margin:0">{line}</p>
    <p class="card-legend" style="font-family:'Iosevka Aile';color:#d7d1b9">status: <b style="color:{d['s_partial']}">partial</b> &nbsp;reasons: thread_search_incomplete</p>
  </div>
</div>'''


def key_visual(d):
    k = d["key"]
    if k == "a":
        return f'''<div class="kv lit grain" style="background:{d['ground']}"><div class="kv-grid">{status_grid(d, rows=12, cols=30, seed=11)}</div>
        <div class="kv-sym">{symbol_svg(d, d['ink'], cells=[d['ink']]*6 + [d['s_partial']])}</div></div>'''
    if k == "b":
        return f'''<div class="kv grain" style="background:#f2e54b"><img src="imagery/b-boxoffice-green.png" alt="Box Office, Félix Vallotton, 1893, printed in forest and yellow"></div>'''
    return f'''<div class="kv lit-dark grain" style="background:{d['ink']}"><img src="imagery/c-gradient-dark.png" alt=""><div class="kv-c">{symbol_svg(d, d['brand'])}</div></div>'''


def tab(d, fav):
    return f'<div class="tab"><span class="fav">{fav}</span>threadreceipt</div>'


def palette(d):
    bars = "".join(
        f'<div class="pb" style="flex:{share};background:{hexv};color:{"#000" if hexv.lower() in ("#fffcf3","#fffaea","#f6ecd3","#d7d1b9","#f2e54b","#fea346","#cbe733","#76d6ff") else "#fff"}"><b>{name}</b><span>{hexv.upper()}</span><span>{share}%</span><em>{use}</em></div>'
        for name, hexv, use, share in d["colours"])
    tints = "".join(f'<div style="background:{t}" title="{t}"></div>' for t in d["tints"])
    return f'<div class="pal">{bars}</div><div class="tints">{tints}</div>'


def token_table(d):
    rows = []
    for k in d["light"]:
        lv, dv = d["light"][k], d["dark"][k]
        sw = lambda v: f'<i style="background:{v}"></i>'
        rows.append(f"<tr><td><code>--{k}</code></td><td>{sw(lv)}<code>{lv}</code></td><td>{sw(dv)}<code>{dv}</code></td></tr>")
    return f'<table class="tok"><thead><tr><th>Arc token</th><th>Light</th><th>Dark</th></tr></thead><tbody>{"".join(rows)}</tbody></table>'


def direction(d, letter):
    k = d["key"]
    big_lock = lockup_svg(d, d["ink"] if k != "c" else d["paper"], d["dot"] if k != "b" else None)
    hero_bg = d["ground"]
    av_fg = d["ink"] if k != "c" else d["brand"]
    av_bg = d["ground"] if k != "c" else d["ink"]
    if k == "b":
        av_fg, av_bg = "#000000", "#f2e54b"
    fav = favicon_svg(d, d["paper"] if k != "b" else "#000", d["ink"] if k != "b" else d["brand"])
    fav_dark = favicon_svg(d, d["ink"] if k == "a" else ("#000" if k == "b" else d["ink"]), d["paper"] if k == "a" else (d["brand"]))
    sizes = "".join(f'<div class="sz"><div>{symbol_svg(d, "currentColor", size=s)}</div><span>{s} px</span></div>' for s in (96, 48, 32, 24, 16))
    av = symbol_svg(d, av_fg, av_bg, pad=22, size=128)
    av_round = f'<div class="avr">{symbol_svg(d, av_fg, av_bg, pad=22, size=88)}</div>'
    return f'''
<section class="dir" id="{k}">
  <header class="dir-head"><span class="letter">{letter}</span><div><h2>{d['name']}</h2><p>{html.escape(d['idea'])}</p></div><span class="pal-name">Palette: {d['palette']}</span></header>

  <div class="hero lit grain" style="background:{hero_bg if k!='c' else d['ink']}">{big_lock}</div>

  <div class="row3">
    <div class="tile"><h3>Symbol</h3><div class="sym-big" style="color:{d['ink'] if k!='c' else d['ink']}">{symbol_svg(d, d['ink'] if k != 'c' else d['ink'], size=150)}</div><div class="sizes">{sizes}</div><p>{html.escape(d['mark'])}</p></div>
    <div class="tile"><h3>GitHub avatar and favicon</h3>
      <div class="avs">{av}{av_round}</div>
      <div class="tabs"><div class="tabbar light">{tab(d, fav)}<div class="tab dim">Pull requests</div></div><div class="tabbar dark">{tab(d, fav_dark)}<div class="tab dim">Issues</div></div></div>
      <p>The avatar is the symbol filling a square on the brand ground, so GitHub's round crop and its 16 px uses keep it. The favicon is the symbol on a solid tile, one for each browser theme.</p></div>
    <div class="tile"><h3>Type and hand move</h3>
      <div class="spec" style="font-family:'{d['font']}'">Aa</div>
      <div class="spec-line" style="font-family:'{d['font']}'">threadreceipt says what is missing</div>
      <p>{html.escape(d['why_type'])}</p><p><b>Drawn by hand:</b> {html.escape(d['hand'])}</p></div>
  </div>

  <h3 class="sub">README header, light and dark</h3>
  <div class="row2">{readme_mock(d, 'light')}{readme_mock(d, 'dark')}</div>

  <h3 class="sub">Social card (1280 by 640, shown at half size)</h3>
  <div class="row-card">{social_card(d)}</div>

  <h3 class="sub">The site on Arc, light and dark</h3>
  <div class="row2">{site_mock(d, 'light')}{site_mock(d, 'dark')}</div>

  <div class="row2 split">
    <div><h3 class="sub">Brand world</h3>{key_visual(d)}<p class="note">{html.escape(d['world'])}</p></div>
    <div><h3 class="sub">Palette, exact</h3>{palette(d)}<p class="note">{html.escape(d['nearest'])}</p></div>
  </div>

  <details class="tokens"><summary>Arc token mapping (overrides existing tokens only, nothing new)</summary>{token_table(d)}<p class="note">WCAG contrast, measured with Arc's own badge mix: {d['contrast']} Status text uses darker steps of the palette's own hues (OKLCH engine); the exact palette colours are fills.</p></details>
  <p class="risk"><b>Risk.</b> {html.escape(d['risk'])}</p>
</section>'''


# ---------------------------------------------------------------- page
FONTFACES = "".join(
    f"@font-face{{font-family:'{fam}';src:url(fonts/{f}.woff2) format('woff2');font-weight:{w};font-display:block}}"
    for fam, f, w in [("Faustina", "faustina-500", 500), ("Faustina", "faustina-700", 700), ("Valley Sans", "valley-sans-400", 400),
                      ("Valley Sans", "valley-sans-700", 700), ("Iosevka Etoile", "iosevka-etoile-400", 400), ("Iosevka Etoile", "iosevka-etoile-700", 700),
                      ("Iosevka Aile", "iosevka-aile-400", 400), ("Iosevka Aile", "iosevka-aile-700", 700)])

CSS = FONTFACES + r"""
:root{--bg:#f4f3ef;--fg:#1d1d1b;--sub:#5d5c57;--line:#dddbd3;--card:#ffffff;color-scheme:light}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#161615;--fg:#f1efe8;--sub:#a3a199;--line:#2e2d2a;--card:#1f1f1d;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#161615;--fg:#f1efe8;--sub:#a3a199;--line:#2e2d2a;--card:#1f1f1d;color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif}
main{max-width:1240px;margin:0 auto;padding:56px 24px 96px}
h1{font-size:34px;line-height:1.15;font-weight:600;letter-spacing:-.02em;margin:0 0 14px}
h2{font-size:26px;font-weight:600;margin:0;letter-spacing:-.01em}
h3{font-size:14px;font-weight:600;margin:0 0 12px}
.lede{font-size:17px;max-width:760px;color:var(--sub);margin:0 0 10px}
.lede b{color:var(--fg)}
nav.toc{display:flex;gap:18px;flex-wrap:wrap;margin:22px 0 0;font-size:14px}
nav.toc a{color:var(--fg)}
.pick{margin:36px 0 0;padding:28px;background:var(--card);border:1px solid var(--line);border-radius:14px;display:grid;grid-template-columns:220px 1fr;gap:28px;align-items:center}
.pick p{margin:0 0 10px;max-width:780px}
.pick-av svg{width:100%;height:auto;border-radius:14px;display:block}
section{margin-top:72px}
.oss{display:grid;grid-template-columns:repeat(5,1fr);gap:14px;margin:18px 0}
.oss figure{margin:0;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px}
.oss img{width:100%;border-radius:8px;display:block}
.oss figcaption{font-size:13px;color:var(--sub);margin-top:10px}
.oss figcaption b{color:var(--fg);display:block}
.lessons{columns:2;column-gap:40px;padding-left:18px;max-width:1100px}
.lessons li{margin:0 0 10px;break-inside:avoid}
.src{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:18px}
.src figure{margin:0}.src img{width:100%;border-radius:10px;display:block;border:1px solid var(--line)}
.src figcaption{font-size:13px;color:var(--sub);margin-top:8px}
.dir{border-top:1px solid var(--line);padding-top:48px}
.dir-head{display:flex;gap:18px;align-items:flex-start;margin-bottom:22px}
.dir-head p{margin:4px 0 0;color:var(--sub);font-size:16px;max-width:720px}
.letter{width:40px;height:40px;border-radius:10px;background:var(--fg);color:var(--bg);display:grid;place-items:center;font-weight:700;flex:none}
.pal-name{margin-left:auto;font-size:13px;color:var(--sub);white-space:nowrap;padding-top:8px}
.hero{border-radius:16px;height:300px;display:grid;place-items:center;position:relative;overflow:hidden}
.hero svg{width:min(70%,760px);height:auto;position:relative;z-index:1}
.lit{background-image:radial-gradient(120% 90% at 15% 0%,rgba(255,255,255,.38),rgba(255,255,255,0) 60%),radial-gradient(90% 70% at 100% 100%,rgba(0,0,0,.10),rgba(0,0,0,0) 70%)!important}
.lit-dark{background-image:radial-gradient(120% 90% at 15% 0%,rgba(255,255,255,.08),rgba(255,255,255,0) 60%)!important}
.grain{position:relative}.grain::after{content:"";position:absolute;inset:0;background-image:GRAIN;opacity:.16;mix-blend-mode:multiply;pointer-events:none;z-index:2}
.row3{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:16px}
.row2{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.row2.split{margin-top:28px;align-items:start}
.tile{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:20px}
.tile p{font-size:14px;color:var(--sub);margin:12px 0 0}.tile p b{color:var(--fg)}
.sym-big{display:grid;place-items:center;padding:8px 0 16px;background:#fff;border-radius:10px}
.sizes{display:flex;gap:16px;align-items:flex-end;margin-top:14px;color:var(--fg)}
.sz{display:flex;flex-direction:column;align-items:center;gap:6px}.sz span{font-size:11px;color:var(--sub)}
.avs{display:flex;gap:20px;align-items:center}
.avs>svg{border-radius:14px;box-shadow:0 1px 2px rgba(0,0,0,.08),0 8px 22px rgba(0,0,0,.08)}
.avr{width:88px;height:88px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 1px var(--line)}.avr svg{display:block}
.tabs{margin-top:18px;display:grid;gap:8px}
.tabbar{display:flex;gap:2px;padding:6px 6px 0;border-radius:10px 10px 0 0}
.tabbar.light{background:#dfe1e5}.tabbar.dark{background:#202124}
.tab{display:flex;align-items:center;gap:8px;font:12px system-ui;padding:8px 12px;border-radius:8px 8px 0 0;min-width:150px}
.light .tab{background:#fff;color:#202124}.dark .tab{background:#35363a;color:#e8eaed}
.tab.dim{background:transparent!important;opacity:.7}
.fav svg{width:16px;height:16px;display:block}
.spec{font-size:120px;line-height:1;letter-spacing:-.02em}
.spec-line{font-size:20px;margin-top:8px}
.sub{margin:36px 0 12px}
.gh{border-radius:12px;border:1px solid var(--line);overflow:hidden;font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
.gh-bar{padding:10px 16px;border-bottom:1px solid var(--line);font-weight:600;font-size:13px}
.gh-body{padding:28px 28px 22px}
.gh-logo{padding-bottom:16px;border-bottom:1px solid var(--line);margin-bottom:16px}.gh-logo svg{display:block;height:44px;width:auto}
.gh p{margin:0 0 10px}.gh-sub{color:var(--sub)}
.row-card{display:flex}
.card{width:640px;height:320px;border-radius:12px;position:relative;overflow:hidden;display:flex;align-items:center;max-width:100%;box-shadow:0 1px 2px rgba(0,0,0,.08),0 12px 32px rgba(0,0,0,.10)}
.card-grid{position:absolute;inset:-6px;opacity:1}
.card-sheet{position:relative;z-index:1;margin-left:28px;width:330px;padding:24px 24px 20px;border-radius:4px;display:grid;gap:14px;box-shadow:0 1px 2px rgba(0,0,0,.10),0 10px 30px rgba(0,0,0,.18)}
.card-sheet svg{height:26px;width:auto;display:block}
.card-sheet p:not(.card-legend){font-size:22px!important}
.card-legend{font:11px/1.6 system-ui;margin:0;display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center}
.card-legend i{width:11px;height:11px;display:inline-block}.card-legend i.hollow{outline:1.5px dashed currentColor;outline-offset:-1.5px}
.card-art{position:absolute;right:0;top:0;height:100%;width:62%;object-fit:cover;object-position:60% 50%}
.card-quote{position:absolute;right:-30px;top:-40px;width:330px;opacity:1}.card-quote svg{width:100%;height:auto}
.card-mono{position:relative;z-index:1;padding:28px;display:grid;gap:16px;width:420px}
.card-mono svg{height:24px;width:auto;display:block}.card-mono p:not(.card-legend){font-size:20px!important}
.site{background:var(--background);color:var(--foreground);border-radius:14px;border:1px solid var(--border);overflow:hidden;font-family:var(--font-body)}
.site-nav{display:flex;align-items:center;justify-content:space-between;padding:14px 20px;border-bottom:1px solid var(--border)}
.site-nav svg{height:20px;width:auto;display:block}
.site-links{display:flex;gap:14px;font-size:12px;color:var(--text-secondary)}
.site-body{padding:30px 24px 26px}
.site-h{font-family:var(--font-display);font-size:28px;line-height:1.12;font-weight:500;letter-spacing:-.015em;margin:0 0 10px;max-width:420px}
.site-lede{font-size:13.5px;color:var(--text-secondary);margin:0 0 18px;max-width:440px}
.site-form{display:flex;gap:8px}
.site-input{flex:1;border:1px solid var(--border-strong);background:var(--surface);color:var(--text-muted);border-radius:12px;padding:10px 12px;font-size:13px}
.site-btn{background:var(--accent);color:var(--accent-foreground);border-radius:12px;padding:10px 16px;font-size:13px;font-weight:500}
.site-badges{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0}
.bdg{font-size:12px;font-weight:500;border-radius:6px;padding:3px 9px;display:inline-flex;gap:6px;align-items:center;background:color-mix(in oklab,var(--tone) 12%,var(--surface));color:color-mix(in oklab,var(--tone) 84%,var(--foreground))}
.bdg i{width:7px;height:7px;border-radius:2px;background:var(--tone)}
.site-out{font:12px/1.55 ui-monospace,Menlo,monospace;background:var(--surface-muted);border-radius:10px;padding:12px 14px;color:var(--foreground)}
.site-out .mk{color:var(--text-muted)}
.kv{border-radius:14px;height:320px;overflow:hidden;position:relative}
.kv img{width:100%;height:100%;object-fit:cover;display:block}
.kv-grid{position:absolute;inset:16px}
.kv-sym{position:absolute;right:28px;bottom:24px;width:150px;padding:14px;background:#fffcf3;box-shadow:0 2px 4px rgba(0,0,0,.12),0 16px 36px rgba(0,0,0,.2)}
.kv-sym svg{display:block;width:100%;height:auto}
.kv-c{position:absolute;left:36px;bottom:30px;width:140px}.kv-c svg{width:100%;height:auto;display:block}
.pal{display:flex;height:230px;border-radius:12px;overflow:hidden;border:1px solid var(--line)}
.pb{padding:12px 10px;display:flex;flex-direction:column;gap:2px;font-size:12px;min-width:78px;overflow:hidden;overflow-wrap:anywhere}
.pb b{font-size:13px}.pb em{font-style:normal;opacity:.85;margin-top:auto;font-size:11.5px;line-height:1.3}
.tints{display:flex;height:34px;margin-top:6px;border-radius:8px;overflow:hidden;border:1px solid var(--line)}.tints div{flex:1}
.note{font-size:13.5px;color:var(--sub);margin:10px 0 0}
details.tokens{margin-top:24px;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px 18px}
details.tokens summary{cursor:pointer;font-weight:600;font-size:14px}
.tok{border-collapse:collapse;margin-top:12px;font-size:13px;width:100%}
.tok td,.tok th{text-align:left;padding:5px 10px;border-bottom:1px solid var(--line)}
.tok i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:8px;vertical-align:-1px;box-shadow:0 0 0 1px rgba(0,0,0,.12)}
.risk{font-size:14px;color:var(--sub);margin:16px 0 0;max-width:900px}.risk b{color:var(--fg)}
.cmp{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:18px}
.cmp>div{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px}
.cmp .row{display:flex;gap:10px;align-items:center;margin-bottom:12px}
.cmp svg{display:block}
footer{margin-top:72px;font-size:13px;color:var(--sub);border-top:1px solid var(--line);padding-top:20px}
.row3>*,.row2>*,.oss>*,.src>*,.cmp>*{min-width:0}
@media (max-width:900px){main{padding:36px 16px 72px}.pick-av{max-width:140px}.card{height:auto;min-height:320px;flex-direction:column;align-items:stretch}.card-sheet{width:auto;margin:16px}.card-mono{width:auto}.card-art{position:relative;width:100%;height:180px}.card-quote{width:180px;right:-20px;top:-20px}.sizes{flex-wrap:wrap}.dir-head{gap:12px}.tok{font-size:11.5px}.tok code{word-break:break-all}.pal{height:auto;flex-wrap:wrap}.pb{flex:1 1 30%!important;min-height:120px}.spec{font-size:88px}.row3,.row2,.oss,.src,.cmp{grid-template-columns:1fr}.pick{grid-template-columns:1fr}.lessons{columns:1}.pal-name{display:none}.hero{height:200px}.card{transform:none}}
""".replace("GRAIN", GRAIN)

A, B, C = D["a"], D["b"], D["c"]


def cmp_cell(d, letter):
    fav = favicon_svg(d, d["paper"] if d["key"] != "b" else "#000", d["ink"] if d["key"] != "b" else d["brand"])
    av_fg = {"a": d["ink"], "b": "#000", "c": d["brand"]}[d["key"]]
    av_bg = {"a": d["ground"], "b": "#f2e54b", "c": d["ink"]}[d["key"]]
    return f'''<div><div class="row">{symbol_svg(d, av_fg, av_bg, pad=22, size=64)}<span style="width:16px">{fav}</span><b>{letter}. {d["name"]}</b></div>{lockup_svg(d, "currentColor", h=24)}</div>'''


page = f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>threadreceipt brand directions</title><style>{CSS}</style></head><body><main>
<h1>threadreceipt: brand directions</h1>
<p class="lede">Three directions for the mark, the wordmark, the colour and the site. Each uses one of Tobia Donadon's palettes exactly as it appears on his Outrider and Mason boards. The colour values were sampled pixel by pixel from the boards, so they are as exact as the files allow, though he does not list them himself. Every logo is outlined SVG drawn from open-licence fonts and simple shapes, and nothing on this page is typed text set as a logo.</p>
<p class="lede">The earlier exploration in <code>docs/brand/</code> is not used here: none of its marks, fonts or colours carry over.</p>
<nav class="toc"><a href="#oss">What the best open-source brands do</a><a href="#source">The palettes</a><a href="#a">A. Cells</a><a href="#b">B. Stub</a><a href="#c">C. Quote</a><a href="#next">Open decisions</a></nav>

<div class="pick">
  <div class="pick-av">{symbol_svg(B, '#000', '#f2e54b', pad=22)}</div>
  <div>
    <h2 style="margin-bottom:10px">Recommendation: B, Stub, on the Mason palette</h2>
    <p>In my view it is the one a stranger could name after one look: the ticket (not yet tested on anyone). It fills a GitHub avatar edge to edge and still reads at 16 px. The stub is the part you keep as proof, which is what a receipt is for.</p>
    <p>Its owner colour, Mason's yellow, is the furthest of any colour in either palette from every competitor's (25.5 in OKLCH distance; Outrider's orange is next at 22.6). Developer tools are black, blue or lime. Mason's forest green becomes the button and also means complete, so the brand colour and the good result are the same colour. Yellow never carries a status, so it never means something is missing: partial is cobalt and not verified is grey. Cobalt is almost Thread Reader's blue (2.5 apart), so it only ever marks partial.</p>
    <p>The brand world is a real artwork about tickets: Vallotton's 1893 print of a crowd at a box office, printed in two of Mason's inks. It is public domain and owes nothing to Mora's painted look. The other two directions are close behind for different reasons: A has the strongest idea (each Outrider colour is one status), but its letter is a near relative of Outrider's own pixel mark. C is the safe developer look.</p>
  </div>
</div>

<section id="oss">
<h2>What the best open-source brands do</h2>
<p class="lede">Five projects I think are excellent, each with its real GitHub avatar and README header, fetched 10 December 2026.</p>
<div class="oss">
<figure><img src=".work/oss/astral-sh-avatar.png" alt=""><figcaption><b>Astral (uv, ruff)</b>A pixel A on acid lime. The README opens with a benchmark chart: the proof is the header.</figcaption></figure>
<figure><img src=".work/oss/oven-sh-avatar.png" alt=""><figcaption><b>Bun</b>A character, the bun, and nothing else in the README header. Warm in a cold category.</figcaption></figure>
<figure><img src=".work/oss/charmbracelet-avatar.png" alt=""><figcaption><b>Charm (Gum)</b>Gum's README header is the product as an object, a pack of gum, in Charm's violet and pink.</figcaption></figure>
<figure><img src=".work/oss/tldraw-avatar.png" alt=""><figcaption><b>tldraw</b>A semicolon in a black square: a punctuation mark as the symbol, the same in the avatar, the favicon and the header.</figcaption></figure>
<figure><img src=".work/oss/biomejs-avatar.png" alt=""><figcaption><b>Biome</b>Separate light and dark README logos, served with a picture element so each theme gets a version drawn for it.</figcaption></figure>
</div>
<ul class="lessons">
<li><b>The avatar is the whole brand at 40 px.</b> Every one is a single bold shape filling a square on one colour. GitHub's default social card uses the avatar too, so it carries the name in search results.</li>
<li><b>One owned colour, used everywhere.</b> Astral's lime on the avatar and the card, Charm's violet on the avatar and the Gum header. You recognise the project before you read it.</li>
<li><b>The README header shows something true.</b> uv shows its speed, Gum shows the product as an object. A logo alone is the weakest header.</li>
<li><b>Light and dark are drawn separately.</b> Biome and tldraw ship both through a picture element, so neither theme gets a muddy logo.</li>
<li><b>Simple enough to draw from memory.</b> A semicolon, a bun, a pixel letter. None of them needs a gradient to work.</li>
<li><b>Personality in a cold category.</b> Bun and Charm prove a developer tool can be warm. That is the room threadreceipt has against black-and-blue X tools.</li>
</ul>
</section>

<section id="source">
<h2>The palettes</h2>
<p class="lede">Outrider and Mason are Tobia Donadon's boards, the standard set for this work. Primary Studio's case studies (Owner, Paper, Craft) set the bar for presentation: concept-led marks, real products, light and grain. Their site doesn't name its designers, so I didn't treat its palettes as his. Paper and Craft do publish their hex values, if you'd rather use one of those.</p>
<div class="src">
<figure><img src=".work/refs/outrider.png" alt="Outrider board"><figcaption><b>Outrider:</b> putty #D7D1B9, blue #478DFF, orange #FEA346, green #679E41, ink #272727, paper #FFFCF3, with tints. Used by A and C.</figcaption></figure>
<figure><img src=".work/refs/mason.png" alt="Mason board"><figcaption><b>Mason:</b> cream #F6ECD3, cobalt #0E80C7, forest #196118, yellow #F2E54B, black #000000, page #FFFAEA, with tints. Used by B.</figcaption></figure>
</div>
<p class="note">Competitor colours measured against: Thread Reader App (slate #4C5C69, pink #FE3873, blue #3B7BBF, teal #1D7E8E), x-md (#080B09, #4FB27D), tweet.md and Xtracticle (#111111), X (#1D9BF0).</p>
<div class="cmp">{cmp_cell(A, 'A')}{cmp_cell(B, 'B')}{cmp_cell(C, 'C')}</div>
</section>

{direction(A, 'A')}
{direction(B, 'B')}
{direction(C, 'C')}

<section id="next">
<h2>Open decisions</h2>
<ul class="lessons">
<li><b>Whose palette.</b> I read "this designer" as Tobia Donadon, whose Outrider and Mason boards you named. If you meant Primary Studio, their Paper case study publishes its palette (#E9E7DD, #93B2E0, #F1A21D, #ECD6B7, #FFFFFF, #000000, #898989) and so does Craft; either can replace Mason or Outrider here.</li>
<li><b>Which direction.</b> Once you choose, I build it out: the symbol and the lockup refined by eye, the files, tokens.css mapped onto Arc in <code>apps/web/app/theme.css</code>, the README header, the social card and the favicon, plus the brand board and the guidelines.</li>
<li><b>Exact palette versus contrast.</b> The palette colours stay exact on every brand surface. Status text in the app uses darker steps of the same hues so it passes WCAG AA. Neither board has a red, so "unavailable" keeps Arc's own rose.</li>
<li><b>Pictures.</b> No image model was used. The board for the chosen direction would gain a lit 3D symbol and photographed products from one. Tell me which model you want, if any.</li>
<li><b>Trademark.</b> I only checked the marks for obvious collisions. A ticket shape and a quotation mark are both common icons. Run a search before anything is printed or the repo goes public.</li>
</ul>
</section>
<footer>Fonts: Faustina, Valley Sans, Iosevka Etoile and Iosevka Aile, all SIL Open Font Licence. Art: Box Office, Félix Edouard Vallotton, 1893, published 1894, Art Institute of Chicago, public domain (CC0). Logo files for each direction are in <code>a/</code>, <code>b/</code> and <code>c/</code> next to this page.</footer>
</main></body></html>"""

(ROOT / "index.html").write_text(page)
print("wrote", ROOT / "index.html", len(page) // 1024, "KB")
