import type { BytecodeProgram, BytecodeInstruction, QLValue } from "../bytecode/instructions.js";
import { RuntimeMemory } from "../runtime/memory.js";
import { QLRuntimeError, type RuntimeErrorCode } from "../runtime/errors.js";
import { callStandardLibrary } from "../stdlib/index.js";

export interface VMResult {
  output: QLValue[]; steps: number; variables: Record<string, QLValue>;
  memory: { codeInstructions: number; dataSlots: number; stackSlots: number; operandStackPeak: number };
}
export interface VMOptions { maxSteps?: number; maxCallDepth?: number; maxOperandStack?: number; onOutput?: (value: QLValue) => void; initialVariables?: Record<string, QLValue>; }

function validateBytecode(program: BytecodeProgram): void {
  const invalid = (message: string, ip?: number): never => {
    const location = ip === undefined ? undefined : program?.sourceMap?.[ip];
    throw new QLRuntimeError("R005", message, ip, location);
  };
  if (!program || typeof program !== "object" || program.kind !== "QLBytecode" || program.version !== "0.1") {
    return invalid("Invalid bytecode program header");
  }
  if (!Array.isArray(program.instructions)) return invalid("Bytecode instructions must be an array");
  if (program.sourceMap !== undefined) {
    if (!Array.isArray(program.sourceMap)) return invalid("Bytecode source map must be an array");
    for (let i = 0; i < program.sourceMap.length; i++) {
      const location = program.sourceMap[i];
      if (location !== undefined && (!location || !Number.isSafeInteger(location.line) || location.line < 1 || !Number.isSafeInteger(location.column) || location.column < 1)) {
        return invalid("Invalid bytecode source-map location", i);
      }
    }
  }
  const count = program.instructions.length;
  for (let ip = 0; ip < count; ip++) {
    const instruction = program.instructions[ip] as unknown;
    if (!instruction || typeof instruction !== "object" || typeof (instruction as { op?: unknown }).op !== "string") {
      return invalid("Malformed bytecode instruction", ip);
    }
    const item = instruction as Record<string, unknown>;
    const nonEmptyName = (value: unknown): boolean => typeof value === "string" && value.trim().length > 0;
    const validCount = (value: unknown): boolean => Number.isSafeInteger(value) && (value as number) >= 0;
    switch (item.op) {
      case "PUSH_CONST":
        if (!(item.value === null || typeof item.value === "string" || typeof item.value === "boolean" || (typeof item.value === "number" && Number.isFinite(item.value)))) return invalid("Invalid constant value", ip);
        break;
      case "LOAD": case "STORE":
        if (!nonEmptyName(item.name)) return invalid("Invalid variable name in bytecode", ip);
        break;
      case "UNARY": case "BINARY":
        if (!nonEmptyName(item.operator)) return invalid("Invalid operator in bytecode", ip);
        break;
      case "CALL":
        if (!nonEmptyName(item.callee) || !validCount(item.argc)) return invalid("Invalid standard-library call instruction", ip);
        break;
      case "CALL_USER":
        if (!nonEmptyName(item.name) || !validCount(item.argc) || !Number.isSafeInteger(item.target) || (item.target as number) < 0 || (item.target as number) >= count) return invalid("Invalid user-function call instruction", ip);
        break;
      case "PARAM":
        if (!nonEmptyName(item.name) || !validCount(item.index)) return invalid("Invalid function parameter instruction", ip);
        break;
      case "JUMP": case "JUMP_IF_FALSE":
        if (!Number.isSafeInteger(item.target) || (item.target as number) < 0 || (item.target as number) > count) return invalid("Invalid jump target", ip);
        break;
      case "EMIT": case "POP": case "RETURN":
        break;
      default:
        return invalid(`Unknown bytecode instruction '${String(item.op)}'`, ip);
    }
  }
}

