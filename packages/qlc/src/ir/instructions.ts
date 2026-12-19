import type { SourceLocation } from "../ast/nodes.js";
export type IRInstruction =
 | { op: "const"; result: string; value: string; location: SourceLocation }
 | { op: "load"; result: string; name: string; location: SourceLocation }
 | { op: "unary"; result: string; operator: string; operand: string; location: SourceLocation }
 | { op: "binary"; result: string; operator: string; left: string; right: string; location: SourceLocation }
 | { op: "call"; result: string; callee: string; args: string[]; location: SourceLocation }
 | { op: "store"; name: string; value: string; declaration: "set" | "const"; location: SourceLocation }
 | { op: "emit"; value: string; location: SourceLocation }
 | { op: "label"; name: string; location: SourceLocation }
 | { op: "branch_false"; condition: string; target: string; location: SourceLocation }
 | { op: "jump"; target: string; location: SourceLocation }
 | { op: "function"; name: string; parameters: string[]; location: SourceLocation }
 | { op: "param"; index: number; name: string; location: SourceLocation }
 | { op: "return"; value: string; location: SourceLocation };
export interface IRProgram { kind: "IRProgram"; instructions: IRInstruction[]; }
