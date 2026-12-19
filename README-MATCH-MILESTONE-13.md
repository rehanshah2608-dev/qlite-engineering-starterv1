# Q-Lite Match Statements

This patch adds Volume I `match` statement support across the AST, parser, semantic analyzer, IR lowering, and QLT AST printer. It reuses existing comparison, logical, conditional-branch, and jump instructions in the bytecode/VM pipeline.

## Supported syntax

```qlite
match (value) {
  case 1 { emit("one"); }
  case 2 | 3 | 4 { emit("small"); }
  case 10..20 { emit("range"); }
  case x when (x > 20) { emit("large"); }
  case _ { emit("other"); }
  default { emit("fallback"); }
}
```

Cases are evaluated in source order. The scrutinee is evaluated once. A successful case jumps to the end of the match. A default branch runs only when no case matched.

## Notes

- `case x` binds the scrutinee to `x` in the case's semantic scope.
- `when` guards must be boolean.
- Range endpoints must be numeric.
- This implementation does not perform unreachable-case analysis or enforce that `default` is last.
- `default` is parsed as a single optional fallback branch.

## Verification

Run from the project root in Termux:

```bash
npm run typecheck
npm test
npx tsx packages/qlt/src/index.ts run examples/match-patterns.ql
```
