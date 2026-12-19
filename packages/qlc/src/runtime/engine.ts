import type { BytecodeProgram, QLValue } from "../bytecode/instructions.js";
import { QLVM, type VMOptions, type VMResult } from "../vm/vm.js";
import { QLRuntimeError } from "./errors.js";

export interface RuntimeResult extends VMResult {
  runtime: { status: "completed"; engine: "QLRE"; memory: VMResult["memory"] };
}

/** Q-Lite Runtime Execution Environment (QLRE) entry point. */
export class QLRuntime {
  private readonly vm = new QLVM();
  private sessionVariables: Record<string, QLValue> = {};
  get variables(): Record<string, QLValue> { return { ...this.sessionVariables }; }
  reset(): void { this.sessionVariables = {}; }
  execute(program: BytecodeProgram, options: VMOptions = {}): RuntimeResult {
    try {
      const result = this.vm.execute(program, { ...options, initialVariables: this.sessionVariables });
      this.sessionVariables = { ...result.variables };
      return { ...result, runtime: { status: "completed", engine: "QLRE", memory: result.memory } };
    } catch (error) {
      if (error instanceof QLRuntimeError) throw error;
      throw new QLRuntimeError("R005", error instanceof Error ? error.message : String(error));
    }
  }
}

export type { QLValue };
