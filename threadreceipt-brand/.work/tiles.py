#!/usr/bin/env python3
"""Writes the brand's tiles (1600x900 HTML) from the real logo files, tokens and prints."""
import json, html
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
src = (ROOT / ".work/build2.py").read_text().split("PRINTS = [")[0]
ns = {"__file__": str(ROOT / ".work/build2.py")}
exec(src, ns)
lockup, sym, paths, g, window = ns["lockup"], ns["sym"], ns["paths"], ns["g"], ns["window"]
Y, CR, PG, K, G, CO, GR = "#f2e54b", "#f6ecd3", "#fffaea", "#000000", "#196118", "#0e80c7", "#464646"
P = lambda n: f"../imagery/prints/{n}.png"
T = ROOT / "tiles"
T.mkdir(exist_ok=True)


def tile(name, body, cls="tile lit grain", bg="var(--page)", w=1600, h=900, extra=""):
    (T / f"{name}.html").write_text(f"""<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="../tokens.css"><link rel="stylesheet" href="../kit.css">
<style>body{{margin:0;width:{w}px;height:{h}px;overflow:hidden;font-family:var(--font-text)}}.root{{position:relative;width:{w}px;height:{h}px;overflow:hidden;background:{bg}}}
.dsp{{font-family:var(--font-display);font-weight:700;letter-spacing:-.015em;line-height:1.02;margin:0}}.root{{--grain-amount:.75}}
.dgrain{{position:absolute;inset:0;background:var(--grain);mix-blend-mode:screen;opacity:.16;pointer-events:none;z-index:49}}{extra}</style></head>
<body><div class="root {cls}">{body}{'<div class="dgrain"></div>' if 'lit-dark' in cls else ''}</div></body></html>""")


# ---- key visual: the Shower print, a page sheet with the line and the lockup
tile("key", f"""<img src="{P('shower-green-yellow')}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 70%">
<div class="rest" style="position:absolute;left:84px;top:84px;width:600px;background:var(--page);padding:48px 52px 44px;z-index:2">
<p class="dsp" style="font-size:84px">A receipt for every thread.</p>
<div style="margin-top:34px">{lockup('d', K, h=40)}</div></div>""", cls="tile grain")

# ---- fragments: the cell t as a window onto the Cancellation sheet
win = window("d", P("fragments-black-yellow"), size=860, ground=False)
tile("fragments", f"""<div style="position:absolute;inset:0;display:grid;place-items:center"><div style="filter:drop-shadow(0 2px 3px rgba(0,0,0,.18)) drop-shadow(0 26px 40px rgba(0,0,0,.22))">{win}</div></div>
<p style="position:absolute;left:72px;bottom:60px;margin:0;font-size:20px;opacity:.75">Seven cells, each a piece of Vallotton's Cancellation sheet (1898), a proof of ten woodblock fragments.</p>""", bg="var(--gradient-proof-sheet)")

# ---- status cells: one row per test case, one cell per post, coloured by the expected status
cases = json.loads((ROOT.parent / "fixtures/manifest.json").read_text())["cases"]
col = {"complete": G, "partial": CO, "unknown": GR, "user_supplied": GR}
rows = []
for c in cases:
    e = c["expect"]
    items = e.get("items", [])
    if e["status"] == "unavailable" or not items:
        cells = '<i class="miss"></i>'
    else:
        cells = "".join(f'<i style="background:{col.get(e["status"], GR)}"></i>' for _ in items)
        if e["status"] == "partial":
            cells += '<i class="miss"></i>'
    rows.append(f'<div class="r"><span>{c["id"]}</span>{cells}</div>')
