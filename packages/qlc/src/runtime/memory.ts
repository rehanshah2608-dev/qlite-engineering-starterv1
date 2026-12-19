import type { QLValue, BytecodeProgram } from "../bytecode/instructions.js";

/** Logical runtime memory model. This tracks VM-managed slots, not native process addresses. */
export class RuntimeMemory {
  private readonly data = new Map<string, QLValue>();
  private readonly stackSlots = new Map<string, QLValue>();
  private readonly code: readonly unknown[];
  private operandStackPeak = 0;
  constructor(program: BytecodeProgram, initialVariables: Record<string, QLValue> = {}) { this.code = Object.freeze([...program.instructions]); for (const [name, value] of Object.entries(initialVariables)) this.data.set(name, value); }
  has(name: string): boolean { return this.stackSlots.has(name) || this.data.has(name); }
  load(name: string): QLValue | undefined {
    return this.stackSlots.has(name) ? this.stackSlots.get(name) : this.data.get(name);
  }
  store(name: string, value: QLValue): void {
    if (name.startsWith("%t")) this.stackSlots.set(name, value);
    else this.data.set(name, value);
  }
  observeOperandStack(size: number): void { if (size > this.operandStackPeak) this.operandStackPeak = size; }
  get variables(): Record<string, QLValue> { return Object.fromEntries(this.data); }
  snapshot() {
    return { codeInstructions: this.code.length, dataSlots: this.data.size, stackSlots: this.stackSlots.size, operandStackPeak: this.operandStackPeak };
  }
}
