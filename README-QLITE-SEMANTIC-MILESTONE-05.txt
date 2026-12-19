Q-Lite Semantic Analysis + Symbol Table — Milestone 05

Extract this archive into ~/qlite-engineering-starter. Paths are project-relative.

Adds:
- Lexically scoped symbol table with parent-scope lookup
- Primitive literal inference: int, float, bool, string
- Duplicate declaration diagnostics (same scope)
- Undeclared identifier diagnostics
- Boolean condition validation for if/while
- Basic binary/unary operator type compatibility checks
- QLT `check <file.ql>` command

Run:
  npm test --workspace @qlite/qlc
  npm test --workspace @qlite/qlt
  npm run typecheck
  npm run dev --workspace @qlite/qlt -- check ../../examples/hello.ql

Not yet supported by current AST:
- Assignment and const-reassignment checks (no assignment AST node)
- Function signature/argument/return validation
- Arrays, maps, structs, enums, traits, generics and user-defined types
This is an initial semantic-analysis milestone, not a complete type checker.