cols = 4
per = (len(rows) + cols - 1) // cols
blocks = "".join(f'<div>{"".join(rows[k*per:(k+1)*per])}</div>' for k in range(cols))
tile("cells", f"""<div style="position:absolute;left:84px;top:60px;right:84px">
<p class="dsp" style="font-size:54px">65 test cases, one row each. One cell per post.</p>
<div style="display:flex;gap:28px;margin-top:16px;font-size:20px;align-items:center"><span><i class="lg" style="background:{G}"></i>complete</span><span><i class="lg" style="background:{CO}"></i>partial</span><span><i class="lg" style="background:{GR}"></i>not verified or pasted</span><span><i class="lg miss"></i>missing or unavailable</span></div>
<div class="grid">{blocks}</div></div>""", bg="var(--cream)", extra=f""".grid{{display:grid;grid-template-columns:repeat({cols},1fr);gap:0 48px;margin-top:26px}}
.r{{display:flex;gap:3px;margin-bottom:3px;align-items:center}}.r span{{font:13px/1 ui-monospace,Menlo,monospace;width:40px;opacity:.6}}
.r i,.lg{{width:30px;height:30px;display:inline-block}}.lg{{width:20px;height:20px;margin-right:10px;vertical-align:-3px}}.miss{{outline:2.5px dashed #000;outline-offset:-2.5px}}""")

