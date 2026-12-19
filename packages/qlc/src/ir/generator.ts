import type { Program, Statement, Expression, SourceLocation } from "../ast/nodes.js";
import type { IRInstruction, IRProgram } from "./instructions.js";
export class IRGenerator {
 private loopStack: Array<{breakLabel:string; continueLabel:string}> = [];
 private instructions: IRInstruction[]=[]; private temporary=0; private label=0;
 generate(program: Program): IRProgram {
  this.instructions=[]; this.temporary=0; this.label=0; this.loopStack=[];
  const functions = program.statements.filter((s) => s.kind === "FunctionDeclaration");
  const main = program.statements.filter((s) => s.kind !== "FunctionDeclaration");
  const mainLabel = "__ql_main";
  if (functions.length) this.instructions.push({ op: "jump", target: mainLabel, location: program.location });
  for (const fn of functions) this.statement(fn);
  if (functions.length) this.instructions.push({ op: "label", name: mainLabel, location: program.location });
  for (const s of main) this.statement(s);
  return {kind:"IRProgram",instructions:[...this.instructions]};
 }
 private statement(n: Statement): void {
  switch(n.kind){
   case "FunctionDeclaration": {
    this.instructions.push({ op: "function", name: n.name.lexeme, parameters: n.parameters.map((p) => p.name.lexeme), location: n.location });
    n.parameters.forEach((p, index) => this.instructions.push({ op: "param", index, name: p.name.lexeme, location: n.location }));
    this.statement(n.body);
    const last = this.instructions[this.instructions.length - 1];
    if (!last || last.op !== "return") this.instructions.push({ op: "return", value: "null", location: n.location });
    return;
   }
   case "ReturnStatement": {
    const value = n.expression ? this.expression(n.expression) : "null";
    this.instructions.push({ op: "return", value, location: n.location }); return;
   }
   case "AssignmentStatement": { const v=this.expression(n.value); this.instructions.push({op:"store",name:n.name.lexeme,value:v,declaration:"set",location:n.location}); return; }
   case "BreakStatement": { const loop=this.loopStack[this.loopStack.length-1]; if(loop)this.instructions.push({op:"jump",target:loop.breakLabel,location:n.location}); return; }
   case "ContinueStatement": { const loop=this.loopStack[this.loopStack.length-1]; if(loop)this.instructions.push({op:"jump",target:loop.continueLabel,location:n.location}); return; }
   case "ForStatement": {
    if(n.initializer)this.statement(n.initializer);
    const start=this.newLabel("for"), update=this.newLabel("for_update"), end=this.newLabel("endfor");
    this.instructions.push({op:"label",name:start,location:n.location});
    if(n.condition){const c=this.expression(n.condition);this.instructions.push({op:"branch_false",condition:c,target:end,location:n.location});}
    this.loopStack.push({breakLabel:end,continueLabel:update}); this.statement(n.body); this.loopStack.pop();
    this.instructions.push({op:"label",name:update,location:n.location}); if(n.update)this.statement(n.update);
    this.instructions.push({op:"jump",target:start,location:n.location},{op:"label",name:end,location:n.location}); return;
   }
   case "RepeatStatement": {
    const start=this.newLabel("repeat"), check=this.newLabel("repeat_check"), end=this.newLabel("endrepeat"); this.instructions.push({op:"label",name:start,location:n.location});
    this.loopStack.push({breakLabel:end,continueLabel:check}); this.statement(n.body); this.loopStack.pop();
    this.instructions.push({op:"label",name:check,location:n.location}); const c=this.expression(n.condition); this.instructions.push({op:"branch_false",condition:c,target:start,location:n.location},{op:"label",name:end,location:n.location}); return;
   }
   case "VariableDeclaration": { const v=this.expression(n.initializer); this.instructions.push({op:"store",name:n.name.lexeme,value:v,declaration:n.declarationKind,location:n.location}); return; }
   case "EmitStatement": { const v=this.expression(n.expression); this.instructions.push({op:"emit",value:v,location:n.location}); return; }
   case "ExpressionStatement": this.expression(n.expression); return;
   case "BlockStatement": for(const s of n.statements)this.statement(s); return;
   case "IfStatement": { const c=this.expression(n.condition), el=this.newLabel("else"), end=this.newLabel("endif"); this.instructions.push({op:"branch_false",condition:c,target:n.elseBranch?el:end,location:n.location}); this.statement(n.thenBranch); if(n.elseBranch){this.instructions.push({op:"jump",target:end,location:n.location},{op:"label",name:el,location:n.location});this.statement(n.elseBranch);} this.instructions.push({op:"label",name:end,location:n.location}); return; }
   case "MatchStatement": {
    const subject=this.expression(n.expression), end=this.newLabel("match_end");
    for(const c of n.cases){
      const next=this.newLabel("match_next"); let condition:string="";
      const literal=(v:import("../ast/nodes.js").LiteralExpression)=>{const t=this.newTemp();this.instructions.push({op:"const",result:t,value:v.raw,location:v.location});return t;};
      const equal=(v:import("../ast/nodes.js").LiteralExpression)=>{const r=this.newTemp(),k=literal(v);this.instructions.push({op:"binary",result:r,operator:"==",left:subject,right:k,location:c.location});return r;};
      switch(c.pattern.kind){
       case "LiteralMatchPattern": condition=equal(c.pattern.value); break;
       case "MultipleMatchPattern": {let acc=equal(c.pattern.values[0]!); for(const v of c.pattern.values.slice(1)){const e=equal(v),r=this.newTemp();this.instructions.push({op:"binary",result:r,operator:"or",left:acc,right:e,location:c.location});acc=r;} condition=acc;break;}
       case "RangeMatchPattern": {const lo=literal(c.pattern.start),hi=literal(c.pattern.end),a=this.newTemp(),b=this.newTemp(),r=this.newTemp();this.instructions.push({op:"binary",result:a,operator:">=",left:subject,right:lo,location:c.location},{op:"binary",result:b,operator:"<=",left:subject,right:hi,location:c.location},{op:"binary",result:r,operator:"and",left:a,right:b,location:c.location});condition=r;break;}
       case "BindingMatchPattern": this.instructions.push({op:"store",name:c.pattern.name.lexeme,value:subject,declaration:"set",location:c.location}); condition=this.booleanConstant(true,c.location); break;
       case "WildcardMatchPattern": condition=this.booleanConstant(true,c.location); break;
      }
      if(c.guard){const g=this.expression(c.guard),r=this.newTemp();this.instructions.push({op:"binary",result:r,operator:"and",left:condition,right:g,location:c.location});condition=r;}
      this.instructions.push({op:"branch_false",condition,target:next,location:c.location});this.statement(c.body);this.instructions.push({op:"jump",target:end,location:c.location},{op:"label",name:next,location:c.location});
    }
    if(n.defaultBranch)this.statement(n.defaultBranch);
    this.instructions.push({op:"label",name:end,location:n.location}); return;
   }
   case "WhileStatement": { const start=this.newLabel("while"),end=this.newLabel("endwhile"); this.instructions.push({op:"label",name:start,location:n.location}); const c=this.expression(n.condition); this.instructions.push({op:"branch_false",condition:c,target:end,location:n.location}); this.loopStack.push({breakLabel:end,continueLabel:start}); this.statement(n.body); this.loopStack.pop(); this.instructions.push({op:"jump",target:start,location:n.location},{op:"label",name:end,location:n.location}); return; }
  }
 }
 private expression(n: Expression): string {
  switch(n.kind){
   case "LiteralExpression": {const r=this.newTemp();this.instructions.push({op:"const",result:r,value:n.raw,location:n.location});return r;}
   case "IdentifierExpression": {const r=this.newTemp();this.instructions.push({op:"load",result:r,name:n.name.lexeme,location:n.location});return r;}
   case "GroupingExpression": return this.expression(n.expression);
   case "UnaryExpression": {const a=this.expression(n.right),r=this.newTemp();this.instructions.push({op:"unary",result:r,operator:n.operator.lexeme,operand:a,location:n.location});return r;}
   case "BinaryExpression": {const l=this.expression(n.left),rr=this.expression(n.right),r=this.newTemp();this.instructions.push({op:"binary",result:r,operator:n.operator.lexeme,left:l,right:rr,location:n.location});return r;}
   case "CallExpression": {const callee=n.callee.kind==="IdentifierExpression"?n.callee.name.lexeme:this.expression(n.callee),args=n.args.map(a=>this.expression(a)),r=this.newTemp();this.instructions.push({op:"call",result:r,callee,args,location:n.location});return r;}
  }
 }
 private booleanConstant(value:boolean,location:SourceLocation):string{const t=this.newTemp();this.instructions.push({op:"const",result:t,value:String(value),location});return t;}
 private newTemp():string{return `%t${this.temporary++}`;} private newLabel(p:string):string{return `${p}_${this.label++}`;}
}
export function generateIR(program:Program):IRProgram{return new IRGenerator().generate(program);}
function loc(p:SourceLocation):string{return `; ${p.line}:${p.column}`;}
export function formatIR(program:IRProgram):string{const out=["Q-Lite IR v0.1",""];for(const i of program.instructions){const l=loc(i.location);switch(i.op){case "const":out.push(`  ${i.result} = const ${i.value} ${l}`);break;case "load":out.push(`  ${i.result} = load ${i.name} ${l}`);break;case "unary":out.push(`  ${i.result} = ${i.operator} ${i.operand} ${l}`);break;case "binary":out.push(`  ${i.result} = ${i.left} ${i.operator} ${i.right} ${l}`);break;case "call":out.push(`  ${i.result} = call ${i.callee}(${i.args.join(", ")}) ${l}`);break;case "store":out.push(`  store ${i.name}, ${i.value} [${i.declaration}] ${l}`);break;case "emit":out.push(`  emit ${i.value} ${l}`);break;case "label":out.push(`${i.name}: ${l}`);break;case "branch_false":out.push(`  branch_false ${i.condition}, ${i.target} ${l}`);break;case "jump":out.push(`  jump ${i.target} ${l}`);break;case "function":out.push(`function ${i.name}(${i.parameters.join(", ")}) ${l}`);break;case "param":out.push(`  param ${i.index}, ${i.name} ${l}`);break;case "return":out.push(`  return ${i.value} ${l}`);break;}}return out.join("\n");}
