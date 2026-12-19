#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

printf '\n[1/5] TypeScript typecheck\n'
npm run typecheck

printf '\n[2/5] Workspace test suites\n'
npm test

printf '\n[3/5] QLT version smoke test\n'
npm run dev --workspace @qlite/qlt -- --version

# npm runs workspace scripts with packages/qlt as the working directory.
# The examples live at the repository root, two levels above that directory.
EXAMPLES='../../examples'

printf '\n[4/5] Parse representative language examples\n'
npm run dev --workspace @qlite/qlt -- parse "$EXAMPLES/functions.ql"
npm run dev --workspace @qlite/qlt -- parse "$EXAMPLES/advanced-loops.ql"
npm run dev --workspace @qlite/qlt -- parse "$EXAMPLES/match-patterns.ql"

printf '\n[5/5] Execute representative programs\n'
npm run dev --workspace @qlite/qlt -- run "$EXAMPLES/hello.ql"
npm run dev --workspace @qlite/qlt -- run "$EXAMPLES/functions.ql"
npm run dev --workspace @qlite/qlt -- run "$EXAMPLES/advanced-loops.ql"
npm run dev --workspace @qlite/qlt -- run "$EXAMPLES/match-patterns.ql"

printf '\nRelease smoke checks completed successfully.\n'
