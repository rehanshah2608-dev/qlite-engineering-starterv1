# QLT Terminal Expansion (Milestone 10)

QLT adds an interactive REPL with persistent session variables. Start it with `qlite repl` (or `npm run dev --workspace @qlite/qlt -- repl`).

REPL commands: `.help`, `.vars`, `.reset`, `.clear`, `.exit` and `.quit`. Enter complete Q-Lite statements such as `set score = 40;` and `emit(score + 2);`.

The REPL compiles each entered statement through Lexer, Parser, IR generation, optimization, bytecode generation, and QLRE execution. Runtime variable values persist between REPL statements. Semantic analysis remains a file-level command (`qlite check <file.ql>`); REPL identifiers are validated by runtime lookup for this milestone.

This milestone does not implement multiline editor input, function declarations, async scheduling, project scaffolding, debugger commands, or OS shell integration.
