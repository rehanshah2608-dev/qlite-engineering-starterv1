Q-Lite Milestone 02: QLT Lexer Integration

This patch connects the existing QLC hand-written lexer to the QLT terminal.
It adds:
- `qlite tokens <file.ql>` to print token kind, lexeme, line and column.
- `--no-comments` to hide comment tokens from the displayed stream only.
- A workspace dependency from QLT to QLC.
- A small integration test.

Apply from the root of qlite-engineering-starter:
  unzip -o ~/storage/downloads/qlite-lexer-integration-02.zip -d .
  npm install
  npm test
  npm run typecheck

Try it:
  mkdir -p examples
  cat > examples/hello.ql <<'QLITE'
set score = 95;
emit(score);
QLITE
  npm run dev --workspace @qlite/qlt -- tokens examples/hello.ql

Optional:
  npm run dev --workspace @qlite/qlt -- tokens examples/hello.ql --no-comments

This milestone tokenizes source files. It does not parse or execute Q-Lite programs.
