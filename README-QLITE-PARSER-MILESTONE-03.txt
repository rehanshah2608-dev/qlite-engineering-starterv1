Q-Lite Parser + AST milestone 03

Extract this archive into the root of ~/qlite-engineering-starter.
The archive paths are project-relative and will merge into packages/.

Implemented:
- Recursive-descent statement parser
- Precedence-climbing expression parser
- Program/statement/expression AST node types
- Volume I foundation syntax: set, const, emit, if/else, while, blocks
- Arithmetic, comparison, logical, unary, grouping and call expressions
- Source-positioned syntax errors and basic panic-mode recovery

Not yet implemented:
- Function declarations, structs, traits, match, for/repeat loops
- Semantic analysis, type checking, IR, code generation or execution
- Newline-based statement termination (this milestone follows semicolon examples)

Run:
  npm test --workspace @qlite/qlc
  npm run typecheck

This is an early parser milestone, not a complete Q-Lite compiler.
