Q-Lite AST Printer + QLT Integration — Milestone 04

Extract this archive into the root of ~/qlite-engineering-starter.
All archive paths are project-relative and merge into packages/.

Adds:
- `qlite parse <file.ql>`
- AST tree formatter for current AST node types
- Parser error reporting in QLT
- Help/version updates
- CLI integration tests

Preserves:
- Existing `qlite tokens <file.ql> [--no-comments]` behavior

Run from the project root:
  npm test --workspace @qlite/qlt
  npm test --workspace @qlite/qlc
  npm run typecheck
  npm run dev --workspace @qlite/qlt -- parse ../../examples/hello.ql

Note:
This milestone prints the AST for the parser features implemented so far.
It does not execute Q-Lite programs and is not a complete compiler.
