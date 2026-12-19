import type { QLValue } from "../bytecode/instructions.js";

export type Builtin = (args: QLValue[]) => QLValue;

function arity(name:string,args:QLValue[],min:number,max=min):void {
  if(args.length<min||args.length>max) throw new Error(`${name}() expects ${min===max?min:`${min} to ${max}`} argument(s), received ${args.length}`);
}
function numberArg(name:string,args:QLValue[],index:number):number {
  const value=args[index];
  if(typeof value!=="number"||!Number.isFinite(value)) throw new Error(`${name}() argument ${index+1} must be a finite number`);
  return value;
}
function stringArg(name:string,args:QLValue[],index:number):string {
  const value=args[index];
  if(typeof value!=="string") throw new Error(`${name}() argument ${index+1} must be a string`);
  return value;
}
const math:Record<string,Builtin>={
 abs:a=>{arity("abs",a,1);return Math.abs(numberArg("abs",a,0));},
 sqrt:a=>{arity("sqrt",a,1);const n=numberArg("sqrt",a,0);if(n<0)throw new Error("sqrt() argument must be non-negative");return Math.sqrt(n);},
 floor:a=>{arity("floor",a,1);return Math.floor(numberArg("floor",a,0));},
 ceil:a=>{arity("ceil",a,1);return Math.ceil(numberArg("ceil",a,0));},
 round:a=>{arity("round",a,1);return Math.round(numberArg("round",a,0));},
 min:a=>{arity("min",a,1,32);return Math.min(...a.map((_,i)=>numberArg("min",a,i)));},
 max:a=>{arity("max",a,1,32);return Math.max(...a.map((_,i)=>numberArg("max",a,i)));},
 pow:a=>{arity("pow",a,2);return Math.pow(numberArg("pow",a,0),numberArg("pow",a,1));},
};
const strings:Record<string,Builtin>={
 len:a=>{arity("len",a,1);return stringArg("len",a,0).length;},
 upper:a=>{arity("upper",a,1);return stringArg("upper",a,0).toUpperCase();},
 lower:a=>{arity("lower",a,1);return stringArg("lower",a,0).toLowerCase();},
 trim:a=>{arity("trim",a,1);return stringArg("trim",a,0).trim();},
 contains:a=>{arity("contains",a,2);return stringArg("contains",a,0).includes(stringArg("contains",a,1));},
 startsWith:a=>{arity("startsWith",a,2);return stringArg("startsWith",a,0).startsWith(stringArg("startsWith",a,1));},
 endsWith:a=>{arity("endsWith",a,2);return stringArg("endsWith",a,0).endsWith(stringArg("endsWith",a,1));},
 substring:a=>{arity("substring",a,2,3);const s=stringArg("substring",a,0),start=numberArg("substring",a,1),end=a.length===3?numberArg("substring",a,2):undefined;if(!Number.isInteger(start)||(end!==undefined&&!Number.isInteger(end)))throw new Error("substring() indexes must be integers");return s.substring(start,end);},
 replace:a=>{arity("replace",a,3);return stringArg("replace",a,0).replaceAll(stringArg("replace",a,1),stringArg("replace",a,2));},
};
const builtins:Record<string,Builtin>={...math,...strings};
export function getStandardLibraryNames():string[]{return Object.keys(builtins).sort();}
export function callStandardLibrary(name:string,args:QLValue[]):QLValue {
 const fn=builtins[name];
 if(!fn) throw new Error(`Unknown standard-library function: ${name}`);
 const result=fn(args);
 if(typeof result==="number"&&!Number.isFinite(result)) throw new Error(`${name}() produced a non-finite number`);
 return result;
}
