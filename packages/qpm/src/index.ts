import { mkdir, readFile, writeFile, cp, rm, readdir, stat } from "node:fs/promises";
import { resolve, join, dirname } from "node:path";
import { homedir } from "node:os";

export type QpmDependency = { version: string };
export type QpmManifest = {
  name: string; version: string; description: string; authors: string[]; license: string;
  dependencies: Record<string, string>;
};
export type QpmLock = { lockVersion: 1; packages: Array<{name:string;version:string;source:string}> };

const safeName = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;
function quote(s:string):string { return JSON.stringify(s); }
function parseString(v:string):string {
  const t=v.trim();
  if (t.startsWith('"') && t.endsWith('"')) return JSON.parse(t);
  if (t.startsWith("'") && t.endsWith("'")) return t.slice(1,-1);
  throw new Error(`Invalid string value: ${v}`);
}
export function parseManifest(source:string):QpmManifest {
  let section="";
  const data:any={package:{},dependencies:{}};
  for (const [i,raw] of source.split(/\r?\n/).entries()) {
    const line=raw.replace(/\s+#.*$/,"").trim();
    if(!line) continue;
    const sec=line.match(/^\[([a-zA-Z]+)\]$/);
    if(sec){section=sec[1]!.toLowerCase(); if(!data[section]) data[section]={}; continue;}
    const m=line.match(/^([A-Za-z0-9_-]+)\s*=\s*(.+)$/);
    if(!m) throw new Error(`Invalid qpm.toml at line ${i+1}`);
    const key=m[1]!, value=m[2]!;
    if(section==="package" && key==="authors"){
      try { data.package.authors=JSON.parse(value); } catch { throw new Error(`Invalid authors array at line ${i+1}`); }
    } else if(section==="package" || section==="dependencies") {
      data[section][key]=parseString(value);
    } else throw new Error(`Unsupported manifest section [${section}] at line ${i+1}`);
  }
  const p=data.package;
  for(const k of ["name","version"]) if(typeof p[k]!=="string" || !p[k]) throw new Error(`qpm.toml is missing package.${k}`);
  if(!safeName.test(p.name)) throw new Error(`Invalid package name: ${p.name}`);
  if(!/^\d+\.\d+\.\d+$/.test(p.version)) throw new Error(`Invalid package version: ${p.version}. Use SemVer MAJOR.MINOR.PATCH.`);
  for(const [name,range] of Object.entries(data.dependencies) as [string,string][]) {
    if(!safeName.test(name)) throw new Error(`Invalid dependency name: ${name}`);
    if(!range) throw new Error(`Empty version range for ${name}`);
  }
  return {name:p.name,version:p.version,description:p.description??"",authors:p.authors??[],license:p.license??"UNLICENSED",dependencies:data.dependencies};
}
export function formatManifest(m:QpmManifest):string {
  const lines=["[package]",`name = ${quote(m.name)}`,`version = ${quote(m.version)}`,`description = ${quote(m.description)}`,`authors = ${JSON.stringify(m.authors)}`,`license = ${quote(m.license)}`,"","[dependencies]"];
  for(const name of Object.keys(m.dependencies).sort()) lines.push(`${name} = ${quote(m.dependencies[name]!)}`);
  return lines.join("\n")+"\n";
}
function parseVersion(v:string):[number,number,number] {
  const m=v.match(/^(\d+)\.(\d+)\.(\d+)$/); if(!m) throw new Error(`Invalid semantic version: ${v}`);
  return [Number(m[1]),Number(m[2]),Number(m[3])];
}
function cmp(a:string,b:string):number {
  const x=parseVersion(a),y=parseVersion(b);
  for(let i=0;i<3;i++) if(x[i]!==y[i]) return x[i]!>y[i]!?1:-1;
  return 0;
}
export function satisfies(version:string,range:string):boolean {
  if(range==="*"||range==="latest") return true;
  if(range.startsWith("^")) {
    const base=range.slice(1), a=parseVersion(version), b=parseVersion(base);
    return cmp(version,base)>=0 && (b[0]!>0?a[0]===b[0]:b[1]!>0?a[0]===0&&a[1]===b[1]:a[0]===0&&a[1]===0&&a[2]===b[2]);
  }
  if(range.startsWith("~")) {
    const base=range.slice(1),a=parseVersion(version),b=parseVersion(base);
    return cmp(version,base)>=0 && a[0]===b[0] && a[1]===b[1];
  }
  if(range.startsWith(">=")) return cmp(version,range.slice(2))>=0;
  return cmp(version,range)===0;
}
async function exists(p:string):Promise<boolean>{try{await stat(p);return true;}catch{return false;}}
async function loadManifest(cwd:string):Promise<QpmManifest>{
  const p=join(cwd,"qpm.toml"); if(!await exists(p)) throw new Error("qpm.toml not found. Run `qlite qpm init` first.");
  return parseManifest(await readFile(p,"utf8"));
}
async function saveManifest(cwd:string,m:QpmManifest){await writeFile(join(cwd,"qpm.toml"),formatManifest(m),"utf8");}
function registryRoot():string { return resolve(process.env.QPM_REGISTRY || join(homedir(),".qpm","registry")); }
async function registryVersions(name:string):Promise<string[]>{
  const dir=join(registryRoot(),name); if(!await exists(dir)) return [];
  return (await readdir(dir,{withFileTypes:true})).filter(x=>x.isDirectory()).map(x=>x.name).filter(x=>/^\d+\.\d+\.\d+$/.test(x)).sort((a,b)=>cmp(b,a));
}
async function resolvePackage(name:string,range:string){
  const versions=await registryVersions(name),version=versions.find(v=>satisfies(v,range));
  if(!version) throw new Error(`No local registry version of '${name}' satisfies '${range}'. Registry: ${registryRoot()}`);
  const source=join(registryRoot(),name,version);
  const manifest=parseManifest(await readFile(join(source,"qpm.toml"),"utf8"));
  if(manifest.name!==name||manifest.version!==version) throw new Error(`Registry metadata mismatch for ${name}@${version}`);
  return {name,version,source};
}
async function writeLock(cwd:string,packages:QpmLock["packages"]){
  const lock:QpmLock={lockVersion:1,packages:[...packages].sort((a,b)=>a.name.localeCompare(b.name))};
  await writeFile(join(cwd,"qpm.lock"),JSON.stringify(lock,null,2)+"\n","utf8");
}
async function readLock(cwd:string):Promise<QpmLock>{
  const p=join(cwd,"qpm.lock"); if(!await exists(p)) return {lockVersion:1,packages:[]};
  const data=JSON.parse(await readFile(p,"utf8"));
  if(data.lockVersion!==1||!Array.isArray(data.packages)) throw new Error("Invalid qpm.lock format");
  return data as QpmLock;
}
async function installAll(cwd:string,manifest:QpmManifest){
  const resolved=[];
  for(const [name,range] of Object.entries(manifest.dependencies)) resolved.push(await resolvePackage(name,range));
  const modules=join(cwd,"qpm_modules"); await mkdir(modules,{recursive:true});
  for(const p of resolved){
    const target=join(modules,p.name);
    await rm(target,{recursive:true,force:true});
    await cp(p.source,target,{recursive:true,filter:(src)=>!src.endsWith("qpm.toml")});
  }
  await writeLock(cwd,resolved);
  return resolved;
}
export async function runQPM(args:string[],cwd=process.cwd()):Promise<string>{
  const [command,...rest]=args;
  if(!command||command==="help"||command==="--help") return [
    "Q-Lite Package Manager (QPM) 0.1.0",
    "Usage: qlite qpm <init|add|remove|install|list|search>",
    "  init                 Create qpm.toml",
    "  add <name> [range]   Add a dependency from the local registry",
    "  remove <name>        Remove a dependency",
    "  install              Resolve and install declared dependencies",
    "  list                 Show installed dependencies",
    "  search <name>        Search the local registry"
  ].join("\n");
  if(command==="init"){
    const p=join(cwd,"qpm.toml"); if(await exists(p)) throw new Error("qpm.toml already exists");
    const name=rest[0]??cwd.split(/[\\/]/).filter(Boolean).pop()??"my-qlite-app";
    const m:QpmManifest={name,version:"0.1.0",description:"",authors:[],license:"UNLICENSED",dependencies:{}};
    await saveManifest(cwd,m); await writeLock(cwd,[]); return `Created qpm.toml for ${name}@${m.version}`;
  }
  if(command==="search"){
    const name=rest[0]; if(!name) throw new Error("Usage: qlite qpm search <name>");
    const versions=await registryVersions(name); return versions.length?`${name}: ${versions.join(", ")}`:`No local registry package found: ${name}`;
  }
  if(command==="install"){
    const m=await loadManifest(cwd),packages=await installAll(cwd,m);
    return packages.length?`Installed ${packages.length} package(s):\n${packages.map(p=>`  ${p.name}@${p.version}`).join("\n")}`:"No dependencies to install.";
  }
  if(command==="add"){
    const name=rest[0],range=rest[1]??"*"; if(!name) throw new Error("Usage: qlite qpm add <name> [version-range]");
    if(!safeName.test(name)) throw new Error(`Invalid package name: ${name}`);
    const m=await loadManifest(cwd); const p=await resolvePackage(name,range);
    m.dependencies[name]=range; await saveManifest(cwd,m);
    const installed=await installAll(cwd,m);
    return `Added ${name}@${p.version}\nInstalled ${installed.length} package(s).`;
  }
  if(command==="remove"){
    const name=rest[0]; if(!name) throw new Error("Usage: qlite qpm remove <name>");
    const m=await loadManifest(cwd); if(!(name in m.dependencies)) throw new Error(`Dependency not found: ${name}`);
    delete m.dependencies[name]; await saveManifest(cwd,m);
    const lock=await readLock(cwd); await rm(join(cwd,"qpm_modules",name),{recursive:true,force:true});
    await writeLock(cwd,lock.packages.filter(p=>p.name!==name));
    return `Removed ${name}`;
  }
  if(command==="list"){
    const m=await loadManifest(cwd),lock=await readLock(cwd);
    const rows=Object.entries(m.dependencies).map(([n,r])=>{const p=lock.packages.find(x=>x.name===n);return `  ${n} ${r} ${p?`(installed ${p.version})`:"(not installed)"}`;});
    return rows.length?`Dependencies:\n${rows.join("\n")}`:"No dependencies declared.";
  }
  throw new Error(`Unknown QPM command: ${command}. Run \`qlite qpm help\`.`);
}
