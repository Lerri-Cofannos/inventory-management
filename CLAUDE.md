# CLAUDE.md

Factory Inventory Management System Demo with GitHub integration - Full-stack application with Vue 3 frontend, Python FastAPI backend, and in-memory mock data (no database).

> ⚠️ **This repository and any fork you create are PUBLIC.** Do not commit credentials, internal hostnames, or private registry URLs. `client/.npmrc` pins the public npm registry and `client/package-lock.json` is gitignored to prevent locally-configured registries from leaking into commits — leave both in place.

## Critical Tool Usage Rules

### Subagents
Use the Task tool with these specialized subagents for appropriate tasks:

- **vue-expert**: Use for Vue 3 frontend features, UI components, styling, and client-side functionality
  - Examples: Creating components, fixing reactivity issues, performance optimization, complex state management
  - **MANDATORY RULE: ANY time you need to create or significantly modify a .vue file, you MUST delegate to vue-expert**
- **code-reviewer**: Use after writing significant code to review quality and best practices
- **Explore**: Use for understanding codebase structure, searching for patterns, or answering questions about how components work
- **general-purpose**: Use for complex multi-step tasks or when other agents don't fit

## Stack
- **Frontend**: Vue 3 + Composition API + Vite (port 3000)
- **Backend**: Python FastAPI (port 8001)
- **Data**: JSON files in `server/data/` loaded via `server/mock_data.py`

## Key Patterns

**Filter System**: 4 filters (Time Period, Warehouse, Category, Order Status) apply to all data via query params
**Data Flow**: Vue filters → `client/src/api.js` → FastAPI → In-memory filtering → Pydantic validation → Computed properties
**Reactivity**: Raw data in refs (`allOrders`, `inventoryItems`), derived data in computed properties

## API Endpoints
- `GET /api/inventory` - Filters: warehouse, category
- `GET /api/orders` - Filters: warehouse, category, status, month
- `GET /api/dashboard/summary` - All filters
- `GET /api/demand`, `/api/backlog` - No filters
- `GET /api/spending/*` - Summary, monthly, categories, transactions
- `GET /api/categories`, `/api/categories/{id}` - Category master data (`server/data/categories.json`)
- `GET /api/categories/insights` - Per-category health score and recommendations; filter: warehouse

## Common Issues
1. Use unique keys in v-for (not `index`) - use `sku`, `month`, etc.
2. Validate dates before `.getMonth()` calls
3. Update Pydantic models when changing JSON data structure
4. Inventory filters don't support month (no time dimension)
5. Revenue goals: $800K/month single, $9.6M YTD all months

## File Locations
- Views: `client/src/views/*.vue`
- API Client: `client/src/api.js`
- Backend: `server/main.py`, `server/mock_data.py`
- Data: `server/data/*.json`
- Styles: `client/src/App.vue`

## Design System
- Colors: Slate/gray (#0f172a, #64748b, #e2e8f0)
- Status: green/blue/yellow/red
- Charts: Custom SVG, CSS Grid for layouts
- No emojis in UI

## Lint Policy (strict, enforced)
- **Python**: Ruff (`ruff.toml` at repo root) — run `uvx ruff@0.17.6 check` from repo root
- **JS/Vue**: Oxlint (`client/.oxlintrc.json`) — run `cd client && npm run lint`
- A PostToolUse hook (`.claude/hooks/lint-on-edit.sh`) lints every file touched by Edit/Write and blocks on violations: fix them, never weaken the config
- `# noqa: CODE` / `oxlint-disable-next-line rule` only with the specific rule, and only when the fix would break an external contract
- CI runs both linters (`.github/workflows/lint.yml`)

## Testing
Three categories, run from repo root (`make help`, details in `tests/README.md`):
- **Unit** (`make test-unit`): pure functions in `server/pure/` (stdlib only) and `client/src/pure/` (no vue/axios/api/browser globals/wall clock), tests in `tests/unit/{server,client}/` — **100% line+branch coverage required**
- **Integration** (`make test-integration`): backend API via TestClient in `tests/integration/` — **>= 90% coverage of `server/`**
- **E2E** (`make test-e2e`): Playwright critical path in `tests/e2e/` (ports 8101/3100)
- Put new business logic in the pure modules and unit-test it; keep I/O, FastAPI, Vue and storage in the callers
- `make install-hooks` once per clone: `.githooks/pre-commit` runs `scripts/check_purity.py` + unit tests with the 100% gate and blocks the commit on failure. Never bypass it with `--no-verify` or lower the thresholds
- CI: `.github/workflows/tests.yml` (unit + integration gates), `.github/workflows/e2e.yml`

## Workspace

Always work and commit directly on main
