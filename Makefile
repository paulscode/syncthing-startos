# Syncthing for StartOS — build orchestration.
#
# One universal s9pk (x86_64 + aarch64) for StartOS 0.4, built from the startos/
# TypeScript tree and the upstream syncthing/syncthing image named in
# startos/manifest/index.ts. Releases go to builds/<version>/ (gitignored) with a
# SHA256SUMS, which is signed offline; SHA256SUMS.asc is then copied in beside it.
#
#   make test-builds       fast x86_64-only build -> builds/<version>/
#   make release-builds    universal release build -> builds/<version>/
#   make install           sideload the newest build onto $(HOST)
#
# START_CLI defaults to start-cli-2.8.0 when present (it matches StartOS 0.4.2);
# override with START_CLI=... to use another.

START_CLI ?= $(shell command -v start-cli-2.8.0 2>/dev/null || echo start-cli)
# Resolved by the shell, which skips non-executables: make execs the first PATH match.
NODE ?= $(shell command -v node)

PKG_ID := $(shell sed -n "s/^  id: '\([a-z0-9-]*\)',$$/\1/p" startos/manifest/index.ts)
# The release version is current.ts's version with the ':' swapped for '.':
# 2.1.7:0 -> 2.1.7.0.
PKG_VERSION := $(shell sed -n "s/^  version: '\([0-9.]*\):\([0-9]*\)',$$/\1.\2/p" startos/versions/current.ts)
# Refuse to run with either unresolved: the build targets `rm -rf $(BUILD_DIR)`, and
# an empty version would make that the whole builds/ folder of signed releases.
ifeq ($(PKG_ID),)
$(error could not read the package id from startos/manifest/index.ts)
endif
ifeq ($(shell echo '$(PKG_VERSION)' | grep -Ex '[0-9]+(\.[0-9]+)+'),)
$(error could not read the current version from startos/versions/current.ts (got "$(PKG_VERSION)"))
endif
BUILD_DIR := builds/$(PKG_VERSION)
S9PK_NAME := $(PKG_ID)-040.s9pk

.DELETE_ON_ERROR:
.PHONY: all bundle format check test-builds release-builds verify install clean

all: test-builds

node_modules: package-lock.json
	npm ci

package-lock.json: package.json
	npm i

SDK_DIR := node_modules/@start9labs/start-sdk
PRETTIER_CONFIG := $(SDK_DIR)/prettier.config.json

# ncc-bundle the startos/ tree into the single JS entrypoint start-cli packs, behind
# the SDK's own gate: type check, the SDK's lint rules and a prettier check.
javascript/index.js: $(shell find startos -type f 2>/dev/null) tsconfig.json package.json node_modules
	npx tsc --noEmit
	$(NODE) $(SDK_DIR)/lint.mjs
	npx prettier --config $(PRETTIER_CONFIG) --check startos
	rm -rf javascript && npx ncc build startos/index.ts -o javascript

bundle: javascript/index.js

check: javascript/index.js

format: | node_modules
	npx prettier --config $(PRETTIER_CONFIG) --write startos

# Fast x86_64-only build (dev smoke test).
test-builds: javascript/index.js
	rm -rf $(BUILD_DIR)
	mkdir -p $(BUILD_DIR)
	$(START_CLI) s9pk pack --arch=x86_64 -o $(BUILD_DIR)/$(S9PK_NAME)
	cd $(BUILD_DIR) && sha256sum *.s9pk > SHA256SUMS
	@echo ""
	@echo "Test build (x86_64 only):"
	@ls -lh $(BUILD_DIR)/
	@cat $(BUILD_DIR)/SHA256SUMS

# Full universal release: one s9pk carrying both the x86_64 and aarch64 images.
release-builds: javascript/index.js
	rm -rf $(BUILD_DIR)
	mkdir -p $(BUILD_DIR)
	$(START_CLI) s9pk pack -o $(BUILD_DIR)/$(S9PK_NAME)
	cd $(BUILD_DIR) && sha256sum *.s9pk > SHA256SUMS
	@echo ""
	@echo "Release build (universal: x86_64 + aarch64):"
	@ls -lh $(BUILD_DIR)/
	@cat $(BUILD_DIR)/SHA256SUMS

verify:
	@$(START_CLI) s9pk inspect $(BUILD_DIR)/$(S9PK_NAME) manifest \
	  | jq '{id, version, osVersion, sdkVersion, canMigrateFrom, arches: [.images[].arch] | flatten | unique, dependencies}'

# Sideload the current build onto a server: make install HOST=https://server.local
install:
	$(START_CLI) $(if $(HOST),-H "$(HOST)") package install -s $(BUILD_DIR)/$(S9PK_NAME)

clean:
	rm -rf javascript node_modules
