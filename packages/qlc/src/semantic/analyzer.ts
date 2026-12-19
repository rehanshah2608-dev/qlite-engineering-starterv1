import type { Program, Statement, Expression, VariableDeclaration, FunctionDeclaration } from "../ast/nodes.js";
import { SymbolTable, type QLiteType } from "./symbol-table.js";
import type { SemanticDiagnostic } from "./diagnostic.js";
export interface SemanticResult { valid: boolean; diagnostics: SemanticDiagnostic[]; symbols: ReturnType<SymbolTable["snapshot"]>; }

type BuiltinType = "string" | "bool" | "number" | "any";
interface BuiltinSignature { minArgs: number; maxArgs: number; args: BuiltinType[]; returnType: QLiteType; }
const NUM: BuiltinType = "number";
const STR: BuiltinType = "string";
const BUILTIN_SIGNATURES: Record<string, BuiltinSignature> = {
  abs: { minArgs: 1, maxArgs: 1, args: [NUM], returnType: "float" },
  sqrt: { minArgs: 1, maxArgs: 1, args: [NUM], returnType: "float" },
  floor: { minArgs: 1, maxArgs: 1, args: [NUM], returnType: "int" },
  ceil: { minArgs: 1, maxArgs: 1, args: [NUM], returnType: "int" },
  round: { minArgs: 1, maxArgs: 1, args: [NUM], returnType: "int" },
  min: { minArgs: 1, maxArgs: 32, args: [NUM], returnType: "float" },
  max: { minArgs: 1, maxArgs: 32, args: [NUM], returnType: "float" },
  pow: { minArgs: 2, maxArgs: 2, args: [NUM, NUM], returnType: "float" },
  len: { minArgs: 1, maxArgs: 1, args: [STR], returnType: "int" },
  upper: { minArgs: 1, maxArgs: 1, args: [STR], returnType: "string" },
  lower: { minArgs: 1, maxArgs: 1, args: [STR], returnType: "string" },
  trim: { minArgs: 1, maxArgs: 1, args: [STR], returnType: "string" },
  contains: { minArgs: 2, maxArgs: 2, args: [STR, STR], returnType: "bool" },
  startsWith: { minArgs: 2, maxArgs: 2, args: [STR, STR], returnType: "bool" },
  endsWith: { minArgs: 2, maxArgs: 2, args: [STR, STR], returnType: "bool" },
  substring: { minArgs: 2, maxArgs: 3, args: [STR, NUM, NUM], returnType: "string" },
  replace: { minArgs: 3, maxArgs: 3, args: [STR, STR, STR], returnType: "string" },
};

