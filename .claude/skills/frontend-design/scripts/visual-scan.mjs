import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(path.resolve('tests/e2e/package.json'))
const { chromium } = require('playwright')
const BASE = process.env.BASE_URL || 'http://localhost:3000'
const OUT = process.argv[2] || 'visual-scan'
const LABEL = process.argv[3] || 'latest'
const routes = ['/', '/inventory', '/categories', '/orders', '/demand', '/spending', '/restocking', '/backlog', '/reports']
const widths = [1440, 1024, 800]
const locales = ['en', 'ja']
fs.mkdirSync(`${OUT}/${LABEL}`, { recursive: true })

const checks = () => {
  const issues = []
  const desc = (el) => {
    let s = el.tagName.toLowerCase()
    if (el.id) s += '#' + el.id
    if (el.classList.length) s += '.' + [...el.classList].join('.')
    return s
  }
  const path = (el) => {
    const parts = []
    let e = el
    while (e && e !== document.body && parts.length < 4) { parts.unshift(desc(e)); e = e.parentElement }
    return parts.join(' > ')
  }
  const visible = (el) => {
    const r = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'
  }
  const sig = (root, el) => {
    const parts = []
    let e = el
    while (e && e !== root) { parts.unshift(e.tagName + '.' + [...e.classList].sort().join('.')); e = e.parentElement }
    return parts.join('>')
  }

  // 1. Horizontal page overflow
  if (document.documentElement.scrollWidth > window.innerWidth + 1) {
    issues.push({ type: 'page-hscroll', detail: `scrollWidth ${document.documentElement.scrollWidth} > ${window.innerWidth}` })
  }

  const all = [...document.querySelectorAll('main *, .sidebar *, .top-bar *, body > div *')].filter(visible)

  // 2. Cross-sibling alignment in grid/flex rows
  const containers = new Set(all.filter(el => {
    const cs = getComputedStyle(el)
    return (cs.display.includes('grid') || (cs.display.includes('flex') && !cs.flexDirection.startsWith('column'))) && el.children.length > 1
  }))
  for (const c of containers) {
    const kids = [...c.children].filter(visible)
    const rows = {}
    for (const k of kids) {
      const t = Math.round(k.getBoundingClientRect().top)
      ;(rows[t] ||= []).push(k)
    }
    for (const row of Object.values(rows)) {
      if (row.length < 2) continue
      // same-signature siblings only (cards of same kind)
      const sigKey = (k) => k.tagName + '.' + [...k.classList].filter(x => !/^(success|warning|danger|info|active|open|collapsed|positive|negative|up|down|high|medium|low|critical)$/.test(x)).sort().join('.')
      const groups = {}
      for (const k of row) (groups[sigKey(k)] ||= []).push(k)
      for (const g of Object.values(groups)) {
        if (g.length < 2) continue
        const hs = g.map(k => Math.round(k.getBoundingClientRect().height))
        const map = new Map()
        g.forEach((k, i) => {
          for (const d of k.querySelectorAll('*')) {
            if (!visible(d) || d.closest('svg') && d.tagName !== 'svg') continue
            if (d.closest('[style*="height"], [style*="width"], [data-scan-ignore]')) continue
            const s = sig(k, d)
            if (!map.has(s)) map.set(s, [])
            map.get(s)[i] ??= { top: d.getBoundingClientRect().top - k.getBoundingClientRect().top, bottom: k.getBoundingClientRect().bottom - d.getBoundingClientRect().bottom, el: d }
          }
        })
        for (const [s, arr] of map) {
          const present = arr.filter(Boolean)
          if (present.length < 2) continue
          const tops = present.map(x => Math.round(x.top))
          const spread = Math.max(...tops) - Math.min(...tops)
          if (spread > 2) {
            issues.push({ type: 'sibling-misalign', container: path(c), element: s.split('>').slice(-2).join('>'), tops, cardHeights: hs })
          }
        }
        if (Math.max(...hs) - Math.min(...hs) > 2 && getComputedStyle(c).alignItems !== 'stretch' && getComputedStyle(c).display.includes('grid')) {
          issues.push({ type: 'unequal-card-height', container: path(c), heights: hs })
        }
      }
    }
  }

  // 3. Clipped / overflowing text
  for (const el of all) {
    const cs = getComputedStyle(el)
    if (el.closest('svg') || el.closest('.visually-hidden')) continue
    const hasText = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
    if (!hasText) continue
    if (el.scrollWidth > el.clientWidth + 1 && cs.overflowX !== 'visible' && cs.textOverflow !== 'ellipsis' && el.clientWidth > 0) {
      issues.push({ type: 'text-clipped', el: path(el), text: el.innerText.slice(0, 40) })
    }
    const p = el.parentElement
    if (p) {
      const r = el.getBoundingClientRect(), pr = p.getBoundingClientRect()
      if (r.right > pr.right + 2 && getComputedStyle(p).overflowX === 'visible' && cs.position === 'static' && !el.closest('.table-container')) {
        issues.push({ type: 'text-overflows-parent', el: path(el), text: el.innerText.slice(0, 40), by: Math.round(r.right - pr.right) })
      }
    }
  }

  // 4. Overlapping siblings
  for (const el of all) {
    const kids = [...el.children].filter(k => visible(k) && getComputedStyle(k).position === 'static' && !k.closest('svg'))
    for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
      const a = kids[i].getBoundingClientRect(), b = kids[j].getBoundingClientRect()
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left)
      const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
      if (ox > 2 && oy > 2) issues.push({ type: 'overlap', a: path(kids[i]), b: desc(kids[j]), ox: Math.round(ox), oy: Math.round(oy) })
    }
  }
  return issues
}

const browser = await chromium.launch()
const report = {}
for (const locale of locales) for (const w of widths) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 } })
  await ctx.addInitScript((l) => { if (!sessionStorage.getItem('init')) { localStorage.clear(); localStorage.setItem('app-locale', l); sessionStorage.setItem('init', '1') } }, locale)
  const page = await ctx.newPage()
  const errors = []
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  for (const r of routes) {
    await page.goto(BASE + r, { waitUntil: 'networkidle' })
    for (const b of await page.$$('[aria-expanded="false"].collapsible-toggle, [aria-expanded="false"].kpi-toggle')) await b.click().catch(() => {})
    await page.waitForTimeout(700)
    const name = `${locale}-${w}-${r === '/' ? 'dashboard' : r.slice(1)}`
    await page.screenshot({ path: `${OUT}/${LABEL}/${name}.png`, fullPage: true })
    report[name] = { issues: await page.evaluate(checks), errors: [...errors] }
    errors.length = 0
  }
  await ctx.close()
}
await browser.close()
fs.writeFileSync(`${OUT}/${LABEL}/report.json`, JSON.stringify(report, null, 1))
const counts = Object.fromEntries(Object.entries(report).map(([k, v]) => [k, v.issues.length + '/' + v.errors.length]))
console.log(counts)
const seen = new Map()
for (const [pageName, v] of Object.entries(report)) for (const i of v.issues) {
  const { tops, cardHeights, heights, by, ox, oy, detail, ...rest } = i
  const key = JSON.stringify(rest)
  if (!seen.has(key)) seen.set(key, { issue: i, pages: [] })
  seen.get(key).pages.push(pageName)
}
for (const { issue, pages } of seen.values()) console.log(JSON.stringify(issue), '\n   ->', pages.join(', '))
console.log(`\n${seen.size} distinct issues. Screenshots and report.json in ${OUT}/${LABEL}`)
process.exitCode = seen.size ? 1 : 0
