#!/usr/bin/env node
import {readFile} from "node:fs/promises"; import {resolve} from "node:path"; import {createInterface} from "node:readline";
import {Lexer,LexerError,type Token} from "@qlite/qlc/lexer"; import {Parser} from "@qlite/qlc/parser"; import {SemanticAnalyzer} from "@qlite/qlc/semantic"; import {generateIR,formatIR} from "@qlite/qlc/ir"; import {optimizeIR,formatOptimizationStats} from "@qlite/qlc/optimizer";
import {generateBytecode,formatBytecode} from "@qlite/qlc/bytecode";
import {QLRuntime} from "@qlite/qlc/runtime";
import {runQPM} from "@qlite/qpm/index"; import type {Expression,Statement,Program} from "@qlite/qlc/ast";
const QLITE_VERSION="0.6.0-dev";
const args=process.argv.slice(2),command=args[0];
function help(){console.log(`Q-Lite Terminal (QLT) ${QLITE_VERSION}`);console.log("Usage: qlite help | --version | repl | qpm <command> | tokens <file.ql> | parse <file.ql> | check <file.ql> | ir <file.ql> | optimize <file.ql> | bytecode <file.ql> | run <file.ql>");console.log("Commands: repl, qpm, tokens, parse, check, ir, optimize, bytecode, run");}
function token(t:Token){return `${`${t.line}:${t.column}`.padEnd(8)} ${t.kind.padEnd(12)} ${JSON.stringify(t.lexeme)}`;} function indent(a:string[]){return a.map(x=>`  ${x}`);}
function expr(e:Expression):string[]{switch(e.kind){case "LiteralExpression":return [`Literal: ${JSON.stringify(e.value)}`];case "IdentifierExpression":return [`Identifier: ${e.name.lexeme}`];case "GroupingExpression":return ["GroupingExpression",...indent(expr(e.expression))];case "UnaryExpression":return [`UnaryExpression (${e.operator.lexeme})`,...indent(expr(e.right))];case "BinaryExpression":return [`BinaryExpression (${e.operator.lexeme})`,...indent(["Left",...indent(expr(e.left))]),...indent(["Right",...indent(expr(e.right))])];case "CallExpression":{const a=["CallExpression",...indent(["Callee",...indent(expr(e.callee))])];e.args.forEach((x,i)=>a.push(...indent([`Argument ${i+1}`,...indent(expr(x))])));return a;}}}
function stmt(s:Statement):string[]{switch(s.kind){case "VariableDeclaration":return [`VariableDeclaration (${s.declarationKind})`,...indent([`Name: ${s.name.lexeme}`]),...indent(["Initializer",...indent(expr(s.initializer))])];case "EmitStatement":return ["EmitStatement",...indent(expr(s.expression))];case "ExpressionStatement":return ["ExpressionStatement",...indent(expr(s.expression))];case "BlockStatement":{const a=["BlockStatement"];s.statements.forEach(x=>a.push(...indent(stmt(x))));return a;}case "IfStatement":{const a=["IfStatement",...indent(["Condition",...indent(expr(s.condition))]),...indent(["Then",...indent(stmt(s.thenBranch))])];if(s.elseBranch)a.push(...indent(["Else",...indent(stmt(s.elseBranch))]));return a;}case "WhileStatement":return ["WhileStatement",...indent(["Condition",...indent(expr(s.condition))]),...indent(["Body",...indent(stmt(s.body))])];case "FunctionDeclaration":{const a=[`FunctionDeclaration: ${s.name.lexeme}`,`Return type: ${s.returnType.lexeme}`,...indent(["Parameters",...s.parameters.map(p=>`${p.name.lexeme}: ${p.typeName.lexeme}`)])];a.push(...indent(["Body",...indent(stmt(s.body))]));return a;}case "ReturnStatement":return ["ReturnStatement",...(s.expression?indent(expr(s.expression)):[])];case "AssignmentStatement":return [`Assignment: ${s.name.lexeme}`,...indent(expr(s.value))];case "BreakStatement":return ["BreakStatement"];case "ContinueStatement":return ["ContinueStatement"];case "ForStatement":return ["ForStatement",...(s.initializer?indent(stmt(s.initializer)):[]),...(s.condition?indent(expr(s.condition)):[]),...(s.update?indent(stmt(s.update)):[]),...indent(stmt(s.body))];case "RepeatStatement":return ["RepeatStatement",...indent(stmt(s.body)),...indent(["Until",...indent(expr(s.condition))])];case "MatchStatement":{const a=["MatchStatement",...indent(["Expression",...indent(expr(s.expression))])];for(const c of s.cases)a.push(...indent([`Case: ${c.pattern.kind}`,...(c.guard?indent(["When",...indent(expr(c.guard))]):[]),...indent(stmt(c.body))]));if(s.defaultBranch)a.push(...indent(["Default",...indent(stmt(s.defaultBranch))]));return a;}default:return ["UnknownStatement"];}}
function ast(p:Program){const a=["Program"];p.statements.forEach(s=>a.push(...indent(stmt(s))));return a.join("\n");}
async function read(file:string){try{return await readFile(resolve(process.cwd(),file),"utf8");}catch(e){if(e&&typeof e==="object"&&"code" in e&&e.code==="ENOENT"){console.error(`File not found: ${file}`);process.exitCode=1;return undefined;}throw e;}}

