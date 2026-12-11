// Design eval harness for the threadreceipt page.
// usage: node run.mjs <config.json> <round-name>
// Renders every viewport x theme, runs deterministic checks, saves screenshots and a blind-judge pack.
// Output: review/rounds/<round>/<label>/{results.json, shots/*.png, judge/*.png}
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
// Playwright comes from the web app's install, so this folder needs no node_modules of its own.
const { chromium } = await import(join(here, '../../../apps/web/node_modules/@playwright/test/index.mjs'))
const [cfgPath, round] = process.argv.slice(2)
const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'))
const out = join(here, '..', 'rounds', round, cfg.label)
mkdirSync(join(out, 'shots'), { recursive: true })
mkdirSync(join(out, 'judge'), { recursive: true })

const CHROME = [process.env.PW_CHROMIUM_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && existsSync(p))
const VIEWPORTS = [
  { name: 'phone', width: 390, height: 844, touch: true },
  { name: 'tablet', width: 768, height: 1024, touch: true },
  { name: 'desktop', width: 1440, height: 900, touch: false },
]
const THEMES = ['light', 'dark']
// Copy rules: humanizer patterns and the voice guide (no hype words, no dashes as connectors, no exclamations).
const BANNED = [/seamless/i, /leverage/i, /streamline/i, /empower/i, /journey/i, /delight/i, /magical/i, /unlock/i, /supercharge/i,
  /game.?chang/i, /cutting.?edge/i, /effortless/i, /robust/i, /\bcrucial\b/i, /\bdelve/i, /not just\b/i, /\bit'?s not\b.*\bit'?s\b/i, /—|–/, /!/,
  /AI-powered/i, /coloured by what came back/i, /keep the receipt/i, /\bX is the Y\b/]

const checks = []
const record = (vp, theme, id, pass, detail) => checks.push({ viewport: vp, theme, id, pass, detail })

