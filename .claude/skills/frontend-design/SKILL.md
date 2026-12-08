---
name: frontend-design
description: Design system for this project's Vue 3 client - layout shell (left sidebar), design tokens, cards/tables/stats conventions, and progressive disclosure (tooltips, collapsible cards, expandable table rows) to keep pages light. Use when creating or restyling any page, component or modal, when asked to modernize, declutter, lighten, simplify the UX, add tooltips or collapsible/toggled sections, switch to sidebar navigation, or fix visual defects (misalignment, wrapping, overflow, inconsistent cards, chart legends).
---

# Frontend Design System

Applies to `client/` only. No changes to `server/`, `api.js`, routes or data flow.

## Delegation
Per CLAUDE.md, all `.vue` edits go to the **vue-expert** subagent. Pass it this file (or the relevant sections) verbatim.

## 1. Layout shell (implemented in `client/src/App.vue`)
- Fixed left `<aside class="sidebar">` (240px, collapsible to 64px, auto-collapsed under 1024px, state in localStorage `sidebarCollapsed`).
- Sidebar: company name + subtitle on top, stacked `router-link`s, `LanguageSwitcher` + `ProfileMenu` at the bottom.
- Main area: top bar (64px) with `FilterBar`, then `<router-view>` in a container (`max-width: 1440px`, padding `--space-8`).
- New routes must be added to the sidebar with the same `active` and collapsed-`title` pattern.

## 2. Design tokens (`:root` in `App.vue`)
```css
--bg: #f8fafc; --surface: #ffffff; --border: #e2e8f0;
--text: #0f172a; --text-muted: #64748b;
--sidebar-bg: #0f172a; --sidebar-text: #cbd5e1; --sidebar-active: #1e293b;
--accent: #2563eb;
--success: #16a34a; --info: #2563eb; --warning: #ca8a04; --danger: #dc2626;
--radius: 8px; --shadow: 0 1px 2px rgba(15,23,42,.06);
--space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px; --space-6: 24px; --space-8: 32px;
```
Never hardcode colors or spacing that a token covers.

## 3. Base conventions
- Cards: `.card` (`--surface`, 1px `--border`, `--radius`, `--shadow`, padding `--space-6`), header `.card-header` + `.card-title`.
- Grid gaps `--space-6`; page title (h2) 24px/600; section/card titles 16px/600.
- Tables: 12px uppercase muted headers, 44px rows, border-bottom only, wrapped in `.table-container`.
- Status colors: green/blue/yellow/red via `--success/--info/--warning/--danger`, shown with `.badge`.
- Charts: custom SVG, recolored via tokens. Layout with CSS Grid.
- No emojis, no new dependencies, no icon libraries (inline SVG only).
- Unique `v-for` keys (`sku`, `id`, `month`...), never `index`.
- All user-facing strings through `t()`; every new key added to BOTH `client/src/locales/en.js` and `ja.js`.

## 4. Progressive disclosure
Goal: each page shows its essential information at a glance; everything else is one hover or one click away.

### 4.1 Shared building blocks (`client/src/components/ui/`, `client/src/composables/useDisclosure.js`)
Use these, never re-implement them inline.

| Component | Props / slots | Use |
|---|---|---|
| `Tooltip.vue` | `text`, `placement` (`top`/`bottom`, default `top`), `disabled`; default slot = trigger | Wrap any element. Shows on hover AND keyboard focus, hides on Escape/blur, `aria-describedby`, teleported to `body` so it is never clipped by `.table-container` overflow, kept inside the viewport. |
| `InfoTip.vue` | `text`, `label` (aria-label, default `t('common.moreInfo')`), `placement` | Small circled "i" icon button with a Tooltip. For text moved out of the page. |
| `TruncatedText.vue` | `text`, `maxWidth` (CSS length, default `220px`) | Single-line ellipsis; Tooltip with the full text only when actually truncated. |
| `FloatingTip.vue` | `visible`, `x`, `y` (client coords); default slot | Positioned tooltip for SVG charts (driven from `mouseenter`/`mousemove`/`mouseleave` on bars/points). |
| `CollapsibleCard.vue` | `id` (required, unique, e.g. `orders.submitted`), `title`, `defaultOpen` (default `true`), `headingLevel` (default `3`); slots `title`, `info`, `actions`, `summary`, default | `.card` whose header is a toggle button (`aria-expanded`, `aria-controls`, aria-hidden chevron). Open state persisted in localStorage `ui.collapse.<id>`. Body lazy-rendered on first open, then kept (`v-show`). `summary` slot is a one-line hint shown only when collapsed. `info` slot sits next to the title, outside the toggle button. |
| `ExpandToggle.vue` | `expanded`, `label`; emits `toggle` | Chevron button for expandable rows; stops click propagation. |
| `usePersistentToggle(id, defaultOpen)` | returns `{ isOpen, toggle }` | For collapsible sections that are not cards (e.g. a stat grid). |
| `useExpandableRows()` | returns `{ isExpanded(key), toggle(key), collapseAll() }` | Per-table expanded row keys (not persisted). |

