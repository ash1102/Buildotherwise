import test from "node:test";
import assert from "node:assert/strict";
import { starterMap } from "./lifeMapStarters.js";
test("seed only personal saved words; separate activity, dedupe, no inferred edges",()=>{
const answers={"M2-L3#9":"Try repairs","M2-L2#1":"Watched a repair","M2-L2#2":"Enjoyed the process"};
const map=starterMap([{id:"x",body:"Try repairs"},{id:"y",body:"Fictional: invented"}],answers,()=> "Try repairs");
assert.equal(map.threads.length,2);assert.equal(map.placeless.length,1);
assert.equal(map.threads[0].discovery_id,"x");assert.ok([...map.threads,...map.placeless].every(x=>x.links.length===0));
});
