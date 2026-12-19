# QLT command-line reference

QLT is the Q-Lite Terminal interface in `packages/qlt`.

## Run through the workspace

From the repository root, use npm workspace commands:

```bash
npm run dev --workspace @qlite/qlt -- <command>
```

## Commands

| Command | Purpose |
|---|---|
| `--help` or `help` | Show command usage |
| `--version` | Print the Q-Lite development version |
| `repl` | Start the interactive session |
| `tokens <file.ql>` | Print tokens; `--no-comments` hides comment tokens |
| `parse <file.ql>` | Parse a source file and print its AST |
| `check <file.ql>` | Run semantic analysis and show symbols |
| `ir <file.ql>` | Generate and print intermediate representation |
| `optimize <file.ql>` | Show IR before and after optimization |
| `bytecode <file.ql>` | Generate and print bytecode |
| `run <file.ql>` | Execute the optimized program in the VM |
| `qpm <subcommand>` | Run a QPM package-management command |

## Examples

```bash
npm run dev --workspace @qlite/qlt -- tokens examples/hello.ql
npm run dev --workspace @qlite/qlt -- parse examples/functions.ql
npm run dev --workspace @qlite/qlt -- check examples/functions.ql
npm run dev --workspace @qlite/qlt -- optimize examples/advanced-loops.ql
npm run dev --workspace @qlite/qlt -- bytecode examples/hello.ql
npm run dev --workspace @qlite/qlt -- run examples/match-patterns.ql
```

## REPL commands

Inside the REPL:

- `.help` displays REPL commands.
- `.vars` displays current variables.
- `.reset` resets the session runtime.
- `.clear` prints spacing to visually clear the terminal.
- `.exit` or `.quit` closes the REPL.

## QPM

QPM currently supports local-registry workflows:

```bash
npm run dev --workspace @qlite/qlt -- qpm help
npm run dev --workspace @qlite/qlt -- qpm init
npm run dev --workspace @qlite/qlt -- qpm search <name>
npm run dev --workspace @qlite/qlt -- qpm add <name> [version-range]
npm run dev --workspace @qlite/qlt -- qpm install
npm run dev --workspace @qlite/qlt -- qpm list
npm run dev --workspace @qlite/qlt -- qpm remove <name>
```

The registry is local to the current QPM implementation. These commands do not imply connectivity to the public npm registry.
