# QLC Lexer Milestone 01

This milestone adds a hand-written, single-pass lexer based on the tokenization
pipeline and token categories shown in Q-Lite Volume II, RFC-0018, page 32.

## Scope

- Keywords and identifiers
- Integer and decimal numeric literals
- Single- and double-quoted strings (source spelling is preserved)
- Operators, delimiters, and punctuation
- `//` and `/* ... */` comments
- 1-based line and column tracking
- Explicit EOF token and lexical diagnostics

The lexer deliberately does not validate grammar. It preserves documented
spellings from Volume I and Volume II where examples differ. It does not decide
whether `&&`/`||` replace Volume I's `and`/`or`, or whether a particular keyword
is valid in a given language version. Those decisions belong to the language
specification and parser stages.

## Use

```ts
import { tokenize } from "@qlite/qlc/lexer";

const tokens = tokenize('set score = 95; emit(score);');
```

The current workspace does not yet define package export maps, so within this
repository import from `./lexer/index.js` (or the corresponding relative path).

## Tests

```bash
npm test --workspace @qlite/qlc
```
