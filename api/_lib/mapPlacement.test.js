import test from 'node:test';
import assert from 'node:assert/strict';
import {parseMapPlacement,validateMapPlacement,handleCompanion,resetRateLimit} from './companion.js';
const nodes=[{id:"a",text:"I liked comparing two bike repairs",section:"placeless"}];
const result={label:"Comparing repair methods",section:"threads",reason:"A question about how repairs work.",links:[{id:"a",reason:"Both entries mention comparing repair methods."}],question:"Would another repair differ?"};
test('map suggestions reject unknown nodes and inappropriate areas',()=>{
  assert.deepEqual(parseMapPlacement(JSON.stringify(result),nodes),result);
  assert.equal(parseMapPlacement(JSON.stringify({...result,links:[{id:"missing",reason:"No"}]}),nodes),null);
  assert.equal(parseMapPlacement(JSON.stringify({...result,section:"identity"}),nodes),null);
  assert.equal(validateMapPlacement({entry:"",nodes}),null);
});
test('map suggestions use selected context only',async()=>{
  resetRateLimit();
  let request;
  const fetchImpl=async(url,init)=>{request=JSON.parse(init.body);return {ok:true,status:200,json:async()=>({candidates:[{finishReason:"STOP",content:{parts:[{text:JSON.stringify(result)}]}}]})}};
  const rawBody=JSON.stringify({mode:"map_placement",sampleConsent:true,entry:"I wonder how repairs differ",nodes});
  const res=await handleCompanion({rawBody,auth:{user:{id:"test-map"}},env:{GEMINI_API_KEY:"test"},fetchImpl});
  assert.equal(res.status,200);
  assert.deepEqual((await res.json()).placement,result);
  assert.deepEqual(JSON.parse(request.contents[0].parts[0].text).nodes,nodes);
});
