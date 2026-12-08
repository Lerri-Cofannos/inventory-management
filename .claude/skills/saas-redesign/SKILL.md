---
name: saas-redesign
description: Redesign this project's Vue 3 client into a modern SaaS layout with a fixed left vertical sidebar replacing the top nav bar, consistent spacing, and a polished look. Use when asked to restyle, modernize, or switch the app to sidebar navigation.
---

# SaaS Sidebar Redesign

Restyle `client/` only. No changes to `server/`, `api.js`, routes, data flow, or i18n keys.

## Delegation
Per CLAUDE.md, all `.vue` edits go to the **vue-expert** subagent. Pass it this file's rules.

## Steps

1. **Layout shell: `client/src/App.vue`**
   - Replace `<header class="top-nav">` with `<aside class="sidebar">` (fixed, left, 240px, full height).
   - Sidebar top: `nav.companyName` + `nav.subtitle`.
   - Sidebar middle: the existing `router-link`s stacked vertically, same `t('nav.*')` labels and `active` logic.
   - Sidebar bottom: `LanguageSwitcher` and `ProfileMenu`.
   - Main area: `margin-left: 240px`, top bar (64px) holding `FilterBar`, then `<router-view>` in a content container (`max-width: 1440px`, padding `32px`).
   - Under 1024px: collapse sidebar to 64px (hide labels).

2. **Design tokens**: add to `:root` in `App.vue` global styles and use everywhere:
   ```css
   --bg: #f8fafc; --surface: #ffffff; --border: #e2e8f0;
   --text: #0f172a; --text-muted: #64748b;
   --sidebar-bg: #0f172a; --sidebar-text: #cbd5e1; --sidebar-active: #1e293b;
   --accent: #2563eb;
   --success: #16a34a; --info: #2563eb; --warning: #ca8a04; --danger: #dc2626;
   --radius: 8px; --shadow: 0 1px 2px rgba(15,23,42,.06);
   --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px; --space-6: 24px; --space-8: 32px;
   ```

3. **Consistency pass on `client/src/views/*.vue` and `client/src/components/*Modal.vue`**
   - Cards: `--surface`, 1px `--border`, `--radius`, `--shadow`, padding `--space-6`.
   - Grid gaps `--space-6`; page title 24px/600, section titles 16px/600.
   - Tables: 12px uppercase muted headers, 44px rows, border-bottom only.
   - Replace hardcoded colors/spacing with tokens. Keep custom SVG charts, recolor via tokens.

## Rules
- No emojis, no new dependencies, no icon libraries (inline SVG only if needed).
- Keep unique `v-for` keys and all existing behavior.

## Verify
1. `npm run build` in `client/` passes.
2. With servers running (`/start`), use Playwright MCP on `http://localhost:3000`: visit every route, screenshot at 1440px and 800px, check sidebar active state and no console errors.
3. Run `/test`.
