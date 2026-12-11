#!/usr/bin/env python3
"""Study page: illustrations in Mason inks, the cell-t hybrid (D) and B carried further.
Run from threadreceipt-brand/:  python3 .work/build2.py"""
import re, json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
Y, CR, PG, K, G, CO, GR = "#f2e54b", "#f6ecd3", "#fffaea", "#000000", "#196118", "#0e80c7", "#464646"


def paths(f):
    s = (ROOT / f).read_text()
    vb = [float(x) for x in re.search(r'viewBox="([^"]+)"', s).group(1).split()]
    ps = re.findall(r'<path[^>]*?id="([^"]+)"[^>]*?d="([^"]+)"', s) or [(f"p{i}", d) for i, d in enumerate(re.findall(r'\bd="([^"]+)"', s))]
    return vb, ps


def g(ps, fill, dot=None, dot_ids=("add0",)):
    return "".join(f'<path d="{d}" fill="{dot if (dot and pid in dot_ids) else fill}"/>' for pid, d in ps)


DIRS = {
    "d": dict(sym="d/symbol.svg", word="d/wordmark.svg", fav="d/symbol.svg", name="Cells on Mason"),
    "b": dict(sym="b/symbol.svg", word="b/wordmark.svg", fav="b/favicon-symbol.svg", name="Stub"),
}


def sym(k, fill, size=None, bg=None, pad=0, rx=0, cells=None, fav=False):
    vb, ps = paths(DIRS[k]["fav" if fav else "sym"])
    span = 64 + 2 * pad
    sz = f' width="{size}" height="{size}"' if size else ""
    back = f'<rect x="{-pad}" y="{-pad}" width="{span}" height="{span}" rx="{rx}" fill="{bg}"/>' if bg else ""
    body = "".join(f'<path d="{d}" fill="{cells[i]}"/>' for i, (_, d) in enumerate(ps)) if cells else g(ps, fill)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-pad} {-pad} {span} {span}"{sz}>{back}{body}</svg>'


def lockup(k, fg, dot=None, h=None, cells=None):
    svb, sps = paths(DIRS[k]["sym"])
    wvb, wps = paths(DIRS[k]["word"])
    asc = 150.0 if k == "d" else 140.0; s = asc / 64; gap = 44
    if k == "d" and dot is None and fg in (K, "#000"):
        dot = G  # the i-dot cell reads as complete on light grounds
    if k == "d":  # the cell t is narrow: tighten
        gap = 34
    wx = asc + gap - wvb[0]
    if k == "d":
        wx -= 10
    width = wx + wvb[0] + wvb[2]
    top, bottom = min(-asc, wvb[1]) - 4, wvb[1] + wvb[3] + 4
    body = "".join(f'<path d="{d}" fill="{cells[i] if cells else fg}"/>' for i, (_, d) in enumerate(sps))
    hh = f' height="{h}"' if h else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 {top:.1f} {width + 4:.1f} {bottom - top:.1f}"{hh} role="img" aria-label="threadreceipt">'
            f'<g transform="translate(0,{-asc}) scale({s})">{body}</g><g transform="translate({wx},0)">{g(wps, fg, dot)}</g></svg>')


def window(k, img, size=300, bg=Y, pos="xMidYMid slice", ground=True):
    """The symbol as a window onto a print."""
    vb, ps = paths(DIRS[k]["sym"])
    clip = "".join(f'<path d="{d}"/>' for _, d in ps)
    cid = f"c{abs(hash(k + img)) % 99999}"
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 -14 92 92" width="{size}" height="{size}">{('<rect x="-14" y="-14" width="92" height="92" fill="' + bg + '"/>') if ground else ""}'
            f'<clipPath id="{cid}">{clip}</clipPath><image href="{img}" x="0" y="0" width="64" height="64" preserveAspectRatio="{pos}" clip-path="url(#{cid})"/></svg>')


