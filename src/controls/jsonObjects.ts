import {createSchema} from '@plasius/schema';
import {jsonObjectBudgetShape,validJsonObject,type JsonObjectBudget} from './jsonObjectCore.js';
export type {JsonObjectBudget} from './jsonObjectCore.js';
export class JsonObjectInputError extends TypeError {
  readonly code='INVALID_JSON_OBJECT_BUDGET';
  constructor(){super('Invalid JSON object budget.');this.name='JsonObjectInputError';}
}
const schema=createSchema(jsonObjectBudgetShape,'PlasiusApiJsonObjects.Budget',{unknownFields:'reject',schemaValidator:(_value,context)=>Boolean(context&&!context.wasProvided('type')&&!context.wasProvided('version'))});
/** Bounded synchronous native parsing, no I/O or business authority. Exact input bytes are retained. */
export function isBoundedJsonObject(value:unknown,budget:JsonObjectBudget):value is string {
  try {
    const parsed=schema.validate(budget);
    if(!parsed.valid)throw new JsonObjectInputError();
    return validJsonObject(value,parsed.value as JsonObjectBudget);
  }catch{throw new JsonObjectInputError();}
}
