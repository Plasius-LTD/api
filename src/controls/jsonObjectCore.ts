import {field} from '@plasius/schema';
/** Explicit structural budgets for an untrusted JSON object, never business authority. */
export interface JsonObjectBudget {maxBytes:number;maxDepth:number;maxNodes:number;maxArrayLength:number;maxObjectKeys:number;maxKeyLength:number;maxStringLength:number}
const integer=(max:number)=>field.number().required().validator(value=>Number.isSafeInteger(value)&&value>=1&&value<=max);
export const jsonObjectBudgetShape={maxBytes:integer(262144),maxDepth:integer(32),maxNodes:integer(20000),maxArrayLength:integer(4096),maxObjectKeys:integer(1024),maxKeyLength:integer(1024),maxStringLength:integer(262144)};
export function validJsonObject(raw:unknown,budget:JsonObjectBudget):raw is string {
  if(typeof raw!=='string'||raw.length>budget.maxBytes||new TextEncoder().encode(raw).byteLength>budget.maxBytes)return false;
  try{
    const root:unknown=JSON.parse(raw);if(root===null||typeof root!=='object'||Array.isArray(root))return false;let nodes=0;
    const visit=(value:unknown,depth:number):boolean=>{
      if(++nodes>budget.maxNodes||depth>budget.maxDepth)return false;
      if(Array.isArray(value))return value.length<=budget.maxArrayLength&&value.every(item=>visit(item,depth+1));
      if(value!==null&&typeof value==='object'){const keys=Object.keys(value);return keys.length<=budget.maxObjectKeys&&keys.every(key=>key.length<=budget.maxKeyLength&&!['__proto__','constructor','prototype'].includes(key)&&visit((value as Record<string,unknown>)[key],depth+1));}
      return value===null||typeof value==='boolean'||typeof value==='number'&&Number.isFinite(value)||typeof value==='string'&&value.length<=budget.maxStringLength;
    };
    return visit(root,0);
  }catch{return false;}
}