PRINTS = [  # file, title, credit, ink pair
    ("shower-green-yellow", "The Shower", "Félix Vallotton, 1894, zincograph", "Forest on yellow"),
    ("fragments-black-yellow", "Cancellation sheet, fragments of ten woodblocks", "Félix Vallotton, 1898, woodcut", "Black on yellow"),
    ("money-green-yellow", "Money, from Intimacies", "Félix Vallotton, 1898, woodcut", "Forest on yellow"),
    ("errand-cobalt-yellow", "The Little Errand Girl", "Henri de Toulouse-Lautrec, 1893, lithograph", "Cobalt on yellow"),
    ("thread-green-yellow", "Tying Thread", "Kitagawa Utamaro, c. 1797/98, woodblock print", "Forest and green on yellow"),
    ("boxoffice-green-yellow", "Box Office", "Félix Vallotton, 1893, zincograph", "Forest on yellow"),
    ("shower-cobalt-cream", "The Shower", "Félix Vallotton, 1894, zincograph", "Cobalt on cream"),
    ("fragments-green-cream", "Cancellation sheet", "Félix Vallotton, 1898, woodcut", "Forest on cream"),
    ("money-black-cream", "Money", "Félix Vallotton, 1898, woodcut", "Black on cream"),
]
P = lambda n: f"imagery/prints/{n}.png"

CELLS = [G, G, G, G, G, CO, GR]  # complete, complete... partial, not verified, for the coloured cell t


def legend(k):
    sw = lambda c: f'<i style="background:{c}"></i>'
    return f'<p class="legend">{sw(G)}complete {sw(CO)}partial {sw(GR)}not verified</p>'


def social(k, img, line, pos="center", ink=K, sheet=PG):
    return f'''<div class="card lit"><img class="card-art" src="{P(img)}" style="object-position:{pos}" alt="">
  <div class="card-sheet rest" style="background:{sheet};color:{ink}"><div>{lockup(k, ink, h=28)}</div><p class="card-line">{line}</p>{legend(k)}</div></div>'''


def readme_banner(k, img, theme):
    dark = theme == "dark"
    bg, fg, sub, line = ("#0d1117", "#e6edf3", "#9198a1", "#3d444d") if dark else ("#ffffff", "#1f2328", "#59636e", "#d1d9e0")
    banner = f'''<div class="banner" style="background:{K if dark else Y}"><img src="{P(img)}" alt=""><div class="banner-lock" style="background:{K if dark else Y}">{lockup(k, PG if dark else K, h=40)}</div></div>'''
    return f'''<div class="gh" style="background:{bg};color:{fg};--line:{line};--sub:{sub}"><div class="gh-bar">README.md</div><div class="gh-body">{banner}
<p>Turns an X post or thread into Markdown or JSON for an agent, and says whether the result is the whole source.</p>
<p class="gh-sub">Every result is labelled <b>complete</b>, <b>partial</b>, <b>not verified</b> or <b>unavailable</b>.</p></div></div>'''


def site(k, theme, img):
    L = dict(background=PG, surface=PG, muted="#f3eddf", fg=K, sec=GR, mut="#64625c", border=CR, bstrong="#bcb5a3", acc=G, accfg=PG,
             success=G, warning="#0071b3", info=GR, danger="oklch(53% .18 10)")
    Dk = dict(background=K, surface="#141414", muted="#1f1f1c", fg=PG, sec=CR, mut="#a8a397", border="#2a2a26", bstrong=GR, acc=Y, accfg=K,
              success="#4eab50", warning="#67c6ff", info="#bcb5a3", danger="oklch(71% .155 8)")
    t = L if theme == "light" else Dk
    style = (f"--background:{t['background']};--surface:{t['surface']};--surface-muted:{t['muted']};--foreground:{t['fg']};--text-secondary:{t['sec']};"
             f"--text-muted:{t['mut']};--border:{t['border']};--border-strong:{t['bstrong']};--accent:{t['acc']};--accent-foreground:{t['accfg']};"
             f"--success:{t['success']};--warning:{t['warning']};--info:{t['info']};--danger:{t['danger']}")
    return f'''<div class="site" style="{style}">
<div class="site-nav">{lockup(k, t['fg'], h=20)}<span class="site-links"><span>Command line</span><span>Agent skill</span><span>GitHub</span></span></div>
<div class="site-hero"><div class="site-copy"><h4>Turn an X post into Markdown your agent can trust</h4>
<p>Every result says whether it is the whole source: complete, partial, not verified or unavailable.</p>
<div class="site-form"><span class="site-input">https://x.com/user/status/123</span><span class="site-btn">Convert</span></div>
<div class="site-badges"><span class="bdg" style="--tone:var(--success)"><i></i>Complete</span><span class="bdg" style="--tone:var(--warning)"><i></i>Partial</span><span class="bdg" style="--tone:var(--info)"><i></i>Not verified</span><span class="bdg" style="--tone:var(--danger)"><i></i>Unavailable</span></div></div>
<div class="site-art" style="background:{Y if theme=='light' else K}"><img src="{P(img)}" alt=""></div></div></div>'''


