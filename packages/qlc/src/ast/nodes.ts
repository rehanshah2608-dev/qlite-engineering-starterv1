import type { Token } from "../lexer/token.js";

export interface SourceLocation { line: number; column: number; }
export interface NodeBase { kind: string; location: SourceLocation; }

export interface Program extends NodeBase { kind: "Program"; statements: Statement[]; }
export type Statement = VariableDeclaration | EmitStatement | ExpressionStatement | BlockStatement | IfStatement | WhileStatement | FunctionDeclaration | ReturnStatement | ForStatement | RepeatStatement | BreakStatement | ContinueStatement | AssignmentStatement | MatchStatement;
export interface FunctionParameter { name: Token; typeName: Token; }
export interface FunctionDeclaration extends NodeBase { kind: "FunctionDeclaration"; name: Token; parameters: FunctionParameter[]; returnType: Token; body: BlockStatement; }
export interface ReturnStatement extends NodeBase { kind: "ReturnStatement"; keyword: Token; expression?: Expression; }
export interface VariableDeclaration extends NodeBase {
  kind: "VariableDeclaration"; declarationKind: "set" | "const"; name: Token; initializer: Expression;
}
export interface EmitStatement extends NodeBase { kind: "EmitStatement"; expression: Expression; }
export interface ExpressionStatement extends NodeBase { kind: "ExpressionStatement"; expression: Expression; }
export interface BlockStatement extends NodeBase { kind: "BlockStatement"; statements: Statement[]; }
export interface IfStatement extends NodeBase { kind: "IfStatement"; condition: Expression; thenBranch: Statement; elseBranch?: Statement; }
export interface WhileStatement extends NodeBase { kind: "WhileStatement"; condition: Expression; body: Statement; }
export interface ForStatement extends NodeBase { kind: "ForStatement"; initializer?: VariableDeclaration | AssignmentStatement; condition?: Expression; update?: AssignmentStatement; body: Statement; }
export interface RepeatStatement extends NodeBase { kind: "RepeatStatement"; body: Statement; condition: Expression; }
export interface BreakStatement extends NodeBase { kind: "BreakStatement"; keyword: Token; }
export interface ContinueStatement extends NodeBase { kind: "ContinueStatement"; keyword: Token; }
export interface AssignmentStatement extends NodeBase { kind: "AssignmentStatement"; name: Token; value: Expression; }
export type MatchPattern = LiteralMatchPattern | MultipleMatchPattern | RangeMatchPattern | BindingMatchPattern | WildcardMatchPattern;
export interface LiteralMatchPattern { kind: "LiteralMatchPattern"; value: LiteralExpression; }
export interface MultipleMatchPattern { kind: "MultipleMatchPattern"; values: LiteralExpression[]; }
export interface RangeMatchPattern { kind: "RangeMatchPattern"; start: LiteralExpression; end: LiteralExpression; }
export interface BindingMatchPattern { kind: "BindingMatchPattern"; name: Token; }
export interface WildcardMatchPattern { kind: "WildcardMatchPattern"; }
export interface MatchCase { pattern: MatchPattern; guard?: Expression; body: BlockStatement; location: SourceLocation; }
export interface MatchStatement extends NodeBase { kind: "MatchStatement"; expression: Expression; cases: MatchCase[]; defaultBranch?: BlockStatement; }

export type Expression = LiteralExpression | IdentifierExpression | UnaryExpression | BinaryExpression | GroupingExpression | CallExpression;
export interface LiteralExpression extends NodeBase { kind: "LiteralExpression"; value: string | number | boolean | null; raw: string; }
export interface IdentifierExpression extends NodeBase { kind: "IdentifierExpression"; name: Token; }
export interface UnaryExpression extends NodeBase { kind: "UnaryExpression"; operator: Token; right: Expression; }
export interface BinaryExpression extends NodeBase { kind: "BinaryExpression"; left: Expression; operator: Token; right: Expression; }
export interface GroupingExpression extends NodeBase { kind: "GroupingExpression"; expression: Expression; }
export interface CallExpression extends NodeBase { kind: "CallExpression"; callee: Expression; args: Expression[]; }
