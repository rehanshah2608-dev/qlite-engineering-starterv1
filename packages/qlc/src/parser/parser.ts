import type { Token } from "../lexer/token.js";
import type { Program, Statement, Expression } from "../ast/nodes.js";

export class ParseError extends Error {
  constructor(message: string, public readonly token: Token) {
    super(`${message} at ${token.line}:${token.column}`);
    this.name = "ParseError";
  }
}

/**
 * Recursive-descent statement parser with precedence-climbing expressions.
 * This milestone implements the Volume I foundation forms already used by
 * Q-Lite examples: set/const, emit, blocks, if/else, while and expressions.
 */
export class Parser {
  private current = 0;
  private readonly errors: ParseError[] = [];

  constructor(private readonly tokens: Token[]) {}

  parse(): Program {
    const statements: Statement[] = [];
    while (!this.isAtEnd()) {
      const before = this.current;
      try {
        statements.push(this.declaration());
      } catch (error) {
        if (!(error instanceof ParseError)) throw error;
        this.errors.push(error);
        this.synchronize();
      }
      if (this.current === before && !this.isAtEnd()) this.advance();
    }
    if (this.errors.length) {
      throw new AggregateError(this.errors, this.errors.map((e) => e.message).join("\n"));
    }
    return { kind: "Program", location: { line: 1, column: 1 }, statements };
  }

  private declaration(): Statement {
    if (this.matchLexeme("fn")) return this.functionDeclaration(this.previous());
    if (this.matchLexeme("set", "const")) return this.variableDeclaration(this.previous());
    return this.statement();
  }


  private functionDeclaration(keyword: Token): Statement {
    const name = this.consumeKind("Identifier", "Expected a function name after 'fn'.");
    this.consumeLexeme("(", "Expected '(' after function name.");
    const parameters: Array<{ name: Token; typeName: Token }> = [];
    if (!this.checkLexeme(")")) {
      do {
        const parameter = this.consumeKind("Identifier", "Expected parameter name.");
        this.consumeLexeme(":", "Expected ':' after parameter name.");
        const typeName = this.consumeKind("Identifier", "Expected parameter type.");
        parameters.push({ name: parameter, typeName });
      } while (this.matchLexeme(","));
    }
    this.consumeLexeme(")", "Expected ')' after function parameters.");
    this.consumeLexeme("->", "Expected '->' before function return type.");
    const returnType = this.consumeKind("Identifier", "Expected function return type.");
    if (!this.matchLexeme("{")) throw this.error(this.peek(), "Expected function body.");
    const body = this.blockStatement(this.previous()) as import("../ast/nodes.js").BlockStatement;
    return { kind: "FunctionDeclaration", name, parameters, returnType, body, location: this.loc(keyword) };
  }

  private returnStatement(keyword: Token): Statement {
    const expression = this.checkLexeme(";") ? undefined : this.expression();
    this.consumeLexeme(";", "Expected ';' after return statement.");
    return { kind: "ReturnStatement", keyword, ...(expression ? { expression } : {}), location: this.loc(keyword) };
  }

  private variableDeclaration(keyword: Token): Statement {
    const name = this.consumeKind("Identifier", "Expected a variable name.");
    this.consumeLexeme("=", "Expected '=' after variable name.");
    const initializer = this.expression();
    this.consumeLexeme(";", "Expected ';' after variable declaration.");
    return { kind: "VariableDeclaration", declarationKind: keyword.lexeme as "set" | "const", name, initializer, location: this.loc(keyword) };
  }

