.DEFAULT_GOAL := help

NPM ?= npm
PORT ?= 3000
DATABASE_PATH ?= ./data/sotion.db

.PHONY: help install dev build start typecheck lint check clean reset-db backup-db

help: ## Show available targets
	@printf "Sotion - available make targets\n\n"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}'

install: ## Install dependencies
	$(NPM) install

dev: ## Start the development server
	PORT=$(PORT) $(NPM) run dev

build: ## Create a production build
	$(NPM) run build

start: ## Start the production server (run make build first)
	PORT=$(PORT) $(NPM) run start

typecheck: ## Run TypeScript checks
	$(NPM) run typecheck

lint: ## Run ESLint
	$(NPM) run lint

check: typecheck build ## Run typecheck and a production build

clean: ## Remove build artifacts
	rm -rf .next tsconfig.tsbuildinfo
	@echo "Removed .next and tsconfig.tsbuildinfo"

reset-db: ## Delete the local database (re-seeded on next run)
	rm -f "$(DATABASE_PATH)" "$(DATABASE_PATH)-shm" "$(DATABASE_PATH)-wal"
	@echo "Removed $(DATABASE_PATH)"

backup-db: ## Copy the database into backups/
	@mkdir -p backups
	@if [ ! -f "$(DATABASE_PATH)" ]; then \
		echo "No database found at $(DATABASE_PATH)"; \
		exit 1; \
	fi
	@target="backups/sotion-$$(date +%Y%m%d-%H%M%S).db"; \
	if command -v sqlite3 >/dev/null 2>&1; then \
		sqlite3 "$(DATABASE_PATH)" ".backup '$$target'"; \
	else \
		cp "$(DATABASE_PATH)" "$$target"; \
		[ -f "$(DATABASE_PATH)-wal" ] && cp "$(DATABASE_PATH)-wal" "$$target-wal"; \
		[ -f "$(DATABASE_PATH)-shm" ] && cp "$(DATABASE_PATH)-shm" "$$target-shm"; \
	fi; \
	echo "Backed up to $$target"
