import test from "node:test";
import assert from "node:assert/strict";
import {QLVM} from "../src/vm/vm.js";
import type {BytecodeProgram} from "../src/bytecode/instructions.js";

function program(callee:string,args:(string|number|boolean|null)[]):BytecodeProgram{
 return {kind:"QLBytecode",version:"0.1",instructions:[
  ...args.map(value=>({op:"PUSH_CONST" as const,value})),
  {op:"CALL",callee,argc:args.length},{op:"EMIT"}
 ]};
}
test("VM executes standard-library string and math calls",()=>{
 const vm=new QLVM();
 assert.deepEqual(vm.execute(program("upper",["q-lite"])).output,["Q-LITE"]);
 assert.deepEqual(vm.execute(program("sqrt",[144])).output,[12]);
 assert.deepEqual(vm.execute(program("max",[4,9,2])).output,[9]);
});
test("VM reports invalid standard-library arguments as runtime errors",()=>{
 assert.throws(()=>new QLVM().execute(program("sqrt",[-4])),/sqrt\(\) argument must be non-negative/);
});