interface FunctionSignature { parameters: QLiteType[]; returnType: QLiteType; declaration: FunctionDeclaration; }
export class SemanticAnalyzer {
  private readonly functions = new Map<string, FunctionSignature>();
  private currentReturnType: QLiteType | undefined;
  private loopDepth = 0;
  private readonly symbols = new SymbolTable();
  private readonly diagnostics: SemanticDiagnostic[] = [];
  analyze(program: Program): SemanticResult {
    for (const statement of program.statements) {
      if (statement.kind === "FunctionDeclaration") {
        const name = statement.name.lexeme;
        if (this.functions.has(name) || BUILTIN_SIGNATURES[name]) {
          this.report("S001", `Duplicate or reserved function name '${name}'.`, statement.name.line, statement.name.column);
          continue;
        }
        this.functions.set(name, {
          parameters: statement.parameters.map((p) => this.typeFromName(p.typeName.lexeme)),
          returnType: this.typeFromName(statement.returnType.lexeme),
          declaration: statement,
        });
      }
    }
    this.visitStatements(program.statements);
    return { valid: this.diagnostics.length === 0, diagnostics: [...this.diagnostics], symbols: this.symbols.snapshot() };
  }
  private visitStatements(statements: Statement[]): void { for (const statement of statements) this.visitStatement(statement); }
  private visitStatement(statement: Statement): void {
    switch (statement.kind) {
      case "VariableDeclaration": this.visitVariableDeclaration(statement); return;
      case "AssignmentStatement": {
        const symbol=this.symbols.resolve(statement.name.lexeme);
        const actual=this.inferExpression(statement.value);
        if(!symbol) this.report("S002", `Undeclared variable '${statement.name.lexeme}'.`, statement.name.line, statement.name.column);
        else if(symbol.kind === "constant") this.report("S001", `Cannot assign to constant '${statement.name.lexeme}'.`, statement.name.line, statement.name.column);
        else this.checkReturnType(actual,symbol.type,statement.name);
        return;
      }
      case "BreakStatement": case "ContinueStatement":
        if(this.loopDepth===0) this.report("S008", `${statement.kind === "BreakStatement" ? "break" : "continue"} is only valid inside a loop.`, statement.keyword.line, statement.keyword.column);
        return;
      case "ForStatement":
        this.withScope(()=>{ if(statement.initializer)this.visitStatement(statement.initializer); if(statement.condition)this.requireBooleanCondition(this.inferExpression(statement.condition),statement.condition); this.loopDepth++; this.visitStatement(statement.body); this.loopDepth--; if(statement.update)this.visitStatement(statement.update); });
        return;
      case "RepeatStatement":
        this.loopDepth++; this.withScope(()=>this.visitStatement(statement.body)); this.loopDepth--;
        this.requireBooleanCondition(this.inferExpression(statement.condition),statement.condition); return;
      case "MatchStatement": {
        const subjectType=this.inferExpression(statement.expression);
        for(const c of statement.cases){this.withScope(()=>{
          const patterns=c.pattern.kind==="MultipleMatchPattern"?c.pattern.values:c.pattern.kind==="LiteralMatchPattern"?[c.pattern.value]:c.pattern.kind==="RangeMatchPattern"?[c.pattern.start,c.pattern.end]:[];
          for(const p of patterns){const pt=this.inferExpression(p); if(subjectType!=="unknown"&&pt!=="unknown"&&pt!=="any"&&subjectType!=="any"&&pt!==subjectType&&!(this.isNumeric(pt)&&this.isNumeric(subjectType)))this.report("S003",`Match pattern type ${pt} is incompatible with ${subjectType}.`,p.location.line,p.location.column);}
          if(c.pattern.kind==="RangeMatchPattern"&&(!this.isNumeric(this.inferExpression(c.pattern.start))||!this.isNumeric(this.inferExpression(c.pattern.end))))this.report("S003","Match ranges require numeric bounds.",c.location.line,c.location.column);
          if(c.pattern.kind==="BindingMatchPattern"){const d=this.symbols.declare({name:c.pattern.name.lexeme,kind:"variable",type:subjectType,declaration:c.pattern.name});if(!d.ok)this.report("S001",`Duplicate match binding '${c.pattern.name.lexeme}'.`,c.pattern.name.line,c.pattern.name.column);}
          if(c.guard)this.requireBooleanCondition(this.inferExpression(c.guard),c.guard);
          this.visitStatements(c.body.statements);
        });}
        if(statement.defaultBranch)this.withScope(()=>this.visitStatements(statement.defaultBranch!.statements));
        return;
      }
      case "FunctionDeclaration": this.visitFunctionDeclaration(statement); return;
      case "ReturnStatement": {
        if (!this.currentReturnType) {
          this.report("S005", "return is only valid inside a function.", statement.keyword.line, statement.keyword.column);
          return;
        }
        const actual = statement.expression ? this.inferExpression(statement.expression) : "unit";
        this.checkReturnType(actual, this.currentReturnType, statement.keyword);
        return;
      }
      case "EmitStatement": case "ExpressionStatement": this.inferExpression(statement.expression); return;
      case "BlockStatement": this.withScope(() => this.visitStatements(statement.statements)); return;
      case "IfStatement": {
        this.requireBooleanCondition(this.inferExpression(statement.condition), statement.condition);
        this.withScope(() => this.visitStatement(statement.thenBranch));
        if (statement.elseBranch) this.withScope(() => this.visitStatement(statement.elseBranch!));
        return;
      }
      case "WhileStatement":
        this.requireBooleanCondition(this.inferExpression(statement.condition), statement.condition);
        this.loopDepth++; this.withScope(() => this.visitStatement(statement.body)); this.loopDepth--;
        return;
    }
  }
  private visitFunctionDeclaration(statement: FunctionDeclaration): void {
    const signature = this.functions.get(statement.name.lexeme);
    if (!signature || signature.declaration !== statement) return;
    const previousReturn = this.currentReturnType;
    this.currentReturnType = signature.returnType;
    this.withScope(() => {
      statement.parameters.forEach((parameter, index) => {
        const type = signature.parameters[index] ?? "unknown";
        const declared = this.symbols.declare({ name: parameter.name.lexeme, kind: "variable", type, declaration: parameter.name });
        if (!declared.ok) this.report("S001", `Duplicate parameter '${parameter.name.lexeme}'.`, parameter.name.line, parameter.name.column);
      });
      this.visitStatements(statement.body.statements);
    });
    this.currentReturnType = previousReturn;
  }