Shared CSS (`.row-detail`, `.detail-grid`, `.has-tip`, `.title-with-info`) lives in `App.vue` global styles.

### 4.2 Tooltips: what goes in them
- **Secondary text moved out**: page subtitles (`.page-header p`), stat/KPI sub-lines (`stat-meta`, goal lines), helper paragraphs. Remove them from the layout and show them with an `InfoTip` next to the heading or value.
- **Column headers**: jargon or abbreviated headers (SKU, ROP, lead time, fill rate...) get their text wrapped in `Tooltip` with class `has-tip` (dotted underline). No icon in headers.
- **Icon-only buttons**: every one gets a `Tooltip` (and an `aria-label`).
- **Truncated cells**: long names/descriptions use `TruncatedText`.
- **Chart points**: bars/points/segments show exact values (label + formatted value) through `FloatingTip`. Keep any existing click behavior.
- Do NOT add tooltips that just repeat the visible label. Tooltip text is always translated.
- Placement: an `InfoTip` goes NEXT to a heading (flex wrapper `.title-with-info`), never inside the `<h2>/<h3>` element, so heading accessible names stay unchanged.

### 4.3 Collapsible cards
- Rule: **primary content open, secondary content collapsed** by default. Primary = the one thing the page exists for (main table, KPI row, main chart). Secondary = supporting charts, history tables, breakdowns.
- Use `CollapsibleCard` for every card on a page, including primary ones (open by default), so users can fold anything.
- Card titles keep their exact text, including counts like `Stock Levels (42 SKUs)`.
- Collapsed cards should give a reason to open them: use the `summary` slot for a one-line hint (count, total, top item) when cheap to compute.

### 4.4 Expandable table rows
- Tables with more than 5 columns keep ~4-5 key columns visible (identifier, name, status, 1-2 key numbers). The rest move into an inline detail row rendered as a `.detail-grid` (`<dl>` of label/value pairs).
- Markup: `<template v-for="row in rows" :key="row.id">` with the main `<tr>` and `<tr v-if="isExpanded(row.id)" class="row-detail"><td :colspan="visibleCols">...</td></tr>`. The detail row exists only when expanded.
- `ExpandToggle` goes in the LAST cell (narrow header cell with a visually hidden label). The first cell stays the identifier.
- If the row already opens a modal on click, keep that: clicking the row opens the modal, the chevron expands.
- Tables with 5 columns or fewer: no expansion.

### 4.5 Modals
Tooltips only (jargon labels, icon buttons, truncated text). No collapsing inside modals.

### 4.6 Stability constraints (e2e: `tests/e2e/specs/critical-path.spec.js`)
- Keep `h2` page titles and card heading texts exactly as rendered today (e.g. `Overview`, `Key Performance Indicators`, `Stock Levels (N SKUs)`, `All Orders (N)`). Those sections must stay open by default.
- Keep `.kpi-card`, `.inventory tbody tr`, `.orders-table tbody tr`, `.col-status .badge`, `.filter-group select`, and the SKU in `td:first-child`.
- Collapsed-by-default content must not contain anything the e2e test asserts as visible.

## 5. Visual rigor
Every rule below was broken somewhere in the app. Check them on every page you touch, at 1440, 1024 and 800px, in `en` AND `ja` (Japanese labels and yen amounts have very different lengths).

