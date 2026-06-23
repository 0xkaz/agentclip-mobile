# AgentClip Mobile — developer tasks
#
# `make lint` and `make test` only depend on the lightweight toolchain
# (typescript, tsx, prettier) and exercise the framework-agnostic core in
# src/core. The full Expo app (app/, src/components, ...) is built/run with the
# Expo CLI via `make start` after `make install`.

.DEFAULT_GOAL := help
.PHONY: help install lint typecheck typecheck-app format format-check test start ios android web mock build clean

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-16s\033[0m %s\n", $$1, $$2}'

install: ## Install dependencies
	npm install

lint: ## Typecheck the core and check formatting
	npm run lint

typecheck: ## Typecheck the framework-agnostic core (src/core + tests)
	npm run typecheck

typecheck-app: ## Typecheck the whole app (requires `make install`)
	npm run typecheck:app

format: ## Auto-format the codebase
	npm run format

format-check: ## Verify formatting without writing changes
	npm run format:check

test: ## Run the core unit tests
	npm test

start: ## Start the Expo dev server
	npm run start

ios: ## Run on the iOS simulator
	npm run ios

android: ## Run on an Android emulator/device
	npm run android

web: ## Run the web build
	npm run web

mock: ## Run the local mock AgentClip API (http://localhost:8788)
	node tools/mock-api/server.mjs

build: ## Build with EAS (requires eas-cli + login)
	npx eas-cli build --platform all

clean: ## Remove caches and build output
	rm -rf node_modules .expo dist web-build
