# Tests

Tests are split into three categories, each with its own scope and coverage gate.

| Category | What it tests | Location | Runner | Gate |
|----------|---------------|----------|--------|------|
| Unit | Pure functions (no I/O, no framework) in `server/pure/` and `client/src/pure/` | `tests/unit/server/`, `tests/unit/client/` | pytest, Vitest | 100% line + branch coverage of the pure modules |
| Integration | Backend API through FastAPI `TestClient` | `tests/integration/` | pytest | >= 90% coverage of `server/` |
| E2E | Frontend critical path against the real backend and frontend | `tests/e2e/` | Playwright | All specs pass |

## Structure

```
tests/
├── pyproject.toml        # Python test deps + coverage config (source=../server, fail_under=90)
├── pytest.ini            # testpaths=integration, --import-mode=importlib
├── unit/
│   ├── server/           # pytest, one file per server/pure module
│   └── client/           # Vitest (*.test.js), config in client/vitest.config.js
├── integration/          # pytest API tests, fixtures in conftest.py
└── e2e/                  # Playwright, config in e2e/playwright.config.js
    ├── specs/
    └── support/
```

## Running tests

All commands run from the repository root (`make help` lists every target).

```bash
make install            # uv sync (server, tests), npm install (client, e2e), Playwright chromium
make test-unit          # purity check + server and client unit tests (100% coverage)
make test-unit-server   # server/pure only
make test-unit-client   # client/src/pure only
make test-integration   # backend API tests, fails under 90% coverage
make test-e2e           # Playwright critical path
make test               # all of the above
make check-purity       # purity guard only
```

Underlying commands, for running a subset:

```bash
cd tests && uv run pytest unit/server --cov=../server/pure --cov-branch --cov-fail-under=100
cd client && npm run test:unit:coverage
cd tests && uv run pytest integration --cov --cov-fail-under=90
cd tests && uv run pytest integration/test_inventory.py::TestInventoryEndpoints -v
cd tests/e2e && npx playwright test specs/critical-path.spec.js
```

The server unit command passes `--cov=../server/pure` and `--cov-fail-under=100` explicitly: they override the integration defaults (`source=../server`, `fail_under=90`) in `pyproject.toml`.

## Pure functions and the purity guard

Unit tests only target pure modules. `scripts/check_purity.py` (`make check-purity`) fails when:

- `server/pure/` imports anything other than the standard library or `pure.*` (no `fastapi`, `pydantic`, `mock_data`, `main`), imports side-effecting stdlib modules (`os`, `time`, `random`, ...), or calls `now()`, `today()`, `open()`, `print()`
- `client/src/pure/` imports anything other than sibling `./` modules (no `vue`, `axios`, `../api`, composables), or uses `window`, `document`, `localStorage`, `sessionStorage`, `fetch`, `Date.now()`, `Math.random()`, `console`, or `new Date()` without arguments

The current time is injected: `new Date()` is only accepted as a default parameter value (`now = new Date()`), so tests can pass a fixed `now`.

## Pre-commit hook

```bash
make install-hooks      # git config core.hooksPath .githooks
```

`.githooks/pre-commit` runs the purity guard and the unit tests with their 100% coverage gates, and blocks the commit if either fails. It only runs when the staged files touch `server/pure/`, `client/src/pure/`, `tests/unit/`, or test/coverage config, so other commits are not slowed down (a full run takes about 10s). Set `RUN_ALL_UNIT=1` to force a full run.

## CI

| Workflow | Jobs |
|----------|------|
| `.github/workflows/tests.yml` | `unit` (purity guard, server and client unit tests at 100%), `integration` (pytest with `--cov-fail-under=90`, coverage report in the job summary and as an artifact) |
| `.github/workflows/e2e.yml` | Playwright suite |

All run on every pull request and push to `main`.

## Writing tests

- Unit: put new logic in `server/pure/` or `client/src/pure/` and test it in `tests/unit/server/test_<module>.py` or `tests/unit/client/<module>.test.js`. Uncovered lines or branches block the commit.
- Integration: add `tests/integration/test_*.py` using the `client` fixture from `conftest.py`. See the `backend-api-test` skill for conventions.
- E2E: add `tests/e2e/specs/*.spec.js`. Playwright starts its own API (port 8101) and client (port 3100), so it can run alongside the dev servers on 8001/3000.
