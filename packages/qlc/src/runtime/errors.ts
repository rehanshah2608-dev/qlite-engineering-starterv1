export type RuntimeErrorCode = "R001" | "R002" | "R003" | "R004" | "R005" | "R006";

export class QLRuntimeError extends Error {
  readonly code: RuntimeErrorCode;
  readonly instructionPointer?: number;
  readonly line?: number;
  readonly column?: number;
  constructor(code: RuntimeErrorCode, message: string, instructionPointer?: number, location?: { line: number; column: number }) {
    super(message); this.name = "QLRuntimeError"; this.code = code; this.instructionPointer = instructionPointer;
    this.line = location?.line; this.column = location?.column;
  }
  format(): string {
    const source = this.line === undefined || this.column === undefined ? "" : ` at line ${this.line}, column ${this.column}`;
    const bytecode = this.instructionPointer === undefined ? "" : ` (bytecode ${this.instructionPointer})`;
    return `${this.code}${source}${bytecode}: ${this.message}`;
  }
}
