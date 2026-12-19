import { LexerError, type Token, type TokenKind } from "./token.js";

/**
 * Q-Lite hand-written lexer.
 *
 * The lexer recognizes lexical units, not grammatical validity. In particular,
 * it preserves both Volume I and Volume II spellings where the documents show
 * different forms; the parser/specification layer will decide their meaning.
 */

// Core keywords shown across Volume I and Volume II examples/RFCs.
// Keep this list centralized so the language designer can extend it explicitly.
const KEYWORDS = new Set([
  // Volume I foundation syntax
  "set", "const", "emit", "if", "else", "match", "case", "default",
  "repeat", "while", "for", "break", "continue", "and", "or", "not",
  "true", "false", "null",
  // Volume II implementation and language-feature examples
  "fn", "async", "await", "task", "spawn", "join", "select", "struct",
  "trait", "impl", "type", "enum", "return", "let", "when", "otherwise",
  "use", "import", "as", "in", "dyn", "extern",
]);

// Longest-first matching is essential for operators such as **= and ->.
const OPERATORS = [
  "==", "!=", ">=", "<=", "+=", "-=", "*=", "/=", "%=",
  "**", "&&", "||", "->", "=>", "::", "..",
  "+", "-", "*", "/", "%", "=", ">", "<", "|",
];

const DELIMITERS = new Set(["(", ")", "{", "}", "[", "]"]);
const PUNCTUATION = new Set([";", ",", ":", "."]);

export class Lexer {
  private source: string;
  private start = 0;
  private current = 0;
  private line = 1;
  private column = 1;
  private tokenLine = 1;
  private tokenColumn = 1;
  private tokens: Token[] = [];

  constructor(source: string) {
    this.source = source;
  }

  scanTokens(): Token[] {
    while (!this.isAtEnd()) {
      this.start = this.current;
      this.tokenLine = this.line;
      this.tokenColumn = this.column;
      this.scanToken();
    }

    this.tokens.push({
      kind: "EOF",
      lexeme: "",
      line: this.line,
      column: this.column,
    });
    return this.tokens;
  }

  private scanToken(): void {
    const char = this.advance();

    if (this.isWhitespace(char)) return;

    if (this.isAlpha(char)) {
      this.identifier();
      return;
    }

    if (this.isDigit(char)) {
      this.number();
      return;
    }

    if (char === '"' || char === "'") {
      this.string(char);
      return;
    }

    if (char === "/" && this.match("/")) {
      this.lineComment();
      return;
    }

    if (char === "/" && this.match("*")) {
      this.blockComment();
      return;
    }

    // Match the longest known operator beginning at the current token start.
    const operator = OPERATORS.find((candidate) =>
      this.source.startsWith(candidate, this.start),
    );
    if (operator) {
      while (this.current < this.start + operator.length) this.advance();
      this.addToken("Operator");
      return;
    }

    if (DELIMITERS.has(char)) {
      this.addToken("Delimiter");
      return;
    }

    if (PUNCTUATION.has(char)) {
      this.addToken("Punctuation");
      return;
    }

    throw new LexerError(`Unexpected character ${JSON.stringify(char)}`, this.tokenLine, this.tokenColumn);
  }

  private identifier(): void {
    while (this.isAlphaNumeric(this.peek())) this.advance();
    const lexeme = this.source.slice(this.start, this.current);
    const kind: TokenKind = KEYWORDS.has(lexeme) ? "Keyword" : "Identifier";
    this.addToken(kind);
  }

  private number(): void {
    while (this.isDigit(this.peek())) this.advance();

    // A decimal point belongs to a number only when followed by a digit.
    // This keeps the Volume II range token `..` distinct from a decimal point.
    if (this.peek() === "." && this.isDigit(this.peekNext())) {
      this.advance();
      while (this.isDigit(this.peek())) this.advance();
    }

    this.addToken("Number");
  }

  private string(quote: string): void {
    while (!this.isAtEnd()) {
      const char = this.peek();
      if (char === quote) {
        this.advance();
        this.addToken("String");
        return;
      }
      if (char === "\\") {
        // Preserve escape sequences verbatim. Their semantic rules belong to
        // the language specification/parser stage, not this tokenizer.
        this.advance();
        if (!this.isAtEnd()) this.advance();
        continue;
      }
      if (char === "\n" || char === "\r") {
        throw new LexerError("Unterminated string literal", this.tokenLine, this.tokenColumn);
      }
      this.advance();
    }
    throw new LexerError("Unterminated string literal", this.tokenLine, this.tokenColumn);
  }

  private lineComment(): void {
    while (!this.isAtEnd() && this.peek() !== "\n" && this.peek() !== "\r") {
      this.advance();
    }
    this.addToken("Comment");
  }

  private blockComment(): void {
    while (!this.isAtEnd()) {
      if (this.peek() === "*" && this.peekNext() === "/") {
        this.advance();
        this.advance();
        this.addToken("Comment");
        return;
      }
      this.advance();
    }
    throw new LexerError("Unterminated block comment", this.tokenLine, this.tokenColumn);
  }

  private addToken(kind: TokenKind): void {
    this.tokens.push({
      kind,
      lexeme: this.source.slice(this.start, this.current),
      line: this.tokenLine,
      column: this.tokenColumn,
    });
  }

  private advance(): string {
    const char = this.source[this.current++] ?? "";
    if (char === "\n") {
      this.line += 1;
      this.column = 1;
    } else if (char === "\r") {
      // Treat CRLF as one line break. The following LF will reset the column.
      this.column = 1;
    } else {
      this.column += 1;
    }
    return char;
  }

  private match(expected: string): boolean {
    if (this.isAtEnd() || this.source[this.current] !== expected) return false;
    this.advance();
    return true;
  }

  private peek(): string {
    return this.source[this.current] ?? "\0";
  }

  private peekNext(): string {
    return this.source[this.current + 1] ?? "\0";
  }

  private isAtEnd(): boolean {
    return this.current >= this.source.length;
  }

  private isWhitespace(char: string): boolean {
    return char === " " || char === "\t" || char === "\n" || char === "\r";
  }

  private isDigit(char: string): boolean {
    return char >= "0" && char <= "9";
  }

  private isAlpha(char: string): boolean {
    return (char >= "a" && char <= "z") || (char >= "A" && char <= "Z") || char === "_";
  }

  private isAlphaNumeric(char: string): boolean {
    return this.isAlpha(char) || this.isDigit(char);
  }
}

export function tokenize(source: string): Token[] {
  return new Lexer(source).scanTokens();
}

export { KEYWORDS as QLITE_KEYWORDS };