def poster(k, img, line, sub, bg=PG, ink=K, pos="center"):
    return f'''<div class="poster float" style="background:{bg};color:{ink}"><div class="poster-art"><img src="{P(img)}" style="object-position:{pos}" alt=""></div>
<div class="poster-foot"><p class="poster-line">{line}</p><p class="poster-sub">{sub}</p><div class="poster-lock">{lockup(k, ink, h=22)}</div></div></div>'''


def wall(content, bg="#d8d1bd"):
    return f'<div class="wall lit grain" style="background:{bg}">{content}</div>'


def favtab(k, fg, bg):
    f = sym(k, fg, bg=bg, pad=3 if k == "b" else 6, rx=12, fav=(k == "b"))
    return f'<span class="fav">{f}</span>'


def direction(k, letter, title, idea, notes, imgs):
    s1, s2, s3 = imgs["social"]
    p1, p2, p3 = imgs["posters"]
    cells = CELLS if k == "d" else None
    avatars = "".join([
        f'<figure>{sym(k, K, size=120, bg=Y, pad=20)}<figcaption>Black on yellow</figcaption></figure>',
        f'<figure>{sym(k, Y, size=120, bg=K, pad=20)}<figcaption>Yellow on black</figcaption></figure>',
        f'<figure>{sym(k, K, size=120, bg=PG, pad=20, cells=[G,G,G,G,G,CO,GR] if k=="d" else None)}<figcaption>{"Cells in status colours" if k=="d" else "Black on page"}</figcaption></figure>',
        f'<figure>{window(k, P(imgs["window"]), size=120)}<figcaption>Window onto a print</figcaption></figure>',
    ])
    tabs = f'''<div class="tabs"><div class="tabbar light"><div class="tab">{favtab(k, K, Y)}threadreceipt</div><div class="tab dim">Pull requests</div></div>
<div class="tabbar dark"><div class="tab">{favtab(k, K, Y)}threadreceipt</div><div class="tab dim">Issues</div></div></div>'''
    sizes = "".join(f'<div class="sz">{sym(k, K, size=s, fav=(k=="b" and s<=24))}<span>{s}</span></div>' for s in (64, 32, 24, 16))
    return f'''
<section class="dir" id="{k}">
<header class="dir-head"><span class="letter">{letter}</span><div><h2>{title}</h2><p>{idea}</p></div></header>

<div class="hero lit grain" style="background:{Y}"><div class="hero-lock">{lockup(k, K, cells=None)}</div></div>
<div class="row2" style="margin-top:16px">
  <div class="hero2 grain" style="background:{K}"><div class="hero-lock">{lockup(k, PG, dot=(Y if k=="d" else None))}</div></div>
  <div class="window-tile lit grain" style="background:{PG}">{window(k, P(imgs["window_big"]), size=380, ground=False)}</div>
</div>

<div class="row2" style="margin-top:16px">
  <div class="tile"><h3>GitHub avatar</h3><div class="avs">{avatars}</div></div>
  <div class="tile"><h3>Favicon and sizes</h3>{tabs}<div class="sizes">{sizes}</div></div>
</div>
<p class="note">{notes}</p>

<h3 class="sub">README header with a print banner, light and dark</h3>
<div class="row2">{readme_banner(k, imgs["banner"], "light")}{readme_banner(k, imgs["banner"], "dark")}</div>

<h3 class="sub">Social cards (1280 by 640, shown at half size), one print each</h3>
<div class="cards">{social(k, s1[0], s1[1], s1[2])}{social(k, s2[0], s2[1], s2[2])}{social(k, s3[0], s3[1], s3[2])}</div>

<h3 class="sub">The site on Arc, light and dark</h3>
<div class="row2">{site(k, "light", imgs["site"][0])}{site(k, "dark", imgs["site"][1])}</div>

<h3 class="sub">Launch posters</h3>
{wall('<div class="posters">' + poster(k, *p1) + poster(k, *p2) + poster(k, *p3) + '</div>')}
</section>'''


