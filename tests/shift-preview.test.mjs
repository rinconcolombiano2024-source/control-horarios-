import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";
const source = await readFile(new URL("../src/shift-preview.ts",import.meta.url),"utf8");
const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}});
const {calculateShiftMinutes}=await import("data:text/javascript,"+encodeURIComponent(outputText));
test("local shift calculator handles day and overnight without payroll or persistence",()=>{
 assert.deepEqual(calculateShiftMinutes("08:00","16:00","30"),{grossMinutes:480,netMinutes:450,overnight:false});
 assert.deepEqual(calculateShiftMinutes("22:30","06:15","45"),{grossMinutes:465,netMinutes:420,overnight:true});
 for(const input of [["08:00","08:00","0"],["24:00","06:00","0"],["08:60","09:00","0"],["08:00","09:00","61"],["08:00","09:00","-1"],["08:00","09:00","0.5"],["","09:00","0"]]) assert.equal(calculateShiftMinutes(...input),null);
 assert.deepEqual(calculateShiftMinutes("08:00","09:00","60"),{grossMinutes:60,netMinutes:0,overnight:false});
});
