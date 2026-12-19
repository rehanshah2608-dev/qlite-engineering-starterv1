# Q-Lite language overview

Q-Lite is under active development. This page describes the implemented examples and toolchain surface in this repository. The grammar decision log remains authoritative for confirmed versus unverified syntax.

## Basic program

```ql
let score: int = 95;
emit score;
```

Run it with:

```bash
npm run dev --workspace @qlite/qlt -- run examples/hello.ql
```

## Variables and output

The confirmed grammar notes document `let` declarations, `const` declarations, and `emit` output. Built-in types and literal forms are recorded in `spec/GRAMMAR-DECISIONS.md`.

## Functions

Q-Lite supports typed function declarations, parameters, return values, calls, and recursion in the current implementation. See `examples/functions.ql`.

## Control flow

The implementation includes conditional statements, `while`, C-style `for`, and `repeat { ... } until (condition);` loops. `break` and `continue` are also implemented. See `examples/advanced-loops.ql`.

## Match statements

The implemented form is:

```ql
match (expression) {
  case 1 { emit "one"; }
  case 2 | 3 { emit "two or three"; }
  case 4..8 { emit "range"; }
  case value when (value > 8) { emit "large"; }
  case _ { emit "other"; }
  default { emit "fallback"; }
}
```

Cases are evaluated from top to bottom and the first matching case is selected. Supported patterns include literals, multiple values separated by `|`, numeric ranges using `..`, bindings, guards using `when`, and wildcard `_`. The default branch is available as the fallback branch. See `examples/match-patterns.ql` and `README-MATCH-MILESTONE-13.md`.

## Toolchain pipeline

The current workspace is organized around these stages:

1. Lexer: source text to tokens.
2. Parser: tokens to an abstract syntax tree.
3. Semantic analysis: validates declarations and types.
4. IR generation and optimization.
5. Bytecode generation.
6. Runtime/VM execution.

QLT exposes commands for inspecting and invoking these stages. Runtime limits and bytecode validation are part of the current safety work, but they do not make arbitrary programs risk-free.

## Specification discipline

`spec/GRAMMAR-DECISIONS.md` separates confirmed rules from rules that are not yet verified. This overview intentionally does not promote unverified items to language guarantees. When the implementation and specification disagree, record and resolve the discrepancy rather than silently changing the language.