D_IMGS = dict(
    window="money-green-yellow", window_big="fragments-black-yellow", banner="shower-green-yellow",
    social=[("shower-green-yellow", "A receipt for every thread you give your agent.", "50% 60%"),
            ("fragments-black-yellow", "Partial results say which parts are missing.", "50% 40%"),
            ("errand-cobalt-yellow", "Bring your own X API key. No cookies, no scraping.", "50% 35%")],
    site=("shower-green-yellow", "fragments-black-yellow"),
    posters=[("fragments-black-yellow", "Partial says what's missing.", "Every result is labelled complete, partial, not verified or unavailable.", PG, K, "50% 50%"),
             ("thread-green-yellow", "Quoted as written. Nothing filled in.", "Missing text stays missing. The tool never writes it for you.", Y, K, "50% 25%"),
             ("errand-cobalt-yellow", "From X to your agent, with a receipt.", "Command line, agent skill and MCP. Open source.", CR, K, "50% 30%")],
)
B_IMGS = dict(
    window="money-green-yellow", window_big="shower-green-yellow", banner="boxoffice-green-yellow",
    social=[("boxoffice-green-yellow", "A receipt for every thread you give your agent.", "60% 50%"),
            ("money-green-yellow", "Keep the stub: what came back and what didn't.", "30% 50%"),
            ("shower-cobalt-cream", "Partial results say which parts are missing.", "50% 60%")],
    site=("boxoffice-green-yellow", "shower-green-yellow"),
    posters=[("shower-green-yellow", "A receipt for every thread.", "Every result is labelled complete, partial, not verified or unavailable.", PG, K, "40% 60%"),
             ("money-black-cream", "Keep the stub.", "What came back, what didn't, and why.", Y, K, "18% 50%"),
             ("errand-cobalt-yellow", "Quoted as written. Nothing filled in.", "Missing text stays missing. The tool never writes it for you.", CR, K, "50% 30%")],
)

GRAIN = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>\")"

