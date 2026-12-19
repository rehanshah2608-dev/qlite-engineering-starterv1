import test from "node:test";
import assert from "node:assert/strict";
import { Lexer } from "../src/lexer/index.js";
import { Parser } from "../src/parser/index.js";
import { SemanticAnalyzer } from "../src/semantic/index.js";
import { generateIR } from "../src/ir/index.js";
import { optimizeIR } from "../src/optimizer/index.js";
import { generateBytecode } from "../src/bytecode/index.js";
import { QLVM } from "../src/vm/index.js";
function run(source:string){const ast=new Parser(new Lexer(source).scanTokens()).parse();const sem=new SemanticAnalyzer().analyze(ast);assert.equal(sem.valid,true,JSON.stringify(sem.diagnostics));return new QLVM().execute(generateBytecode(optimizeIR(generateIR(ast)).program));}
test("for loop updates variables and executes expected iterations",()=>{const r=run("set total = 0; for (set i = 1; i <= 5; i = i + 1) { total = total + i; } emit(total);");assert.deepEqual(r.output,[15]);});
test("nested for loops preserve independent loop state",()=>{const r=run("set total = 0; for (set i = 1; i <= 2; i = i + 1) { for (set j = 1; j <= 3; j = j + 1) { total = total + i * j; } } emit(total);");assert.deepEqual(r.output,[18]);});
test("break exits nearest loop and continue runs update",()=>{const r=run("set total = 0; for (set i = 1; i <= 10; i = i + 1) { if (i == 5) { continue; } if (i == 8) { break; } total = total + i; } emit(total);");assert.deepEqual(r.output,[23]);});
test("repeat until executes body before checking condition",()=>{const r=run("set count = 0; repeat { count = count + 1; } until (count >= 4); emit(count);");assert.deepEqual(r.output,[4]);});
test("break and continue outside loops are rejected",()=>{const ast=new Parser(new Lexer("break; continue;").scanTokens()).parse();const sem=new SemanticAnalyzer().analyze(ast);assert.equal(sem.valid,false);assert.equal(sem.diagnostics.filter(d=>d.code==="S008").length,2);});
