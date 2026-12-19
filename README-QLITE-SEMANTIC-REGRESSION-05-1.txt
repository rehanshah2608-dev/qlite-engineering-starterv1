Q-Lite Semantic Regression Tests — 05.1

Extract this archive into ~/qlite-engineering-starter.
It adds one QLT integration test file and does not overwrite existing source.

The tests create temporary .ql files and verify:
- S002 undeclared identifier and exact location
- S001 duplicate declaration and exact location
- S003 incompatible operands and exact location
- S004 non-boolean condition and exact location
- Valid source exits successfully

Run from project root:
  npm test --workspace @qlite/qlt
  npm test --workspace @qlite/qlc
  npm run typecheck

Expected QLT test count increases by 5.
