import test from "node:test";
import assert from "node:assert/strict";
import { tokenize } from "../src/lexer/index.js";
import { Parser } from "../src/parser/index.js";
import { generateIR } from "../src/ir/index.js";
import { generateBytecode } from "../src/bytecode/index.js";
import { QLRuntime, QLRuntimeError } from "../src/runtime/index.js";
function compile(source:string){return generateBytecode(generateIR(new Parser(tokenize(source)).parse()));}
test("runtime environment executes bytecode and reports lifecycle state",()=>{const result=new QLRuntime().execute(compile("set score = 95; emit(score);"));assert.deepEqual(result.output,[95]);assert.equal(result.runtime.engine,"QLRE");assert.equal(result.runtime.status,"completed");assert.equal(result.variables.score,95);assert.equal(result.memory.codeInstructions>0,true);});
test("runtime reports logical memory usage",()=>{const result=new QLRuntime().execute(compile("set a = 1; set b = 2; emit(a + b);"));assert.equal(result.memory.dataSlots,2);assert.equal(result.memory.stackSlots>0,true);assert.equal(result.memory.operandStackPeak>0,true);});
test("runtime errors carry source line, column and bytecode locations",()=>{assert.throws(()=>new QLRuntime().execute(compile("emit(10 / 0);")),(e:unknown)=>e instanceof QLRuntimeError&&e.code==="R002"&&e.instructionPointer!==undefined&&e.line===1&&e.column===9&&e.format().includes("line 1, column 9"));});
test("runtime enforces execution limits",()=>{assert.throws(()=>new QLRuntime().execute(compile("while (true) emit(1);"),{maxSteps:20}),(e:unknown)=>e instanceof QLRuntimeError&&e.code==="R004");});