### 5.1 Alignment across sibling cards
- Cards in the same row share one internal structure: the same elements, in the same order, at the same vertical position. A wrapped label, a missing sub-line or an InfoTip in only one card must not shift its value or bar.
- Stat/KPI rows use CSS subgrid: the grid defines the rows, each card spans them (`display: grid; grid-row: span 3; grid-template-rows: subgrid; row-gap: ...`). Labels may wrap; every label, value and bar in the row then shares the tallest one's height, so they stay aligned at any width and locale.
- Never truncate a short fixed label (KPI/stat titles) to force alignment: "INVENTORY TUR..." is a defect, not a fix. Ellipsis + Tooltip is for data-driven text (names, descriptions) only.
- Do not shrink the main value to make it fit: KPI values stay at the scale of the design (2rem), with `clamp()` only as a floor for narrow cards. Change the column count before shrinking type.
- The InfoTip must not make the label row taller than plain text (`line-height` set on the row, icon centered inside it).
- Outside a subgrid, bottom elements (progress bars, footers, actions) are pinned with `margin-top: auto` in a flex column so they line up even if content above differs.
- One variant per row: either every card in a row has an accent border, a sub-line or a trend arrow, or none does. Sub-lines go to an InfoTip (4.2).

### 5.2 Grids without orphans
- With `auto-fit`, the number of columns depends on the width. A row of N cards must never end with a lone card. For a fixed count, set columns explicitly per breakpoint so they divide N (5 KPIs: 5 columns wide, then 3+2 is acceptable, never 4+1).
- Grid children get `min-width: 0` so long content shrinks instead of widening the track.

### 5.3 Nothing wraps that should not, nothing overflows
- Never wrap: identifiers (order IDs, SKUs, TXN IDs), dates, amounts, percentages, badges, buttons, legend items, pagination controls. Use `white-space: nowrap`. If the column cannot fit, drop or move columns (4.4), do not let the ID break onto 3 lines.
- Text that can be long (names, descriptions) truncates with `TruncatedText`, never by clipping.
- No horizontal page scroll at any width down to 800px: the top bar (`FilterBar`) wraps or shrinks its selects. Only `.table-container` may scroll horizontally.
- Large values must fit their card at every width and locale: `font-size: clamp(...)`, `min-width: 0`, ellipsis + Tooltip as a last resort. Never let a value touch or cross the card padding.
- A container with `overflow: hidden` must never hide meaningful content (clipped stats, clipped table columns).
- Half-width cards hold content that fits half a width. A table with more than 4 columns or with pagination goes full width.

### 5.4 Numbers
- One formatter per kind: `formatCurrency` for money. Aggregates (revenue, totals, KPIs) have no cents. Cents only for unit prices.
- Numeric columns are right-aligned (header included) with `font-variant-numeric: tabular-nums`. Identifier columns stay left-aligned.
- Counts use proper plurals through i18n (`1 item` / `3 items`), never a hardcoded plural suffix.

### 5.5 Charts
- Every series has a distinct color, and the legend swatch is the exact token the series uses. Never two series with the same color.
- Labels drawn inside a bar move outside it (or are hidden, with the value in the `FloatingTip`) when the bar is narrower than the label.
- Axis labels share one baseline. Do not rotate them if they fit horizontally; shorten them (`Jan`, not `Jan 2025`, when the year is shown elsewhere) before rotating.
- Charts that compare sizes have a y-axis or value labels.

### 5.6 Page conformance
Every page uses the same shell: `.page-header` with `h2` + `InfoTip` (no visible subtitle), `.stats-grid`/`.stat-card` for stat rows, `CollapsibleCard` for cards, shared `.badge`, `Pagination`. A page that styles its own variant of these is a defect.

### 5.7 Automated scan
`node .claude/skills/frontend-design/scripts/visual-scan.mjs <outDir> [label]` from the repo root (servers running, Playwright installed in `tests/e2e`). It visits every route at 1440/1024/800 in en and ja with all collapsible sections open, saves full-page screenshots and reports misaligned sibling elements, horizontal page scroll, clipped/overflowing text and overlapping elements. Exit code 1 if any issue. Elements with inline `height`/`width` (data-driven chart bars) are ignored; mark any other intentional exception with `data-scan-ignore`. The scan does not replace looking at the screenshots: colors, legends, formatting and wrapping are visual-only checks. Full-page screenshots show the fixed sidebar/top bar mid-page: that is an artefact, not a defect.

## 6. Verify
1. `npm run build` in `client/` passes. When several agents work in parallel, each builds to its own folder: `npx vite build --outDir <tmp>/build-<name> --emptyOutDir`.
2. With servers running (`/start`), use Playwright MCP on `http://localhost:3000`: visit every route at 1440px and 800px; hover a tooltip, toggle a card, reload and check it stayed toggled, expand a row; check there are no console errors.
3. Run the visual scan (5.7): no issues, then review the screenshots against section 5.
4. Run `/test` (backend + e2e).
