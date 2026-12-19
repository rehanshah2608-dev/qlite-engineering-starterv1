/** Token categories used by the Q-Lite lexer (Volume II, RFC-0018). */
export type TokenKind =
  | "Keyword"
  | "Identifier"
  | "Number"
  | "String"
  | "Operator"
  | "Delimiter"
  | "Punctuation"
  | "Comment"
  | "EOF";

export interface Token {
  kind: TokenKind;
  lexeme: string;
  /** 1-based source line. */
  line: number;
  /** 1-based source column. */
  column: number;
}

export class LexerError extends Error {
  constructor(
    message: string,
    public readonly line: number,
    public readonly column: number,
  ) {
    super(`${message} at ${line}:${column}`);
    this.name = "LexerError";
  }
}
