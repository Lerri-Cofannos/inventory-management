.DEFAULT_GOAL := help
.PHONY: help install install-hooks check-purity test test-unit test-unit-server test-unit-client test-integration test-e2e

help: ## List available targets
	@grep -E '^[a-zA-Z0-9_-]+:.*## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*## "}; {printf "  %-18s %s\n", $$1, $$2}'

install: ## Install backend, test, client and e2e dependencies
	cd server && uv sync
	cd tests && uv sync
	cd client && npm install
	cd tests/e2e && npm install && npx playwright install chromium

install-hooks: ## Use the versioned git hooks in .githooks
	chmod +x .githooks/*
	git config core.hooksPath .githooks
	@echo "Git hooks installed (core.hooksPath=.githooks)"

check-purity: ## Fail if server/pure or client/src/pure import or call impure code
	python3 scripts/check_purity.py

test-unit-server: ## Server pure-function unit tests, 100% line+branch coverage of server/pure
	cd tests && uv run pytest unit/server --cov=../server/pure --cov-branch --cov-report=term-missing --cov-fail-under=100

test-unit-client: ## Client pure-function unit tests (Vitest), 100% coverage of client/src/pure
	cd client && npm run test:unit:coverage

test-unit: check-purity test-unit-server test-unit-client ## Purity check + all unit tests

test-integration: ## Backend API integration tests, >= 90% coverage of server/
	cd tests && uv run pytest integration --cov --cov-report=term-missing --cov-fail-under=90

test-e2e: ## Playwright critical-path tests (ports 8101/3100)
	cd tests/e2e && npx playwright test

test: test-unit test-integration test-e2e ## Run every test category