const b = await chromium.launch({ executablePath: CHROME, headless: true })
try {
  for (const vp of VIEWPORTS) for (const theme of THEMES) {
    const ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.touch, isMobile: vp.touch && vp.width < 500, colorScheme: theme })
    await ctx.addInitScript((t) => { try { localStorage.setItem('theme', t) } catch {} }, theme)
    const p = await ctx.newPage()
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    const url = cfg.url.replace('{theme}', theme)
    await p.goto(url, { waitUntil: 'networkidle' })
    await p.waitForTimeout(700)
    const tag = `${vp.name}-${theme}`
    await p.screenshot({ path: join(out, 'shots', `${tag}-first.png`) })

    const m = await p.evaluate((s) => {
      const q = (sel) => document.querySelector(sel)
      const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number)
      const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
      const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
      const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); const c = rgb(cs.backgroundColor); if (cs.backgroundImage !== 'none' && (c[3] === 0 || c.length === 4 && c[3] === 0)) return null; if (c.length === 3 || (c[3] ?? 1) > 0.9) return c.slice(0, 3) } return [255, 255, 255] }
      const contrast = (sel) => { const el = q(sel); if (!el) return null; const bg = bgOf(el); if (!bg) return { sel, ratio: null, note: 'over image' }; const cs = getComputedStyle(el); return { sel, ratio: +ratio(rgb(cs.color).slice(0, 3), bg).toFixed(2), large: parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.6 && +cs.fontWeight >= 700) } }
      const box = (sel) => { const el = q(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { top: r.top + scrollY, bottom: r.bottom + scrollY, left: r.left, right: r.right, h: r.height, w: r.width } }
      const chips = [...document.querySelectorAll(s.chips)].map((c) => c.getBoundingClientRect())
      const rows = [...new Set(chips.map((r) => Math.round(r.top)))].map((t) => chips.filter((r) => Math.round(r.top) === t).length)
      const tapSmall = [...document.querySelectorAll(s.taps)].filter((e) => e.offsetParent).map((e) => ({ t: (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 24), h: Math.round(e.getBoundingClientRect().height) })).filter((x) => x.h < 44)
      const input = q(s.inputFrame) || q(s.input)
      const inputBorder = input ? ratio(rgb(getComputedStyle(input).borderTopColor).slice(0, 3), bgOf(input.parentElement) || [255, 255, 255]) : null
      const header = q(s.header)
      const headerBg = header ? rgb(getComputedStyle(header).backgroundColor) : null
      return {
        overflow: document.documentElement.scrollWidth - (window.visualViewport ? visualViewport.width : innerWidth),
        vh: innerHeight,
        h1: box(s.h1), h1Size: q(s.h1) ? parseFloat(getComputedStyle(q(s.h1)).fontSize) : null,
        input: box(s.input), chip: chips[0] ? { bottom: chips[0].bottom + scrollY } : null,
        chipRows: rows,
        contrast: s.contrast.map(contrast).filter(Boolean),
        inputBorder: inputBorder && +inputBorder.toFixed(2),
        tapSmall,
        headerOpaque: headerBg ? (headerBg.length === 3 || headerBg[3] > 0.95) : null,
        text: document.body.innerText,
      }
    }, cfg.sel)

    record(vp.name, theme, 'no-sideways-scroll', m.overflow <= 0, `${m.overflow}px`)
    record(vp.name, theme, 'no-script-errors', errors.length === 0, errors.join('; '))
    record(vp.name, theme, 'tool-above-fold', !!m.input && m.input.bottom <= m.vh && !!m.chip && m.chip.bottom <= m.vh, `input bottom ${m.input?.bottom}, first sample ${m.chip?.bottom}, viewport ${m.vh}`)
    const [lo, hi] = vp.name === 'phone' ? [28, 40] : [34, 52]
    record(vp.name, theme, 'headline-size', m.h1Size >= lo && m.h1Size <= hi, `${m.h1Size}px (want ${lo}-${hi})`)
    if (vp.name !== 'phone') record(vp.name, theme, 'samples-no-orphan', m.chipRows.length <= 1 || m.chipRows.at(-1) >= 2, `rows ${JSON.stringify(m.chipRows)}`)
    for (const c of m.contrast) if (c.ratio !== null) record(vp.name, theme, `contrast ${c.sel}`, c.ratio >= (c.large ? 3 : 4.5), `${c.ratio}:1`)
    if (m.inputBorder !== null) record(vp.name, theme, 'input-edge-3to1', m.inputBorder >= 3, `${m.inputBorder}:1`)
    if (vp.touch) record(vp.name, theme, 'tap-targets-44px', m.tapSmall.length === 0, m.tapSmall.map((x) => `${x.t} ${x.h}px`).join(', '))
    if (m.headerOpaque !== null) record(vp.name, theme, 'logo-on-solid-sheet', m.headerOpaque, '')
    if (vp.name === 'desktop' && theme === 'light') {
      const hits = BANNED.filter((re) => re.test(m.text)).map(String)
      record('all', 'all', 'copy-rules', hits.length === 0, hits.join(' '))
    }

    // Judge pack first, before any interaction, so reviewers see what a visitor sees on arrival.
    if (theme === 'light' || vp.name === 'desktop') {
      await p.screenshot({ path: join(out, 'judge', `${vp.name}-${theme}-first-screen.png`) })
      // Scroll through once so lazy images load before the full-page capture.
      await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)) } scrollTo(0, 0) })
      await p.waitForTimeout(600)
      await p.screenshot({ path: join(out, 'judge', `${vp.name}-${theme}-full-page.png`), fullPage: true })
    }
    // Result state: pick a sample, check the status reads before the content.
    if (cfg.sample) {
      await p.locator(cfg.sample).first().click()
      await p.waitForTimeout(900)
      const r = await p.evaluate((s) => {
        const st = document.querySelector(s.status), body = document.querySelector(s.body)
        if (!st || !body) return null
        return { status: st.getBoundingClientRect().top, body: body.getBoundingClientRect().top, text: st.textContent }
      }, cfg.sel)
      record(vp.name, theme, 'status-before-content', !!r && r.status < r.body, r ? `${r.text}` : 'missing')
      await p.screenshot({ path: join(out, 'shots', `${tag}-result.png`) })
    }
    await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 100)) } })
    await p.waitForTimeout(500)
    await p.screenshot({ path: join(out, 'shots', `${tag}-full.png`), fullPage: true })
    await ctx.close()
  }
} finally {
  await b.close()
}

const failed = checks.filter((c) => !c.pass)
writeFileSync(join(out, 'results.json'), JSON.stringify({ label: cfg.label, url: cfg.url, round, at: new Date().toISOString(), passed: checks.length - failed.length, total: checks.length, checks }, null, 2))
console.log(`${cfg.label}: ${checks.length - failed.length}/${checks.length} checks pass`)
const seen = new Set()
for (const f of failed) { const k = `${f.id} ${f.viewport}`; if (seen.has(k)) continue; seen.add(k); console.log(`  FAIL ${f.id} [${f.viewport} ${f.theme}] ${f.detail}`) }
