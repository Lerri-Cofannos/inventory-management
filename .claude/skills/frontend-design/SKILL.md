---
name: frontend-design
description: Design system for this project's Vue 3 client - layout shell (left sidebar), design tokens, cards/tables/stats conventions, and progressive disclosure (tooltips, collapsible cards, expandable table rows) to keep pages light. Use when creating or restyling any page, component or modal, when asked to modernize, declutter, lighten, simplify the UX, add tooltips or collapsible/toggled sections, or switch to sidebar navigation.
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

## 5. Verify
1. `npm run build` in `client/` passes. When several agents work in parallel, each builds to its own folder: `npx vite build --outDir <tmp>/build-<name> --emptyOutDir`.
2. With servers running (`/start`), use Playwright MCP on `http://localhost:3000`: visit every route at 1440px and 800px; hover a tooltip, toggle a card, reload and check it stayed toggled, expand a row; check there are no console errors.
3. Run `/test` (backend + e2e).
