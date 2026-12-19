import test from "node:test"; import assert from "node:assert/strict"; import {tokenize} from "../src/lexer/index.js"; import {Parser} from "../src/parser/index.js"; import {IRGenerator,formatIR,generateIR} from "../src/ir/index.js";
const compile=(s:string)=>generateIR(new Parser(tokenize(s)).parse());
test("lowers declarations, literals, identifiers and emit",()=>{const s=formatIR(compile("set score = 95; emit(score);"));assert.match(s,/%t0 = const 95/);assert.match(s,/store score, %t0 \[set\]/);assert.match(s,/%t1 = load score/);assert.match(s,/emit %t1/);});
test("preserves expression precedence",()=>{const ops=compile("emit(2 + 3 * 4);").instructions.filter(x=>x.op==="binary");assert.deepEqual(ops.map(x=>x.operator),["*","+"]);});
test("generates if/else branch labels",()=>{const s=formatIR(compile("if (true) emit(1); else emit(2);"));assert.match(s,/branch_false/);assert.match(s,/else_0:/);assert.match(s,/endif_1:/);});
test("generates while loop labels and back edge",()=>{const s=formatIR(compile("while (false) emit(1);"));assert.match(s,/while_0:/);assert.match(s,/branch_false .*endwhile_1/);assert.match(s,/jump while_0/);});
test("resets temporary numbering on each generation",()=>{const ast=new Parser(tokenize("emit(1);")).parse(),g=new IRGenerator();assert.match(formatIR(g.generate(ast)),/%t0/);assert.match(formatIR(g.generate(ast)),/%t0/);});
