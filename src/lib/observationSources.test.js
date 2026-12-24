import test from "node:test";
import assert from "node:assert/strict";
import {keptObservationRows,savedWorkbookObservations,uniqueObservations} from "./observationSources.js";
test("saved observations exclude flags and duplicates, preserve actual words",()=>{
 const rows=savedWorkbookObservations([{key:"M1-L1#finished",value:"2026-12-24T07:00:13.274Z"},{key:"M1-L1#notice-route",value:"Something I'm curious about"},{key:"M1-L1#connection",value:"I enjoy teaching"},{key:"M1-L3#1",value:"I enjoy teaching"},{key:"M3-L1#focus",value:"choice"}]);
 assert.deepEqual(rows.map(x=>x.value),["I enjoy teaching"]);
});
test("kept scenes remain labeled as imagined and stopped records stay out",()=>{
 const rows=keptObservationRows([{id:"a",body:"A question about engines",source:{type:"curiosity_scene"}},{id:"b",body:"Not for me",decision:"Stop"},{id:"c",body:"A question about engines"}]);
 assert.equal(rows.length,1);assert.match(rows[0].label,/imagined/);
});