CSS = """
@font-face{font-family:'Valley Sans';src:url(fonts/valley-sans-400.woff2) format('woff2');font-weight:400}
@font-face{font-family:'Valley Sans';src:url(fonts/valley-sans-700.woff2) format('woff2');font-weight:700}
:root{--bg:#f4f3ef;--fg:#1d1d1b;--sub:#5d5c57;--line:#dddbd3;--card:#fff;color-scheme:light}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#161615;--fg:#f1efe8;--sub:#a3a199;--line:#2e2d2a;--card:#1f1f1d;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#161615;--fg:#f1efe8;--sub:#a3a199;--line:#2e2d2a;--card:#1f1f1d;color-scheme:dark}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif}
main{max-width:1240px;margin:0 auto;padding:56px 24px 96px}
h1{font-size:34px;line-height:1.15;font-weight:600;letter-spacing:-.02em;margin:0 0 14px}h2{font-size:26px;font-weight:600;margin:0}
h3{font-size:14px;font-weight:600;margin:0 0 12px}
.lede{font-size:17px;max-width:780px;color:var(--sub);margin:0 0 10px}.lede b{color:var(--fg)}
nav.toc{display:flex;gap:18px;flex-wrap:wrap;margin:18px 0 0;font-size:14px}nav.toc a{color:var(--fg)}
section{margin-top:72px}.dir{border-top:1px solid var(--line);padding-top:48px}
.dir-head{display:flex;gap:18px;align-items:flex-start;margin-bottom:22px}.dir-head p{margin:4px 0 0;color:var(--sub);font-size:16px;max-width:780px}
.letter{width:40px;height:40px;border-radius:10px;background:var(--fg);color:var(--bg);display:grid;place-items:center;font-weight:700;flex:none}
.lit{background-image:radial-gradient(120% 90% at 15% 0%,rgba(255,255,255,.4),rgba(255,255,255,0) 60%),radial-gradient(90% 70% at 100% 100%,rgba(0,0,0,.10),rgba(0,0,0,0) 70%)!important}
.grain{position:relative}.grain::after{content:"";position:absolute;inset:0;background-image:GRAIN;opacity:.16;mix-blend-mode:multiply;pointer-events:none;z-index:3}
.hero{border-radius:16px;height:320px;display:grid;place-items:center;overflow:hidden}
.hero2{border-radius:16px;height:380px;display:grid;place-items:center;overflow:hidden}
.hero-lock svg{width:min(62vw,720px);height:auto;display:block;position:relative;z-index:1}.hero2 .hero-lock svg{width:min(40vw,460px)}
.window-tile{border-radius:16px;height:380px;display:grid;place-items:center;overflow:hidden}
.window-tile svg{filter:drop-shadow(0 2px 3px rgba(0,0,0,.12)) drop-shadow(0 18px 30px rgba(0,0,0,.16));position:relative;z-index:1}
.row2{display:grid;grid-template-columns:1fr 1fr;gap:16px}.row2>*,.cards>*,.posters>*{min-width:0}
.tile{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:20px}
.avs{display:flex;gap:16px;flex-wrap:wrap}.avs figure{margin:0;display:flex;flex-direction:column;gap:8px;align-items:center}
.avs svg{border-radius:50%;box-shadow:0 0 0 1px var(--line)}.avs figcaption{font-size:12px;color:var(--sub)}
.tabs{display:grid;gap:8px}.tabbar{display:flex;gap:2px;padding:6px 6px 0;border-radius:10px 10px 0 0}
.tabbar.light{background:#dfe1e5}.tabbar.dark{background:#202124}
.tab{display:flex;align-items:center;gap:8px;font:12px system-ui;padding:8px 12px;border-radius:8px 8px 0 0;min-width:150px}
.light .tab{background:#fff;color:#202124}.dark .tab{background:#35363a;color:#e8eaed}.tab.dim{background:transparent!important;opacity:.7}
.fav svg{width:16px;height:16px;display:block}
.sizes{display:flex;gap:18px;align-items:flex-end;margin-top:18px;color:var(--fg)}.sz{display:flex;flex-direction:column;align-items:center;gap:4px}.sz span{font-size:11px;color:var(--sub)}
.sz svg path{fill:currentColor}
.note{font-size:14px;color:var(--sub);margin:12px 0 0;max-width:900px}
.sub{margin:40px 0 12px}
.gh{border-radius:12px;border:1px solid var(--line);overflow:hidden}
.gh-bar{padding:10px 16px;border-bottom:1px solid var(--line);font-weight:600;font-size:13px}
.gh-body{padding:20px 24px}.gh p{margin:12px 0 0;font-size:14px}.gh-sub{color:var(--sub)}
.banner{position:relative;height:150px;border-radius:8px;overflow:hidden;display:flex}
.banner img{position:absolute;right:0;top:0;height:100%;width:58%;object-fit:cover}
.banner-lock{position:relative;z-index:1;display:flex;align-items:center;padding:0 26px;width:46%}
.banner-lock svg{width:100%;height:auto;display:block}
.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.card{aspect-ratio:2/1;border-radius:12px;position:relative;overflow:hidden;background:#f2e54b;display:flex;align-items:center;box-shadow:0 1px 2px rgba(0,0,0,.08),0 12px 32px rgba(0,0,0,.1)}
.card-art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.card-sheet{position:relative;z-index:1;margin-left:5%;width:58%;padding:14px 16px 12px;display:grid;gap:8px;box-shadow:0 1px 2px rgba(0,0,0,.12),0 10px 26px rgba(0,0,0,.22)}
.card-sheet svg{height:15px;width:auto;display:block}
.card-line{font-family:'Valley Sans';font-weight:700;font-size:clamp(13px,1.5vw,19px);line-height:1.08;margin:0;letter-spacing:-.01em}
.legend{font:10px/1.4 system-ui;margin:0;display:flex;gap:4px 6px;flex-wrap:wrap;align-items:center}.legend i{width:9px;height:9px;display:inline-block}
.site{background:var(--background);color:var(--foreground);border-radius:14px;border:1px solid var(--border);overflow:hidden;font-family:'Valley Sans',system-ui}
.site-nav{display:flex;align-items:center;justify-content:space-between;padding:14px 20px;border-bottom:1px solid var(--border)}.site-nav svg{height:18px;width:auto;display:block}
.site-links{display:flex;gap:14px;font-size:12px;color:var(--text-secondary)}
.site-hero{display:grid;grid-template-columns:1.25fr 1fr;min-height:300px}
.site-copy{padding:28px 22px}.site-copy h4{font-size:26px;line-height:1.08;font-weight:700;letter-spacing:-.015em;margin:0 0 10px}
.site-copy p{font-size:13px;color:var(--text-secondary);margin:0 0 16px}
.site-art{position:relative;overflow:hidden}.site-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.site-form{display:flex;gap:8px}.site-input{flex:1;border:1px solid var(--border-strong);background:var(--surface);color:var(--text-muted);border-radius:12px;padding:9px 11px;font-size:12px;white-space:nowrap;overflow:hidden}
.site-btn{background:var(--accent);color:var(--accent-foreground);border-radius:12px;padding:9px 14px;font-size:12px;font-weight:700}
.site-badges{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px}
.bdg{font-size:11.5px;border-radius:6px;padding:3px 8px;display:inline-flex;gap:6px;align-items:center;background:color-mix(in oklab,var(--tone) 12%,var(--surface));color:color-mix(in oklab,var(--tone) 84%,var(--foreground))}
.bdg i{width:7px;height:7px;border-radius:2px;background:var(--tone)}
.wall{border-radius:16px;padding:48px 40px;overflow:hidden}
.posters{display:grid;grid-template-columns:repeat(3,1fr);gap:36px;position:relative;z-index:1}
.poster{aspect-ratio:2/3;display:flex;flex-direction:column;overflow:hidden}
.float{box-shadow:0 2px 3px rgba(0,0,0,.14),0 22px 40px rgba(0,0,0,.22),0 50px 70px -30px rgba(0,0,0,.3)}
.rest{box-shadow:0 1px 2px rgba(0,0,0,.12),0 8px 18px rgba(0,0,0,.14)}
.poster-art{flex:1;position:relative;overflow:hidden;margin:6% 6% 0}.poster-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.poster-foot{padding:6% 6% 7%;display:grid;gap:6px}
.poster-line{font-family:'Valley Sans';font-weight:700;font-size:clamp(16px,2vw,26px);line-height:1.02;letter-spacing:-.015em;margin:0}
.poster-sub{font-family:'Valley Sans';font-size:12px;margin:0;opacity:.85}.poster-lock svg{height:14px;width:auto;display:block;margin-top:6px}
.lib{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.lib figure{margin:0;background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden}
.lib img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block}
.lib figcaption{padding:10px 14px 12px;font-size:13px;color:var(--sub)}.lib figcaption b{color:var(--fg);display:block}
.rules{padding-left:18px;max-width:900px}.rules li{margin:0 0 8px}
.cmp{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:16px}
.cmp>div{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:22px}
.cmp .row{display:flex;gap:14px;align-items:center;margin-bottom:14px}
.cmp svg.lk{height:30px;width:auto}
.pick{margin-top:28px;padding:24px 28px;background:var(--card);border:1px solid var(--line);border-radius:14px}.pick p{margin:0 0 10px;max-width:900px}
footer{margin-top:72px;font-size:13px;color:var(--sub);border-top:1px solid var(--line);padding-top:20px}
@media (max-width:900px){main{padding:36px 16px 72px}.row2,.cards,.posters,.lib,.cmp{grid-template-columns:1fr}.site-hero{grid-template-columns:1fr}.site-art{height:200px}.hero{height:200px}.hero-lock svg{width:86vw}.hero2,.window-tile{height:280px}.window-tile svg{width:240px;height:240px}.card-line{font-size:16px}.wall{padding:24px}}
""".replace("GRAIN", GRAIN)

