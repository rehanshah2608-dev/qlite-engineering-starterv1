import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {resolve} from "node:path";
test("QLT exposes QPM help",()=>{
 const cli=resolve(process.cwd(),"src/index.ts");
 const r=spawnSync("npx",["tsx",cli,"qpm","help"],{encoding:"utf8"});
 assert.equal(r.status,0,r.stderr); assert.match(r.stdout,/Q-Lite Package Manager/); assert.match(r.stdout,/install/);
});
test("QLT reports missing qpm manifest for package operations",async()=>{
 const cwd=await mkdtemp(resolve(tmpdir(),"qpm-cli-"));
 try{
  const cli=resolve(process.cwd(),"src/index.ts");
  const r=spawnSync("npx",["tsx",cli,"qpm","list"],{cwd,encoding:"utf8"});
  assert.notEqual(r.status,0); assert.match(r.stderr,/qpm.toml not found/);
 }finally{await rm(cwd,{recursive:true,force:true});}
});
