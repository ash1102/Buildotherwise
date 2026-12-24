import test from "node:test";
import assert from "node:assert/strict";
import { groupRepeatedAnswers } from "./journal.js";
const answer=(id,code,field,body)=>({id,kind:"lesson",lesson_code:code,prompt:code+"#"+field,body});
test("groups identical lesson copies without mutating entries",()=>{
 const rows=[answer("a","M4-L1","2","Same thought"),answer("b","M4-L1","statement","Same thought"),answer("c","M4-L2","statement","Same thought"),answer("d","M4-L3","4","Revised thought")];
 const grouped=groupRepeatedAnswers(rows);assert.equal(grouped.length,2);assert.deepEqual(grouped[0].repeatedSources.map(x=>x.id),["b","c"]);assert.equal(rows[0].repeatedSources,undefined);
});
test("preserves personal entries and linked roots",()=>{
 const rows=[answer("a","M1-L1","connection","Same"),answer("b","M1-L3","1","Same"),{id:"follow",kind:"lesson",body:"More",follow_up_of:"b"},{id:"personal",kind:"free",body:"Same"}];
 assert.equal(groupRepeatedAnswers(rows).length,4);
});
