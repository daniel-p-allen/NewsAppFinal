# NewsAppFinal — repository tasks
#
# A React client (Vite) and an Express + node:sqlite server, each with its own
# package.json. This Makefile is the single entry point that knows where each
# lives and how the pieces fit together.
#
#   client/   React 19 + Vite front end
#   server/   Express API over node:sqlite
#   scripts/  repository tooling

.PHONY: demo install check test build clean

# The whole app, self-contained: one command, one URL, no keys and no cloud
# project. Builds the client, seeds a fresh database, and serves both from the
# server on http://localhost:3000. Sign in as ada@example.com / password123.
demo: build
	cd server && npm install --no-audit --no-fund && npm run demo

# Install dependencies for both halves.
install:
	cd client && npm install
	cd server && npm install

# Refuse to ship if anything resembling a real credential or real personal data
# is in the tree. This app handles accounts and integrates payments and email,
# so the repo has to check itself. Kept dependency-free and fast — usable as a
# habit before every push, which is why it is separate from `test`.
check:
	@./scripts/check-secrets.sh

# The full test suite: 51 API tests that start the real server as a process and
# drive it over HTTP, plus the client component tests. Nothing under src/ or the
# routes was reshaped to be reachable — the tests adapt to the code.
test: install
	cd server && npm test
	cd client && npm test

# Build the production client into client/dist, which the server serves in the
# demo. Runs install first so a clean clone builds in one step.
build:
	cd client && npm install --no-audit --no-fund && npm run build

clean:
	rm -rf client/node_modules server/node_modules client/dist server/data