# ---- symbol3d: the cell t printed in black ink on a cream card (relief-print texture), resting on the yellow wall
vb, ps = paths("d/symbol.svg")
inked = "".join(f'<path d="{d}"/>' for _, d in ps)
card = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -10 84 84" width="760" height="760">
<defs><filter id="ink" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7" result="n"/>
<feDisplacementMap in="SourceGraphic" in2="n" scale="0.45" result="d"/>
<feTurbulence type="fractalNoise" baseFrequency="2.8" numOctaves="1" seed="3" result="s"/><feColorMatrix in="s" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.6 1.5" result="sp"/>
<feComposite in="d" in2="sp" operator="in"/></filter></defs>
<g fill="#0a0a09" filter="url(#ink)">{inked}</g></svg>"""
tile("symbol3d", f"""<div style="position:absolute;inset:0;display:grid;place-items:center"><div style="line-height:0;filter:drop-shadow(0 1px 1px rgba(0,0,0,.25)) drop-shadow(0 8px 10px rgba(70,60,0,.22)) drop-shadow(0 24px 30px rgba(70,60,0,.18))">{card}</div></div>""", bg="var(--yellow)")

# ---- site: the converter page, light, in a browser window
site = f"""<div class="float" style="position:absolute;left:150px;top:86px;width:1300px;height:900px;background:{PG};border-radius:14px 14px 0 0;overflow:hidden">
<div style="height:46px;background:#ecebe6;display:flex;align-items:center;gap:8px;padding:0 18px"><i class="dot"></i><i class="dot"></i><i class="dot"></i>
<div style="margin-left:24px;background:#fff;border-radius:8px;padding:6px 14px;font-size:15px;color:#555;display:flex;gap:8px;align-items:center"><img src="../logo/favicon.svg" width="16">threadreceipt.vercel.app</div></div>
<div style="display:flex;justify-content:space-between;align-items:center;padding:22px 44px;border-bottom:1px solid {CR}">{lockup('d', K, h=26)}<span style="display:flex;gap:28px;font-size:17px;color:{GR}"><span>Command line</span><span>Agent skill</span><span>GitHub</span></span></div>
<div style="display:grid;grid-template-columns:1.2fr 1fr;height:720px">
<div style="padding:60px 44px"><p class="dsp" style="font-size:58px">Turn an X post into Markdown your agent can trust</p>
<p style="font-size:20px;color:{GR};margin:22px 0 30px;max-width:600px">Every result says whether it is the whole source: complete, partial, not verified or unavailable.</p>
<div style="display:flex;gap:12px"><span style="flex:1;border:1.5px solid #bcb5a3;border-radius:14px;padding:16px 18px;font-size:18px;color:#64625c">https://x.com/user/status/123</span><span style="background:{G};color:{PG};border-radius:14px;padding:16px 26px;font-size:18px;font-weight:700">Convert</span></div>
<div style="display:flex;gap:10px;margin-top:22px">{''.join(f'<span class="bdg" style="--t:{c}"><i></i>{l}</span>' for c,l in [(G,'Complete'),('#0071b3','Partial'),(GR,'Not verified'),('#000000','Unavailable')])}</div></div>
<div style="position:relative;overflow:hidden"><img src="{P('boxoffice-green-yellow')}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:62% 50%"></div></div></div>"""
tile("site", site, bg="var(--gradient-lamp)", extra=""".dot{width:12px;height:12px;border-radius:50%;background:#cfcbc0;display:inline-block}
.bdg{font-size:15px;font-weight:700;border-radius:8px;padding:6px 12px;display:inline-flex;gap:8px;align-items:center;background:color-mix(in oklab,var(--t) 12%,#fffaea);color:color-mix(in oklab,var(--t) 84%,#000)}.bdg i{width:9px;height:9px;border-radius:2px;background:var(--t)}""")

# ---- posters: three on a wall (1600x680)
def poster(img, line, sub, bg, pos):
    return f"""<div class="float" style="width:380px;height:570px;background:{bg};display:flex;flex-direction:column;overflow:hidden">
<div style="height:330px;flex:none;margin:22px 22px 0;position:relative;overflow:hidden"><img src="{P(img)}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:{pos}"></div>
<div style="padding:20px 22px 24px;flex:1;display:flex;flex-direction:column"><p class="dsp" style="font-size:30px;height:62px">{line}</p><p style="font-size:14px;margin:12px 0 0">{sub}</p><div style="margin-top:auto">{lockup('d', K, h=24)}</div></div></div>"""
tile("posters", f"""<div style="position:absolute;inset:0;display:flex;justify-content:center;align-items:center;gap:56px">
{poster('fanciers-black-yellow', "Partial says what's missing.", 'Every result is labelled complete, partial, not verified or unavailable.', PG, '50% 50%')}
{poster('thread-green-yellow', 'Quoted as written. Nothing filled in.', 'Missing text stays missing. The tool never writes it for you.', Y, '50% 22%')}
{poster('errand-green-yellow', 'From X to your agent, receipt included.', 'Command line, agent skill and MCP. Open source.', CR, '50% 30%')}</div>""", bg="var(--gradient-proof-sheet)", h=680)

# ---- README on GitHub, light, on the dark plate
tile("readme", f"""<div class="float" style="position:absolute;left:170px;top:50%;transform:translateY(-50%);width:1260px;background:#fff;border-radius:14px;overflow:hidden;font-family:-apple-system,system-ui,sans-serif;color:#1f2328">
<div style="padding:18px 28px;border-bottom:1px solid #d1d9e0;font-weight:600;font-size:17px;display:flex;gap:10px;align-items:center"><img src="../logo/favicon.svg" width="22"> Mora-AI-Content-Studio / threadreceipt · README.md</div>
<div style="padding:34px 40px"><div style="height:250px;position:relative;display:flex;overflow:hidden;border-radius:8px;background:{Y}">
<div style="position:relative;z-index:1;width:44%;display:flex;align-items:center;padding:0 36px"><div style="width:100%">{lockup('d', K).replace('<svg ','<svg style="width:100%;height:auto;display:block" ',1)}</div></div>
<img src="{P('kanbara-green-yellow')}" style="position:absolute;right:0;top:0;width:50%;height:100%;object-fit:cover;object-position:60% 55%"></div>
<p style="font-size:22px;line-height:1.5;margin:30px 0 12px">Turns an X post or thread into Markdown or JSON for an agent, and says whether the result is the whole source.</p>
<p style="font-size:19px;color:#59636e;margin:0">Every result is labelled <b style="color:#1f2328">complete</b>, <b style="color:#1f2328">partial</b>, <b style="color:#1f2328">not verified</b> or <b style="color:#1f2328">unavailable</b>.</p>
<div style="font-size:24px;font-weight:600;margin:30px 0 12px;padding-bottom:8px;border-bottom:1px solid #d1d9e0">Command line</div>
<pre style="background:#f6f8fa;border-radius:8px;padding:18px 22px;font:17px/1.6 ui-monospace,Menlo,monospace;margin:0">export X_BEARER_TOKEN=...            # official X API token
node packages/core/dist/cli.js https://x.com/user/status/123 --thread</pre>
<p style="font-size:17px;color:#59636e;margin:14px 0 0">Exit codes: 0 complete, 3 partial, not verified or pasted, 4 unavailable.</p></div></div>""",
     cls="tile lit-dark grain", bg="var(--gradient-press-room)")

# ---- terminal: real CLI output on fixture T05
out = """<span class="p">$</span> threadreceipt https://x.com/ada_example/status/2060000000000000010 --thread
---
status: <b class="pt">partial</b>
reasons: [thread_truncated_by_limit]
items: 4
---

Status: partial.
- thread_truncated_by_limit: The thread is longer than the search limit
  (four pages), so some of its posts were not retrieved.

## Ada Example (@ada_example) · 2026-11-20T10:00:00.000Z
&gt; Thread start: four short notes on fixtures. 1/4
<span class="p">$</span> echo $?
3"""
tile("terminal", f"""<div class="float" style="position:absolute;left:150px;top:80px;width:1300px;height:770px;background:#0d0d0c;border-radius:14px;overflow:hidden;border:1px solid #2a2a26">
<div style="height:44px;display:flex;align-items:center;gap:8px;padding:0 18px;background:#1a1a18"><i class="dot"></i><i class="dot"></i><i class="dot"></i><span style="margin-left:18px;color:#a8a397;font:15px ui-monospace,Menlo,monospace">threadreceipt</span></div>
<div style="display:flex;gap:6px;padding:26px 36px 0"><i class="c" style="background:#67c6ff"></i><i class="c" style="background:#67c6ff"></i><i class="c" style="background:#67c6ff"></i><i class="c" style="background:#67c6ff"></i><i class="c miss"></i><i class="c miss"></i><span style="color:#a8a397;font:16px ui-monospace,monospace;margin-left:14px;align-self:center">4 posts back, the earliest replies not reached</span></div>
<pre style="margin:0;padding:20px 36px;color:#fffaea;font:25px/1.5 ui-monospace,Menlo,monospace;white-space:pre-wrap">{out}</pre></div>""",
     cls="tile lit-dark grain", bg="var(--gradient-press-room)", extra=""".dot{width:12px;height:12px;border-radius:50%;background:#3a3a36;display:inline-block}.p{color:#f2e54b}.pt{color:#67c6ff}
.c{width:20px;height:20px;display:inline-block}.miss{outline:2px dashed #a8a397;outline-offset:-2px}""")

# ---- social card 1280x640 on the wall
tile("social", f"""<div class="float" style="position:absolute;left:160px;top:130px;width:1280px;height:640px;background:{Y};overflow:hidden">
<img src="{P('money-green-yellow')}" style="position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:0% 30%">
<div class="rest" style="position:absolute;right:70px;top:96px;width:600px;background:{PG};padding:40px 44px 36px">{lockup('d', K, h=36)}
<p class="dsp" style="font-size:52px;margin-top:26px">Keep the receipt: what came back and what didn't.</p>
<p style="margin:26px 0 0;font-size:24px;display:flex;gap:16px;align-items:center;flex-wrap:wrap"><i class="l" style="background:{G}"></i>complete <i class="l" style="background:{CO}"></i>partial <i class="l" style="background:{GR}"></i>not verified</p></div></div>""",
     bg="var(--cream)", extra=".l{width:24px;height:24px;display:inline-block}")

# ---- GitHub organisation profile
av = sym("d", K, size=230, bg=Y, pad=20)
tile("profile", f"""<div class="float" style="position:absolute;left:170px;top:50%;transform:translateY(-50%);width:1260px;background:#fff;border-radius:14px;overflow:hidden;font-family:-apple-system,system-ui,sans-serif;color:#1f2328">
<div style="display:flex;gap:40px;padding:56px 60px;border-bottom:1px solid #d1d9e0;align-items:center"><div style="border-radius:24px;overflow:hidden;box-shadow:0 0 0 1px #d1d9e0">{av}</div>
<div><div style="font-size:44px;font-weight:600">threadreceipt</div><div style="font-size:21px;color:#59636e;margin-top:8px">X posts and threads as Markdown and JSON for agents, with a receipt.</div>
<div style="display:flex;gap:22px;margin-top:20px;font-size:17px;color:#59636e"><span>Open source</span><span>TypeScript</span><span>threadreceipt.vercel.app</span></div></div></div>
<div style="padding:34px 60px"><div style="font-size:18px;font-weight:600;margin-bottom:16px">Pinned</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">{''.join(f'<div style="border:1px solid #d1d9e0;border-radius:10px;padding:22px"><div style="color:#0969da;font-weight:600;font-size:19px">{n}</div><div style="color:#59636e;font-size:16px;margin-top:8px">{d}</div><div style="margin-top:16px;font-size:14px;color:#59636e;display:flex;gap:8px;align-items:center"><i style="width:12px;height:12px;border-radius:50%;background:#3178c6;display:inline-block"></i>TypeScript</div></div>' for n,d in [('threadreceipt','CLI, agent skill and MCP tool. Every result is complete, partial, not verified or unavailable.'),('threadreceipt-site','The converter page, built on Arc.')])}</div></div></div>""",
     bg="var(--gradient-lamp)")
print("tiles written:", sorted(p.name for p in T.glob("*.html")))

# ---- lockup plate: the primary lockup on lit page with a soft cast of the symbol
tile("lockup", f"""<div style="position:absolute;inset:0;display:grid;place-items:center"><div style="width:1080px;filter:drop-shadow(0 18px 22px rgba(80,70,0,.16))">{lockup('d', PG, dot=Y).replace('<svg ','<svg style="width:100%;height:auto;display:block" ',1)}</div></div>""", cls="tile lit-dark grain", bg="var(--gradient-press-room)")

tile("cover", f"""<img src="{P('fragments-green-yellow')}" style="position:absolute;left:0;top:0;width:100%;height:52%;object-fit:cover;object-position:50% 30%"><div style="position:absolute;left:0;right:0;bottom:0;height:48%;background:var(--forest)"></div>""", cls="tile grain")

# ---- a printed thermal receipt for one thread (the physical thing the name promises)
rcells = "".join(f'<i style="background:{CO}"></i>' for _ in range(4)) + '<i class="m"></i><i class="m"></i>'
rlines = "".join(f'<div class="ln"><span>{i+1}/4</span><span>@ada_example</span><span>10:0{i}</span></div>' for i in range(4))
tile("receipt", f"""<div class="paper-strip float">
<div style="display:flex;justify-content:center;margin-bottom:18px">{sym('d', K, size=84)}</div>
<div class="c">threadreceipt</div><div class="c sm">x.com/ada_example/status/2060000000000000010</div><div class="rule"></div>
{rlines}<div class="ln"><span>?</span><span>earliest replies</span><span>not reached</span></div><div class="rule"></div>
<div class="cells">{rcells}</div>
<div class="tot"><span>STATUS</span><span>PARTIAL</span></div><div class="ln sm"><span>thread_truncated_by_limit</span></div><div class="rule"></div>
<div class="c sm">Quoted as written. Nothing filled in.</div></div>""", bg="var(--gradient-lamp)", extra=f""".paper-strip{{position:absolute;left:50%;top:-40px;width:600px;transform:translateX(-50%);background:{PG};padding:110px 46px 70px;font:25px/1.55 ui-monospace,Menlo,monospace;color:#111;
clip-path:polygon(0 0,100% 0,100% calc(100% - 14px),95% 100%,90% calc(100% - 14px),85% 100%,80% calc(100% - 14px),75% 100%,70% calc(100% - 14px),65% 100%,60% calc(100% - 14px),55% 100%,50% calc(100% - 14px),45% 100%,40% calc(100% - 14px),35% 100%,30% calc(100% - 14px),25% 100%,20% calc(100% - 14px),15% 100%,10% calc(100% - 14px),5% 100%,0 calc(100% - 14px))}}
.c{{text-align:center}}.sm{{font-size:18px;opacity:.75}}.rule{{border-top:2px dashed #111;margin:14px 0}}.ln{{display:flex;justify-content:space-between;gap:10px}}
.cells{{display:flex;gap:5px;justify-content:center;margin:8px 0 14px}}.cells i{{width:40px;height:40px;display:inline-block}}.cells .m{{outline:2.5px dashed #111;outline-offset:-2.5px}}
.tot{{display:flex;justify-content:space-between;font-weight:700;font-size:34px}}""")