  private typeFromName(name: string): QLiteType {
    if (["int", "float", "bool", "char", "string", "any", "unit"].includes(name)) return name as QLiteType;
    this.report("S006", `Unknown type '${name}'.`, 1, 1);
    return "unknown";
  }

  private checkReturnType(actual: QLiteType, expected: QLiteType, token: { line: number; column: number }): void {
    const compatible = actual === expected || actual === "unknown" || actual === "any" || expected === "any" ||
      (this.isNumeric(actual) && this.isNumeric(expected));
    if (!compatible) this.report("S007", `Function return expects ${expected}, received ${actual}.`, token.line, token.column);
  }

  private visitVariableDeclaration(statement: VariableDeclaration): void {
    const type = this.inferExpression(statement.initializer);
    const result = this.symbols.declare({
      name: statement.name.lexeme,
      kind: statement.declarationKind === "const" ? "constant" : "variable",
      type, declaration: statement.name,
    });
    if (!result.ok) this.report("S001", `Duplicate declaration of '${statement.name.lexeme}' in the same scope.`, statement.name.line, statement.name.column);
  }
  private inferExpression(expression: Expression): QLiteType {
    switch (expression.kind) {
      case "LiteralExpression":
        if (typeof expression.value === "number") return Number.isInteger(expression.value) ? "int" : "float";
        if (typeof expression.value === "string") return "string";
        if (typeof expression.value === "boolean") return "bool";
        return "any";
      case "IdentifierExpression": {
        const symbol = this.symbols.resolve(expression.name.lexeme);
        if (!symbol) {
          this.report("S002", `Undeclared variable '${expression.name.lexeme}'.`, expression.name.line, expression.name.column);
          return "unknown";
        }
        return symbol.type;
      }
      case "GroupingExpression": return this.inferExpression(expression.expression);
      case "UnaryExpression": {
        const operand = this.inferExpression(expression.right);
        if (expression.operator.lexeme === "not" || expression.operator.lexeme === "!") {
          if (operand !== "bool" && operand !== "unknown" && operand !== "any") this.typeError(`Unary '${expression.operator.lexeme}' expects bool, received ${operand}.`, expression.operator);
          return "bool";
        }
        if (!this.isNumeric(operand) && operand !== "unknown" && operand !== "any") this.typeError(`Unary '${expression.operator.lexeme}' expects a numeric value, received ${operand}.`, expression.operator);
        return operand;
      }
      case "BinaryExpression": return this.inferBinary(expression);
      case "CallExpression": {
        const argumentTypes = expression.args.map((arg) => this.inferExpression(arg));
        if (expression.callee.kind === "IdentifierExpression") {
          const name = expression.callee.name.lexeme;
          const signature = BUILTIN_SIGNATURES[name];
          if (signature) {
            if (argumentTypes.length < signature.minArgs || argumentTypes.length > signature.maxArgs) {
              this.report("S003", `${name}() expects ${signature.minArgs === signature.maxArgs ? signature.minArgs : `${signature.minArgs} to ${signature.maxArgs}`} argument(s), received ${argumentTypes.length}.`, expression.callee.location.line, expression.callee.location.column);
            }
            signature.args.forEach((expected, index) => {
              const actual = argumentTypes[index];
              if (actual !== undefined && expected !== "any" && actual !== "unknown" && actual !== "any" && actual !== expected && !(expected === "number" && this.isNumeric(actual))) {
                this.report("S003", `${name}() argument ${index + 1} expects ${expected}, received ${actual}.`, expression.args[index]!.location.line, expression.args[index]!.location.column);
              }
            });
            return signature.returnType;
          }
          const userFunction = this.functions.get(name);
          if (userFunction) {
            if (argumentTypes.length !== userFunction.parameters.length) {
              this.report("S003", `${name}() expects ${userFunction.parameters.length} argument(s), received ${argumentTypes.length}.`, expression.callee.location.line, expression.callee.location.column);
            }
            userFunction.parameters.forEach((expected, index) => {
              const actual = argumentTypes[index];
              if (actual !== undefined && actual !== "unknown" && actual !== "any" && expected !== "any" && actual !== expected && !(this.isNumeric(actual) && this.isNumeric(expected))) {
                this.report("S003", `${name}() argument ${index + 1} expects ${expected}, received ${actual}.`, expression.args[index]!.location.line, expression.args[index]!.location.column);
              }
            });
            return userFunction.returnType;
          }
        }
        this.inferExpression(expression.callee);
        return "unknown";
      }
    }
  }
  private inferBinary(expression: Extract<Expression, { kind: "BinaryExpression" }>): QLiteType {
    const left = this.inferExpression(expression.left), right = this.inferExpression(expression.right), op = expression.operator.lexeme;
    if (["and", "or", "&&", "||"].includes(op)) {
      this.checkExpected(left, "bool", "Logical operator", expression.operator);
      this.checkExpected(right, "bool", "Logical operator", expression.operator);
      return "bool";
    }
    if (["+", "-", "*", "/", "%", "**"].includes(op)) {
      if (op === "+" && left === "string" && right === "string") return "string";
      if ((!this.isNumeric(left) && left !== "unknown" && left !== "any") || (!this.isNumeric(right) && right !== "unknown" && right !== "any")) {
        this.typeError(`Operator '${op}' requires compatible numeric operands; received ${left} and ${right}.`, expression.operator);
        return "unknown";
      }
      return left === "float" || right === "float" || op === "/" ? "float" : left === "unknown" || right === "unknown" ? "unknown" : "int";
    }
    if ([">", ">=", "<", "<="].includes(op)) {
      const ok = (this.isNumeric(left) && this.isNumeric(right)) || left === right || left === "unknown" || right === "unknown";
      if (!ok) this.typeError(`Comparison '${op}' cannot compare ${left} with ${right}.`, expression.operator);
      return "bool";
    }
    if (["==", "!="].includes(op)) {
      const ok = left === right || (this.isNumeric(left) && this.isNumeric(right)) || ["unknown", "any"].includes(left) || ["unknown", "any"].includes(right);
      if (!ok) this.typeError(`Equality '${op}' cannot compare ${left} with ${right}.`, expression.operator);
      return "bool";
    }
    return "unknown";
  }
  private requireBooleanCondition(type: QLiteType, expression: Expression): void {
    if (type !== "bool" && type !== "unknown" && type !== "any") this.report("S004", `Condition must be bool, received ${type}.`, expression.location.line, expression.location.column);
  }
  private checkExpected(actual: QLiteType, expected: QLiteType, context: string, token: { line: number; column: number }): void {
    if (actual !== expected && actual !== "unknown" && actual !== "any") this.typeError(`${context} expects ${expected}, received ${actual}.`, token);
  }
  private isNumeric(type: QLiteType): boolean { return type === "int" || type === "float"; }
  private typeError(message: string, token: { line: number; column: number }): void { this.report("S003", message, token.line, token.column); }
  private report(code: SemanticDiagnostic["code"], message: string, line: number, column: number): void {
    this.diagnostics.push({ code, message, line, column, severity: "error" });
  }
  private withScope(callback: () => void): void {
    this.symbols.enterScope();
    try { callback(); } finally { this.symbols.exitScope(); }
  }
}