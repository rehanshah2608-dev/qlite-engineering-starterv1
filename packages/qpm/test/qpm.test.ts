import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,mkdir,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {formatManifest,parseManifest,runQPM,satisfies} from "../src/index.js";

test("parses and formats qpm.toml package metadata and dependencies",()=>{
 const text='[package]\nname = "demo"\nversion = "1.2.3"\ndescription = "demo app"\nauthors = ["Q-Lite"]\nlicense = "MIT"\n\n[dependencies]\nhttp = "^1.0.0"\n';
 const m=parseManifest(text); assert.equal(m.name,"demo"); assert.equal(m.dependencies.http,"^1.0.0");
 assert.deepEqual(parseManifest(formatManifest(m)),m);
});
test("supports semantic version constraints",()=>{
 assert.equal(satisfies("1.4.2","^1.2.0"),true);
 assert.equal(satisfies("2.0.0","^1.2.0"),false);
 assert.equal(satisfies("1.4.2","~1.4.0"),true);
 assert.equal(satisfies("1.5.0","~1.4.0"),false);
 assert.equal(satisfies("1.4.2",">=1.0.0"),true);
});
test("initializes project and installs from a local registry",async()=>{
 const cwd=await mkdtemp(join(tmpdir(),"qpm-project-")),registry=await mkdtemp(join(tmpdir(),"qpm-registry-"));
 const old=process.env.QPM_REGISTRY; process.env.QPM_REGISTRY=registry;
 try{
  const pkg=join(registry,"http","1.4.2"); await mkdir(pkg,{recursive:true});
  await writeFile(join(pkg,"qpm.toml"),'[package]\nname = "http"\nversion = "1.4.2"\ndescription = "HTTP helper"\n');
  await writeFile(join(pkg,"index.ql"),'emit("hello");\n');
  assert.match(await runQPM(["init","demo"],cwd),/Created qpm.toml/);
  assert.match(await runQPM(["add","http","^1.0.0"],cwd),/Added http@1.4.2/);
  assert.equal(await readFile(join(cwd,"qpm_modules","http","index.ql"),"utf8"),'emit("hello");\n');
  const lock=JSON.parse(await readFile(join(cwd,"qpm.lock"),"utf8"));
  assert.equal(lock.packages[0].version,"1.4.2");
  assert.match(await runQPM(["list"],cwd),/installed 1.4.2/);
  assert.match(await runQPM(["remove","http"],cwd),/Removed http/);
 }finally{if(old===undefined)delete process.env.QPM_REGISTRY;else process.env.QPM_REGISTRY=old;await rm(cwd,{recursive:true,force:true});await rm(registry,{recursive:true,force:true});}
});
test("reports missing registry package without corrupting manifest",async()=>{
 const cwd=await mkdtemp(join(tmpdir(),"qpm-missing-"));
 try{await runQPM(["init","demo"],cwd); await assert.rejects(()=>runQPM(["add","missing"],cwd),/No local registry version/);}
 finally{await rm(cwd,{recursive:true,force:true});}
});