  private statement(): Statement {
    if (this.matchLexeme("return")) return this.returnStatement(this.previous());
    if (this.matchLexeme("emit")) return this.emitStatement(this.previous());
    if (this.matchLexeme("if")) return this.ifStatement(this.previous());
    if (this.matchLexeme("while")) return this.whileStatement(this.previous());
    if (this.matchLexeme("match")) return this.matchStatement(this.previous());
    if (this.matchLexeme("for")) return this.forStatement(this.previous());
    if (this.matchLexeme("repeat")) return this.repeatStatement(this.previous());
    if (this.matchLexeme("break")) { const k=this.previous(); this.consumeLexeme(";", "Expected ';' after break."); return {kind:"BreakStatement",keyword:k,location:this.loc(k)}; }
    if (this.matchLexeme("continue")) { const k=this.previous(); this.consumeLexeme(";", "Expected ';' after continue."); return {kind:"ContinueStatement",keyword:k,location:this.loc(k)}; }
    if (this.matchLexeme("{")) return this.blockStatement(this.previous());
    return this.expressionStatement();
  }

  private emitStatement(keyword: Token): Statement {
    this.consumeLexeme("(", "Expected '(' after emit.");
    const expression = this.expression();
    this.consumeLexeme(")", "Expected ')' after emitted expression.");
    this.consumeLexeme(";", "Expected ';' after emit statement.");
    return { kind: "EmitStatement", expression, location: this.loc(keyword) };
  }

  private ifStatement(keyword: Token): Statement {
    this.consumeLexeme("(", "Expected '(' after if.");
    const condition = this.expression();
    this.consumeLexeme(")", "Expected ')' after condition.");
    const thenBranch = this.statement();
    const elseBranch = this.matchLexeme("else") ? this.statement() : undefined;
    return { kind: "IfStatement", condition, thenBranch, ...(elseBranch ? { elseBranch } : {}), location: this.loc(keyword) };
  }

  private whileStatement(keyword: Token): Statement {
    this.consumeLexeme("(", "Expected '(' after while.");
    const condition = this.expression();
    this.consumeLexeme(")", "Expected ')' after condition.");
    const body = this.statement();
    return { kind: "WhileStatement", condition, body, location: this.loc(keyword) };
  }

  private matchStatement(keyword: Token): Statement {
    this.consumeLexeme("(", "Expected '(' after match.");
    const expression = this.expression();
    this.consumeLexeme(")", "Expected ')' after match expression.");
    this.consumeLexeme("{", "Expected '{' before match cases.");
    const cases: import("../ast/nodes.js").MatchCase[] = [];
    let defaultBranch: import("../ast/nodes.js").BlockStatement | undefined;
    while (!this.checkLexeme("}") && !this.isAtEnd()) {
      if (this.matchLexeme("case")) {
        const caseToken = this.previous();
        let pattern: import("../ast/nodes.js").MatchPattern;
        if (this.matchLexeme("_")) pattern = { kind: "WildcardMatchPattern" };
        else if (this.checkKind("Identifier")) {
          const name = this.advance(); pattern = { kind: "BindingMatchPattern", name };
        } else {
          const first = this.literalPattern();
          if (this.matchLexeme("..")) {
            const end = this.literalPattern();
            pattern = { kind: "RangeMatchPattern", start: first, end };
          } else if (this.matchLexeme("|")) {
            const values = [first, this.literalPattern()];
            while (this.matchLexeme("|")) values.push(this.literalPattern());
            pattern = { kind: "MultipleMatchPattern", values };
          } else pattern = { kind: "LiteralMatchPattern", value: first };
        }
        const guard = this.matchLexeme("when") ? (this.consumeLexeme("(", "Expected '(' after when."), (() => { const e=this.expression(); this.consumeLexeme(")", "Expected ')' after guard."); return e; })()) : undefined;
        this.consumeLexeme("{", "Expected '{' for case body.");
        const body = this.blockStatement(this.previous()) as import("../ast/nodes.js").BlockStatement;
        cases.push({ pattern, ...(guard ? { guard } : {}), body, location: this.loc(caseToken) });
      } else if (this.matchLexeme("default")) {
        const token = this.previous();
        if (defaultBranch) throw this.error(token, "Only one default branch is allowed.");
        this.consumeLexeme("{", "Expected '{' for default body.");
        defaultBranch = this.blockStatement(this.previous()) as import("../ast/nodes.js").BlockStatement;
      } else throw this.error(this.peek(), "Expected 'case' or 'default' in match body.");
    }
    this.consumeLexeme("}", "Expected '}' after match body.");
    return { kind: "MatchStatement", expression, cases, ...(defaultBranch ? { defaultBranch } : {}), location: this.loc(keyword) };
  }
  private literalPattern(): import("../ast/nodes.js").LiteralExpression {
    const expression = this.prefix();
    if (expression.kind !== "LiteralExpression") throw this.error(this.previous(), "Match patterns must be literal values or identifiers.");
    return expression;
  }

