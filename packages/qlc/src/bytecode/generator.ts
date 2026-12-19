import type { IRProgram, IRInstruction } from "../ir/instructions.js";
import type { BytecodeInstruction, BytecodeProgram, QLValue } from "./instructions.js";

function parseConstant(raw: string): QLValue {
  const s = raw.trim();
  if (s === "true") return true;
  if (s === "false") return false;
  if (s === "null") return null;
  if (/^-?(?:\d+\.?\d*|\.\d+)$/.test(s)) return Number(s);
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    if (s.startsWith('"')) {
      try { return JSON.parse(s) as string; } catch { return s.slice(1, -1); }
    }
    return s.slice(1, -1).replace(/\\'/g, "'");
  }
  throw new Error(`Unsupported IR constant: ${raw}`);
}

export function generateBytecode(program: IRProgram): BytecodeProgram {
  const instructions: BytecodeInstruction[] = [];
  const sourceMap: Array<{ line: number; column: number } | undefined> = [];
  const labels = new Map<string, number>();
  const patches: Array<{ index: number; label: string; kind?: "jump" | "call" }> = [];
  const functions = new Map<string, number>();
  const functionPatches: Array<{ index: number; name: string }> = [];

  const emit = (instruction: BytecodeInstruction, location: { line: number; column: number }) => {
    instructions.push(instruction);
    sourceMap.push({ line: location.line, column: location.column });
  };
  const loadTemp = (value: string, location: { line: number; column: number }) => {
    if (value.startsWith("%t")) emit({ op: "LOAD", name: value }, location);
    else emit({ op: "PUSH_CONST", value: parseConstant(value) }, location);
  };

  for (const item of program.instructions) {
    switch (item.op) {
      case "const":
        emit({ op: "PUSH_CONST", value: parseConstant(item.value) }, item.location);
        emit({ op: "STORE", name: item.result }, item.location);
        break;
      case "load":
        emit({ op: "LOAD", name: item.name }, item.location);
        emit({ op: "STORE", name: item.result }, item.location);
        break;
      case "unary":
        loadTemp(item.operand, item.location);
        emit({ op: "UNARY", operator: item.operator }, item.location);
        emit({ op: "STORE", name: item.result }, item.location);
        break;
      case "binary":
        loadTemp(item.left, item.location); loadTemp(item.right, item.location);
        emit({ op: "BINARY", operator: item.operator }, item.location);
        emit({ op: "STORE", name: item.result }, item.location);
        break;
      case "call":
        for (const arg of item.args) loadTemp(arg, item.location);
        if (program.instructions.some((candidate) => candidate.op === "function" && candidate.name === item.callee)) {
          functionPatches.push({ index: instructions.length, name: item.callee });
          emit({ op: "CALL_USER", target: -1, argc: item.args.length, name: item.callee }, item.location);
        } else emit({ op: "CALL", callee: item.callee, argc: item.args.length }, item.location);
        emit({ op: "STORE", name: item.result }, item.location);
        break;
      case "store":
        loadTemp(item.value, item.location);
        emit({ op: "STORE", name: item.name }, item.location);
        break;
      case "emit":
        loadTemp(item.value, item.location);
        emit({ op: "EMIT" }, item.location);
        break;
      case "label":
        labels.set(item.name, instructions.length);
        break;
      case "function":
        functions.set(item.name, instructions.length);
        break;
      case "param":
        emit({ op: "PARAM", index: item.index, name: item.name }, item.location);
        break;
      case "return":
        loadTemp(item.value, item.location);
        emit({ op: "RETURN" }, item.location);
        break;
      case "jump":
        patches.push({ index: instructions.length, label: item.target });
        emit({ op: "JUMP", target: -1 }, item.location);
        break;
      case "branch_false":
        loadTemp(item.condition, item.location);
        patches.push({ index: instructions.length, label: item.target });
        emit({ op: "JUMP_IF_FALSE", target: -1 }, item.location);
        break;
    }
  }

  for (const patch of functionPatches) {
    const target = functions.get(patch.name);
    if (target === undefined) throw new Error(`Undefined function: ${patch.name}`);
    const instruction = instructions[patch.index]!;
    if (instruction.op !== "CALL_USER") throw new Error(`Invalid function patch at instruction ${patch.index}`);
    instructions[patch.index] = { ...instruction, target };
  }

  for (const patch of patches) {
    const target = labels.get(patch.label);
    if (target === undefined) throw new Error(`Undefined IR label: ${patch.label}`);
    const instruction = instructions[patch.index]!;
    if (instruction.op !== "JUMP" && instruction.op !== "JUMP_IF_FALSE") {
      throw new Error(`Invalid bytecode label patch at instruction ${patch.index}`);
    }
    instructions[patch.index] = { ...instruction, target };
  }

  return { kind: "QLBytecode", version: "0.1", instructions, sourceMap };
}

export function formatBytecode(program: BytecodeProgram): string {
  const lines = [`Q-Lite Bytecode v${program.version}`, ""];
  program.instructions.forEach((instruction, index) => {
    const args = (() => {
      switch (instruction.op) {
        case "PUSH_CONST": return JSON.stringify(instruction.value);
        case "LOAD": case "STORE": return instruction.name;
        case "UNARY": case "BINARY": return instruction.operator;
        case "CALL": return `${instruction.callee} argc=${instruction.argc}`;
        case "CALL_USER": return `${instruction.name} target=${instruction.target} argc=${instruction.argc}`;
        case "PARAM": return `${instruction.index} ${instruction.name}`;
        case "JUMP": case "JUMP_IF_FALSE": return String(instruction.target);
        default: return "";
      }
    })();
    lines.push(`${String(index).padStart(4, "0")}  ${instruction.op}${args ? ` ${args}` : ""}`);
  });
  return lines.join("\n");
}