credits = [json.loads(l) for l in (ROOT / "imagery/src/credits.jsonl").read_text().splitlines() if l.strip()]
lib = "".join(f'<figure><img src="{P(f)}" alt="{t}"><figcaption><b>{t}</b>{c}. {ink}.</figcaption></figure>' for f, t, c, ink in PRINTS)

page = f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>threadreceipt brand study</title><style>{CSS}</style></head><body><main>
<h1>threadreceipt: illustration and mark study</h1>
<p class="lede">This page follows on from the <a href="index.html">three directions</a>. The illustrations become a system: public-domain prints from the 1890s, each printed in two of Mason's inks. Two marks are tested on the same system: <b>D</b>, the cell t from direction A carried into everything else from B, and <b>B</b>, the stub, carried further.</p>
<nav class="toc"><a href="#lib">The prints</a><a href="#d">D. Cells on Mason</a><a href="#b">B. Stub, further</a><a href="#pick">Comparison and pick</a></nav>

<section id="lib">
<h2>The prints</h2>
<p class="lede">Each one is a real print from the Art Institute of Chicago's public-domain collection (CC0), thresholded to two inks. Nothing is redrawn or generated.</p>
<div class="lib">{lib}</div>
<h3 class="sub">Rules for the illustrations</h3>
<ul class="rules">
<li><b>Prints only, from about 1830 to 1900.</b> Woodcuts, zincographs, lithographs and woodblock prints, where flat black shapes already do the work. No oil paintings, which keeps it apart from Mora's painted look.</li>
<li><b>Two inks per print, from Mason only.</b> Forest, black or cobalt for the dark ink; yellow, cream or page for the light one. A third ink only when the print has a real middle tone (Utamaro).</li>
<li><b>One print per surface, shown whole or cropped by the edge.</b> Two surfaces seen side by side never share a print.</li>
<li><b>People waiting, reading, carrying messages.</b> Crowds at a window, an errand girl, a woman tying thread. The subject is getting something and checking it, never violence or mourning (Vallotton's funeral prints are left out).</li>
<li><b>The logo never sits on the print.</b> It sits on a sheet of page colour or on a plain ink field next to it.</li>
<li><b>Credit every print</b> in the site footer and the README, with its title, artist, year and source.</li>
</ul>
</section>

{direction("d", "D", "Cells on Mason", "The cell t from direction A, with B's palette, type, prints and voice. Seven cells, one per post; in the colour version they carry the statuses: forest for complete, cobalt for partial, grey for not verified.",
           "The wordmark is Valley Sans 700 with the dot of the i drawn as the same square cell. The t's stem matches the letters' stem width, so mark and name read as one weight. At 16 px the gutters close and the t holds.", D_IMGS)}

{direction("b", "B", "Stub, carried further", "The ticket stub with the full print system: avatars, a window onto a print, banners, cards, the site and posters.",
           "The favicon is redrawn heavier than the symbol (no side margin, a wider cut) so the bites and the cut survive at 16 px. The stub's outline also works as a window onto a print.", B_IMGS)}

<section id="pick">
<h2>Comparison and pick</h2>
<div class="cmp">
<div><div class="row">{sym("d", K, size=72, bg=Y, pad=20)}{sym("d", K, size=72, bg=PG, pad=20, cells=CELLS)}</div><svg class="lk" viewBox="0 0 10 1" style="display:none"></svg>{lockup("d", "currentColor", h=30)}
<p class="note"><b>D, Cells on Mason.</b> The mark carries the product: posts as cells, coloured by status. It is a letter, so it says the name too. Risk: pixel letters are common in developer tools now (Astral's A), and A's cell t is close in spirit to Outrider's own mark.</p></div>
<div><div class="row">{sym("b", K, size=72, bg=Y, pad=20)}{sym("b", Y, size=72, bg=K, pad=20)}</div>{lockup("b", "currentColor", h=30)}
<p class="note"><b>B, Stub.</b> The mark carries the idea of a receipt: the part you keep. It is the easier one to name after one look. Risk: a ticket is a common icon, and it says less about threads.</p></div>
</div>
<div class="pick">
<h3 style="font-size:18px">My pick now: D, Cells on Mason</h3>
<p>With the prints carrying the warmth, the mark can be the exact one. The cell t says threadreceipt (a t), says what the tool does (one cell per post) and turns into the status legend without a second device: the same seven squares in forest, cobalt and grey appear on the avatar, the badges and the cards. The stub only has one trick, and the prints already tell the "ticket" story (Box Office, the queue).</p>
<p>B is still the safer choice if the cell t's likeness to Outrider's pixel mark worries you, since you love that board and others who know it may notice.</p>
</div>
</section>
<footer>Prints: {"; ".join(c["credit"].replace(". The Art Institute of Chicago, public domain (CC0).", "") for c in credits if c["id"] in ("52822","62168","62162","7604")) }; Tying Thread, Kitagawa Utamaro, c. 1797/98; Box Office, Félix Vallotton, 1893. All from the Art Institute of Chicago, public domain (CC0). Font: Valley Sans, SIL Open Font Licence.</footer>
</main></body></html>"""
(ROOT / "study.html").write_text(page)
print("wrote", ROOT / "study.html", len(page) // 1024, "KB")