  private forStatement(keyword: Token): Statement {
    this.consumeLexeme("(", "Expected '(' after for.");
    let initializer: import("../ast/nodes.js").VariableDeclaration | import("../ast/nodes.js").AssignmentStatement | undefined;
    if (!this.checkLexeme(";")) {
      if (this.matchLexeme("set")) {
        const k=this.previous(), name=this.consumeKind("Identifier", "Expected loop variable." );
        this.consumeLexeme("=", "Expected '=' after loop variable.");
        const value=this.expression();
        initializer={kind:"VariableDeclaration",declarationKind:"set",name,initializer:value,location:this.loc(k)};
      } else initializer=this.assignment(false);
    }
    this.consumeLexeme(";", "Expected ';' after for initializer.");
    const condition=this.checkLexeme(";")?undefined:this.expression();
    this.consumeLexeme(";", "Expected ';' after for condition.");
    const update=this.checkLexeme(")")?undefined:this.assignment(false);
    this.consumeLexeme(")", "Expected ')' after for clauses.");
    const body=this.statement();
    return {kind:"ForStatement",initializer,condition,update,body,location:this.loc(keyword)};
  }
  private repeatStatement(keyword: Token): Statement {
    const body=this.statement();
    this.consumeLexeme("until", "Expected 'until' after repeat body.");
    this.consumeLexeme("(", "Expected '(' after until.");
    const condition=this.expression();
    this.consumeLexeme(")", "Expected ')' after repeat condition.");
    this.consumeLexeme(";", "Expected ';' after repeat-until loop.");
    return {kind:"RepeatStatement",body,condition,location:this.loc(keyword)};
  }
  private assignment(semicolon=true): import("../ast/nodes.js").AssignmentStatement {
    const name=this.consumeKind("Identifier", "Expected variable name in assignment.");
    this.consumeLexeme("=", "Expected '=' in assignment.");
    const value=this.expression();
    if(semicolon) this.consumeLexeme(";", "Expected ';' after assignment.");
    return {kind:"AssignmentStatement",name,value,location:this.loc(name)};
  }
  private blockStatement(open: Token): Statement {
    const statements: Statement[] = [];
    while (!this.checkLexeme("}") && !this.isAtEnd()) statements.push(this.declaration());
    this.consumeLexeme("}", "Expected '}' after block.");
    return { kind: "BlockStatement", statements, location: this.loc(open) };
  }

  private expressionStatement(): Statement {
    if (this.checkKind("Identifier") && this.tokens[this.current + 1]?.lexeme === "=") return this.assignment(true);
    const expression = this.expression();
    const start = this.tokens[Math.max(0, this.current - 1)] ?? this.peek();
    this.consumeLexeme(";", "Expected ';' after expression.");
    return { kind: "ExpressionStatement", expression, location: this.loc(start) };
  }

  private expression(): Expression { return this.parsePrecedence(1); }

  private parsePrecedence(minPrecedence: number): Expression {
    let left = this.prefix();
    while (true) {
      if (this.checkLexeme("(")) {
        left = this.finishCall(left);
        continue;
      }
      const op = this.peek();
      const precedence = this.precedence(op.lexeme);
      if (precedence < minPrecedence) break;
      this.advance();
      const right = this.parsePrecedence(precedence + (op.lexeme === "**" ? 0 : 1));
      left = { kind: "BinaryExpression", left, operator: op, right, location: this.loc(op) };
    }
    return left;
  }

