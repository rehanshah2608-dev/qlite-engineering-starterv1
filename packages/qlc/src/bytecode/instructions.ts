export type QLValue = number | string | boolean | null;

export type BytecodeInstruction =
  | { op: "PUSH_CONST"; value: QLValue }
  | { op: "LOAD"; name: string }
  | { op: "STORE"; name: string }
  | { op: "UNARY"; operator: string }
  | { op: "BINARY"; operator: string }
  | { op: "CALL"; callee: string; argc: number }
  | { op: "EMIT" }
  | { op: "JUMP"; target: number }
  | { op: "JUMP_IF_FALSE"; target: number }
  | { op: "POP" }
  | { op: "CALL_USER"; target: number; argc: number; name: string }
  | { op: "PARAM"; index: number; name: string }
  | { op: "RETURN" };

export interface BytecodeSourceLocation { line: number; column: number; }

export interface BytecodeProgram {
  kind: "QLBytecode";
  version: "0.1";
  instructions: BytecodeInstruction[];
  /** Optional source location for each instruction at the same array index. */
  sourceMap?: Array<BytecodeSourceLocation | undefined>;
}
