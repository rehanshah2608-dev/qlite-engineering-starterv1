# Q-Lite

**Q-Lite** is an experimental programming-language toolchain. This repository contains the compiler pipeline, QLT command-line interface, bytecode virtual machine, runtime, and QPM package-management workspace.

> **Development status:** `0.6.0-dev`. Q-Lite is pre-release software. Syntax, tooling, and package-management behavior may change. Do not use it for production workloads or critical data.

## Current capabilities

- Lexing, parsing, AST construction, and semantic analysis.
- Intermediate representation generation and optimization.
- Bytecode generation and virtual-machine execution.
- Variables, constants, typed functions, function calls, return values, and recursion.
- Conditional statements, `while`, `for`, `repeat ... until`, `break`, and `continue`.
- `match` statements with literal, multiple-value, range, binding, guarded, wildcard, and default patterns.
- QLT commands for token inspection, parsing, checking, IR, optimization, bytecode, execution, and an interactive REPL.
- QPM local-registry workflows for initializing a manifest and managing dependencies.
- Runtime resource limits, source-aware diagnostics, bytecode validation, and deterministic regression/fuzz-style tests.

See [Language overview](docs/language-overview.md) and [CLI reference](docs/cli-reference.md).

## Requirements

- Node.js 20 or newer.
- npm 10 or newer.
- Bash for the release smoke and packaging scripts.

## Setup

From the repository root:

```bash
npm install
npm run typecheck
npm test
```

Start the QLT command-line interface:

```bash
npm run dev --workspace @qlite/qlt -- --help
npm run dev --workspace @qlite/qlt -- --version
```

Run a Q-Lite source file:

```bash
npm run dev --workspace @qlite/qlt -- run examples/hello.ql
```

On Android, these commands can be run from the project directory in Termux after installing Node.js, npm, and the `zip`/`unzip` utilities as needed.

## QLT command summary

```text
help | --help | --version | repl
qpm <init|add|remove|install|list|search>
tokens <file.ql> [--no-comments]
parse <file.ql>
check <file.ql>
ir <file.ql>
optimize <file.ql>
bytecode <file.ql>
run <file.ql>
```

Run `--help` for the current command summary. See [CLI reference](docs/cli-reference.md) for examples and QPM notes.

## Examples

The `examples/` directory contains runnable programs and focused language-feature checks. Start with:

```bash
npm run dev --workspace @qlite/qlt -- run examples/hello.ql
npm run dev --workspace @qlite/qlt -- run examples/functions.ql
npm run dev --workspace @qlite/qlt -- run examples/advanced-loops.ql
npm run dev --workspace @qlite/qlt -- run examples/match-patterns.ql
```

## Validation

Run the complete local release smoke suite:

```bash
bash scripts/release-smoke.sh
```

This runs TypeScript typechecking, all workspace tests, a QLT version check, representative parse checks, and representative program executions. It is a repeatable project check, not a formal security audit, exhaustive language-conformance proof, or production certification.

## Release packaging

After the smoke suite passes, create a source archive and SHA-256 checksum:

```bash
bash scripts/release-package.sh
```

The script writes artifacts under `dist/`. See [Release process](RELEASE.md) before sharing a build. This project is not configured for public npm publication; workspace packages are currently marked private.

## Repository map

```text
packages/
  qlc/       compiler front end, semantic analysis, IR, optimizer, bytecode, VM
  qlt/       command-line interface and REPL
  qpm/       local-registry package manager
  runtime/   runtime workspace package
spec/        grammar decisions and language design notes
examples/    Q-Lite source examples
scripts/     validation and release tooling
docs/        user-facing language and CLI documentation
tests/       top-level test notes
```

## Project status and compatibility

The CLI reports `0.6.0-dev`. Individual npm workspace manifests currently use private internal package metadata (`0.1.0`); those values are not a public release version. No public package publishing or stable API guarantee is provided by this repository yet.

For known syntax decisions and unresolved grammar questions, consult `spec/GRAMMAR-DECISIONS.md`. Do not assume an item marked unverified in that file is implemented or finalized.