  private prefix(): Expression {
    if (this.matchLexeme("!", "-", "not")) {
      const operator = this.previous();
      return { kind: "UnaryExpression", operator, right: this.parsePrecedence(8), location: this.loc(operator) };
    }
    if (this.matchLexeme("(")) {
      const open = this.previous();
      const expression = this.expression();
      this.consumeLexeme(")", "Expected ')' after expression.");
      return { kind: "GroupingExpression", expression, location: this.loc(open) };
    }
    if (this.matchKind("Number")) {
      const token = this.previous();
      return { kind: "LiteralExpression", value: Number(token.lexeme), raw: token.lexeme, location: this.loc(token) };
    }
    if (this.matchKind("String")) {
      const token = this.previous();
      const raw = token.lexeme;
      return { kind: "LiteralExpression", value: this.decodeString(raw), raw, location: this.loc(token) };
    }
    if (this.matchLexeme("true", "false", "null")) {
      const token = this.previous();
      const value = token.lexeme === "true" ? true : token.lexeme === "false" ? false : null;
      return { kind: "LiteralExpression", value, raw: token.lexeme, location: this.loc(token) };
    }
    if (this.matchKind("Identifier")) {
      const token = this.previous();
      return { kind: "IdentifierExpression", name: token, location: this.loc(token) };
    }
    throw this.error(this.peek(), "Expected an expression.");
  }

  private finishCall(callee: Expression): Expression {
    const open = this.advance();
    const args: Expression[] = [];
    if (!this.checkLexeme(")")) {
      do { args.push(this.expression()); } while (this.matchLexeme(","));
    }
    this.consumeLexeme(")", "Expected ')' after arguments.");
    return { kind: "CallExpression", callee, args, location: this.loc(open) };
  }

  private precedence(op: string): number {
    switch (op) {
      case "or": case "||": return 1;
      case "and": case "&&": return 2;
      case "==": case "!=": return 3;
      case ">": case ">=": case "<": case "<=": return 4;
      case "+": case "-": return 5;
      case "*": case "/": case "%": return 6;
      case "**": return 7;
      default: return 0;
    }
  }

  private decodeString(raw: string): string {
    const body = raw.slice(1, -1);
    return body.replace(/\\(["'\\nrt])/g, (_match, char: string) => {
      const map: Record<string, string> = { n: "\n", r: "\r", t: "\t" };
      return map[char] ?? char;
    });
  }

  private synchronize(): void {
    if (!this.isAtEnd()) this.advance();
    while (!this.isAtEnd()) {
      if (this.previous().lexeme === ";") return;
      if (["fn", "return", "set", "const", "emit", "if", "while", "for", "repeat", "match", "break", "continue", "}"].includes(this.peek().lexeme)) return;
      this.advance();
    }
  }

  private consumeKind(kind: Token["kind"], message: string): Token {
    if (this.checkKind(kind)) return this.advance();
    throw this.error(this.peek(), message);
  }
  private consumeLexeme(lexeme: string, message: string): Token {
    if (this.checkLexeme(lexeme)) return this.advance();
    throw this.error(this.peek(), message);
  }
  private matchKind(kind: Token["kind"]): boolean { if (!this.checkKind(kind)) return false; this.advance(); return true; }
  private matchLexeme(...lexemes: string[]): boolean {
    if (!lexemes.some((x) => this.checkLexeme(x))) return false;
    this.advance(); return true;
  }
  private checkKind(kind: Token["kind"]): boolean { return this.peek().kind === kind; }
  private checkLexeme(lexeme: string): boolean { return this.peek().lexeme === lexeme; }
  private advance(): Token { if (!this.isAtEnd()) this.current++; return this.previous(); }
  private isAtEnd(): boolean { return this.peek().kind === "EOF"; }
  private peek(): Token { return this.tokens[this.current] ?? this.tokens[this.tokens.length - 1]!; }
  private previous(): Token { return this.tokens[Math.max(0, this.current - 1)]!; }
  private loc(token: Token) { return { line: token.line, column: token.column }; }
  private error(token: Token, message: string): ParseError { return new ParseError(message, token); }
}