export class QLVM {
  execute(program: BytecodeProgram, options: VMOptions = {}): VMResult {
    validateBytecode(program);
    const stack: QLValue[] = [];
    const memory = new RuntimeMemory(program, options.initialVariables);
    const output: QLValue[] = [];
    const maxSteps = options.maxSteps ?? 100_000;
    const maxCallDepth = options.maxCallDepth ?? 256;
    const maxOperandStack = options.maxOperandStack ?? 10_000;
    let ip = 0, steps = 0;
    const frames: Array<{ returnIp: number; locals: Map<string, QLValue>; args: QLValue[] }> = [];
    const fail = (code: RuntimeErrorCode, message: string): never => {
      const location = program.sourceMap?.[ip];
      throw new QLRuntimeError(code, message, ip, location);
    };
    const validateLimit = (name: string, value: number): void => {
      if (!Number.isSafeInteger(value) || value < 1) fail("R006", `${name} must be a positive safe integer`);
    };
    validateLimit("maxSteps", maxSteps);
    validateLimit("maxCallDepth", maxCallDepth);
    validateLimit("maxOperandStack", maxOperandStack);
    const push = (value: QLValue): void => {
      if (stack.length >= maxOperandStack) fail("R006", `VM operand stack limit exceeded (${maxOperandStack})`);
      stack.push(value);
    };
    const pop = (): QLValue => { if (!stack.length) return fail("R001", "VM operand stack underflow"); return stack.pop()!; };
    const numeric = (v: QLValue, op: string): number => { if (typeof v !== "number" || !Number.isFinite(v)) return fail("R002", `Operator ${op} requires finite numeric values`); return v; };
    while (ip < program.instructions.length) {
      if (++steps > maxSteps) return fail("R004", `VM step limit exceeded (${maxSteps})`);
      const instruction: BytecodeInstruction = program.instructions[ip]!;
      switch (instruction.op) {
        case "PUSH_CONST": push(instruction.value); ip++; break;
        case "LOAD": {
          let found = false; let value: QLValue = null;
          for (let frameIndex = frames.length - 1; frameIndex >= 0; frameIndex--) {
            const frameValue = frames[frameIndex]!.locals.get(instruction.name);
            if (frameValue !== undefined || frames[frameIndex]!.locals.has(instruction.name)) { value = frameValue ?? null; found = true; break; }
          }
          if (!found && memory.has(instruction.name)) { value = memory.load(instruction.name) as QLValue; found = true; }
          if (!found) return fail("R003", `Undefined runtime value '${instruction.name}'`);
          push(value); ip++; break;
        }
        case "STORE": {
          const value = pop();
          if (frames.length) frames[frames.length - 1]!.locals.set(instruction.name, value);
          else memory.store(instruction.name, value);
          ip++; break;
        }
        case "UNARY": { const value=pop(); if(instruction.operator==="-") push(-numeric(value,instruction.operator)); else if(instruction.operator==="+") push(numeric(value,instruction.operator)); else if(instruction.operator==="not"||instruction.operator==="!"){if(typeof value!=="boolean") return fail("R002","Logical negation requires a boolean"); push(!value);} else return fail("R005",`Unsupported unary operator: ${instruction.operator}`); ip++; break; }
        case "BINARY": { const right=pop(),left=pop(),op=instruction.operator; let value:QLValue;
          if(["+","-","*","/","%","**",">","<",">=","<="].includes(op)){
            if(op==="+"&&typeof left==="string"&&typeof right==="string") value=left+right; else {const a=numeric(left,op),b=numeric(right,op); switch(op){case "+":value=a+b;break;case "-":value=a-b;break;case "*":value=a*b;break;case "/":if(b===0)return fail("R002","Division by zero");value=a/b;break;case "%":if(b===0)return fail("R002","Modulo by zero");value=a%b;break;case "**":value=a**b;break;case ">":value=a>b;break;case "<":value=a<b;break;case ">=":value=a>=b;break;default:value=a<=b;}}
          } else if(op==="=="||op==="!=") value=op==="=="?left===right:left!==right;
          else if(op==="and"||op==="&&"||op==="or"||op==="||"){if(typeof left!=="boolean"||typeof right!=="boolean")return fail("R002",`Operator ${op} requires booleans`);value=op==="and"||op==="&&"?left&&right:left||right;}
          else return fail("R005",`Unsupported binary operator: ${op}`); push(value);ip++;break; }
        case "CALL": {
          const args=stack.splice(Math.max(0,stack.length-instruction.argc),instruction.argc);
          if(args.length!==instruction.argc)return fail("R001","VM stack underflow in CALL");
          try { push(callStandardLibrary(instruction.callee,args)); }
          catch(error) {
            const message=error instanceof Error?error.message:String(error);
            return fail(message.startsWith("Unknown standard-library function")?"R005":"R002",message);
          }
          ip++;break;
        }
        case "CALL_USER": {
          const args = stack.splice(Math.max(0, stack.length - instruction.argc), instruction.argc);
          if (args.length !== instruction.argc) return fail("R001", "VM stack underflow in function call");
          if (instruction.target < 0 || instruction.target >= program.instructions.length) return fail("R005", `Invalid function target for '${instruction.name}'`);
          if (frames.length >= maxCallDepth) return fail("R006", `VM function call depth limit exceeded (${maxCallDepth})`);
          frames.push({ returnIp: ip + 1, locals: new Map(), args });
          ip = instruction.target; break;
        }
        case "PARAM": {
          const frame = frames[frames.length - 1];
          if (!frame) return fail("R005", "PARAM executed outside a function");
          if (instruction.index < 0 || instruction.index >= frame.args.length) return fail("R005", `Missing argument ${instruction.index + 1} for parameter '${instruction.name}'`);
          frame.locals.set(instruction.name, frame.args[instruction.index]!);
          ip++; break;
        }
        case "RETURN": {
          if (!frames.length) return fail("R005", "RETURN executed outside a function");
          const value = pop();
          const frame = frames.pop()!;
          ip = frame.returnIp;
          push(value); break;
        }
        case "EMIT": {const value=pop();output.push(value);options.onOutput?.(value);ip++;break;}
        case "JUMP": if(instruction.target<0||instruction.target>program.instructions.length)return fail("R005","Invalid jump target");ip=instruction.target;break;
        case "JUMP_IF_FALSE": {const condition=pop();if(typeof condition!=="boolean")return fail("R002","Branch condition must be boolean");if(instruction.target<0||instruction.target>program.instructions.length)return fail("R005","Invalid conditional jump target");ip=condition?ip+1:instruction.target;break;}
        case "POP": pop();ip++;break;
      }
      memory.observeOperandStack(stack.length);
    }
    return {output,steps,variables:memory.variables,memory:memory.snapshot()};
  }
}