async function repl(){
 const runtime=new QLRuntime();
 console.log(`Q-Lite REPL v${QLITE_VERSION}`);
 console.log("Enter Q-Lite statements. Commands: .help .vars .reset .clear .exit");
 const rl=createInterface({input:process.stdin,output:process.stdout,terminal:process.stdin.isTTY});
 const prompt=()=>{if(process.stdin.isTTY) process.stdout.write("ql> ");};
 prompt();
 for await (const raw of rl){
  const line=raw.trim();
  if(!line){prompt();continue;}
  if(line===".exit"||line===".quit"){break;}
  if(line===".help"){console.log("REPL commands: .help .vars .reset .clear .exit");prompt();continue;}
  if(line===".vars"){const entries=Object.entries(runtime.variables);if(!entries.length)console.log("(no variables)");else entries.forEach(([k,v])=>console.log(`${k} = ${JSON.stringify(v)}`));prompt();continue;}
  if(line===".reset"){runtime.reset();console.log("Session reset.");prompt();continue;}
  if(line===".clear"){console.log("\n\n\n");prompt();continue;}
  try{
   const tree=new Parser(new Lexer(line).scanTokens()).parse();
   const bytecode=generateBytecode(optimizeIR(generateIR(tree)).program);
   const result=runtime.execute(bytecode,{onOutput:value=>console.log("=>",value)});
   if(!result.output.length)console.log("(ok)");
  }catch(e){console.error(e instanceof Error?e.message:String(e));}
  prompt();
 }
 rl.close();
 console.log("Q-Lite REPL closed.");
}

async function run(){if(!command||command==="help"||command==="--help"){help();return;}if(command==="--version"||command==="-v"){console.log(`Q-Lite ${QLITE_VERSION} (terminal expansion)`);return;}if(command==="repl"){await repl();return;}if(command==="qpm"){console.log(await runQPM(args.slice(1)));return;}if(!["tokens","parse","check","ir","optimize","bytecode","run"].includes(command)){console.error(`Unknown command: ${command}`);console.error("Run `qlite help` for available commands.");process.exitCode=1;return;}const file=args[1];if(!file||file.startsWith("--")){console.error(`Missing source file. Usage: qlite ${command} <file.ql>`);process.exitCode=2;return;}const source=await read(file);if(source===undefined)return;try{const tokens=new Lexer(source).scanTokens();if(command==="tokens"){const visible=args.includes("--no-comments")?tokens.filter(t=>t.kind!=="Comment"):tokens;console.log(`Q-Lite token stream: ${file}\nLINE:COL  KIND         LEXEME`);visible.forEach(t=>console.log(token(t)));console.log(`\n${visible.length} token(s)`);return;}const tree=new Parser(tokens).parse();if(command==="parse"){console.log(`Q-Lite AST: ${file}\n${ast(tree)}\n\nParse successful.`);return;}const result=new SemanticAnalyzer().analyze(tree);console.log(`Q-Lite ${command==="check"?"semantic analysis":command==="optimize"?"IR optimization":command==="bytecode"?"bytecode generation":command==="run"?"VM execution":"IR generation"}: ${file}`);if(result.diagnostics.length){result.diagnostics.forEach(d=>console.error(`${d.code} ${d.line}:${d.column} ${d.message}`));console.error(`\nSemantic analysis failed (${result.diagnostics.length} error(s)).`);process.exitCode=1;return;}if(command==="check"){console.log("Semantic analysis successful.");console.log(`\nSymbol table: ${result.symbols.length} symbol(s)`);result.symbols.forEach(s=>console.log(`  ${s.name} : ${s.type} (${s.kind}, scope ${s.scopeId})`));return;}console.log("Semantic analysis successful.\n");let ir=generateIR(tree);
if(command==="optimize"){
 const optimized=optimizeIR(ir);
 console.log("Before optimization:\n"+formatIR(ir));
 console.log("\nAfter optimization:\n"+formatIR(optimized.program));
 console.log("\n"+formatOptimizationStats(optimized.stats));
 console.log("\nIR optimization successful.");
}else if(command==="bytecode"||command==="run"){
 if(command==="run") ir=optimizeIR(ir).program;
 const bytecode=generateBytecode(ir);
 if(command==="bytecode"){
  console.log(formatBytecode(bytecode));
  console.log("\nBytecode generation successful.");
 }else{
  console.log("Executing Q-Lite bytecode:\n");
  const result=new QLRuntime().execute(bytecode,{onOutput:value=>console.log("=>",value)});
  console.log(`\nExecution successful (${result.steps} VM steps).`);
 }
}else{
 console.log(formatIR(ir));
 console.log("\nIR generation successful.");
}}catch(e){if(e instanceof LexerError){console.error(`Lexer error: ${e.message}`);process.exitCode=1;return;}if(e instanceof AggregateError){console.error("Parser errors:");e.errors.forEach(x=>console.error(`  ${x instanceof Error?x.message:String(x)}`));process.exitCode=1;return;}if(e instanceof Error&&e.name==="ParseError"){console.error(`Parser error: ${e.message}`);process.exitCode=1;return;}throw e;}}
run().catch(e=>{console.error(e instanceof Error?e.message:String(e));process.exitCode=1;});
