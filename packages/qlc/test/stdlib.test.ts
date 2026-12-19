import test from "node:test";
import assert from "node:assert/strict";
import {callStandardLibrary,getStandardLibraryNames} from "../src/stdlib/index.js";

test("standard library exposes documented string and math functions",()=>{
 const names=getStandardLibraryNames();
 for(const name of ["abs","sqrt","floor","ceil","round","min","max","pow","len","upper","lower","trim","contains","startsWith","endsWith","substring","replace"]) assert.ok(names.includes(name));
});
test("math functions calculate numeric results",()=>{
 assert.equal(callStandardLibrary("abs",[-8]),8);
 assert.equal(callStandardLibrary("sqrt",[81]),9);
 assert.equal(callStandardLibrary("min",[3,1,9]),1);
 assert.equal(callStandardLibrary("max",[3,1,9]),9);
 assert.equal(callStandardLibrary("pow",[2,5]),32);
 assert.equal(callStandardLibrary("round",[4.6]),5);
});
test("string functions transform and inspect strings",()=>{
 assert.equal(callStandardLibrary("upper",["q-lite"]),"Q-LITE");
 assert.equal(callStandardLibrary("lower",["QLITE"]),"qlite");
 assert.equal(callStandardLibrary("trim",["  hi  "]),"hi");
 assert.equal(callStandardLibrary("len",["hello"]),5);
 assert.equal(callStandardLibrary("contains",["q-lite","lite"]),true);
 assert.equal(callStandardLibrary("substring",["Q-Lite",2,6]),"Lite");
 assert.equal(callStandardLibrary("replace",["a-b-a","a","x"]),"x-b-x");
});
test("standard library rejects invalid arity, types and domains",()=>{
 assert.throws(()=>callStandardLibrary("sqrt",[-1]),/non-negative/);
 assert.throws(()=>callStandardLibrary("abs",["x"]),/finite number/);
 assert.throws(()=>callStandardLibrary("len",[]),/expects 1 argument/);
 assert.throws(()=>callStandardLibrary("unknown",[]),/Unknown standard-library function/);
});
