---
description: Run frontend and backend tests with comprehensive reporting
---

Run the complete test suite for this application from the repository root (see `make help` and `tests/README.md`):

1. **Unit tests**: `make test-unit` — purity guard (`scripts/check_purity.py`), then server pure functions (`make test-unit-server`, pytest) and client pure functions (`make test-unit-client`, Vitest). Both require 100% line and branch coverage of `server/pure/` and `client/src/pure/`.
2. **Integration tests**: `make test-integration` — backend API tests in `tests/integration/`, fails under 90% coverage of `server/`.
3. **E2E tests**: `make test-e2e` — Playwright critical path in `tests/e2e/` (starts its own servers on ports 8101/3100). If those ports are already in use, report it instead of killing the processes.
4. **Linting**: `uvx ruff@0.17.6 check` from the repo root and `cd client && npm run lint`.

If dependencies are missing, run `make install` first.

Please execute the tests and provide a comprehensive report including:
- Total tests run and results (pass/fail) per category
- Coverage per category against its gate (unit 100%, integration 90%), listing any uncovered lines
- Purity guard violations, if any
- Linting issues that need to be addressed
- Suggestions for fixing any failures

After running tests, suggest next steps for improving test coverage or fixing issues.
