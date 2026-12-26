import {isBoundedJsonObject,JsonObjectInputError,type JsonObjectBudget} from '@plasius/api/json-objects';
import common = require('@plasius/api/json-objects');
const policy:JsonObjectBudget={maxBytes:128,maxDepth:4,maxNodes:64,maxArrayLength:8,maxObjectKeys:8,maxKeyLength:32,maxStringLength:64};
const raw:unknown='{}';if(isBoundedJsonObject(raw,policy)){const exact:string=raw;void exact;}
const accepted:boolean=common.isBoundedJsonObject('{}',policy);const code:string=new JsonObjectInputError().code;void accepted;void code;
// @ts-expect-error policy keys remain numeric
isBoundedJsonObject('{}',{...policy,maxNodes:'many'});
