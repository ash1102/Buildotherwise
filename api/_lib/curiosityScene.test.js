import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCuriosityScene,validateSceneInput,handleCompanion,resetRateLimit} from './companion.js';
const scene={scene:"The community garden has two identical raised beds, but one is covered in tiny tracks.",instincts:["Compare the soil","Watch for animals","Look up track shapes"],consequences:["Only one bed has loose soil.","A small bird lands near the tracks.","Several creatures leave similar shapes."],reflectionNote:"Which clue would you follow?"};
test('scene response validates choices and rejects repeats',()=>{
  assert.deepEqual(parseCuriosityScene(JSON.stringify(scene)),scene);
  assert.equal(parseCuriosityScene(JSON.stringify(scene),[{scene:scene.scene}]),null);
  assert.equal(parseCuriosityScene(JSON.stringify({...scene,instincts:["A","A","B"]})),null);
  assert.equal(validateSceneInput({title:"Nature",topic:"a".repeat(301),prior:[]}),null);
});
test('curiosity generation requires authentication and consent',async()=>{
  const rawBody=JSON.stringify({mode:"curiosity_scene",title:"Nature"});
  const env={GEMINI_API_KEY:"test"};
  assert.equal((await handleCompanion({rawBody,auth:null,env,fetchImpl:fetch})).status,401);
  assert.equal((await handleCompanion({rawBody,auth:{user:{id:"test"}},env,fetchImpl:fetch})).status,400);
});
test('curiosity generation sends bounded history and returns a structured fictional scene',async()=>{
  resetRateLimit();
  let request;
  const fetchImpl=async(url,init)=>{request=JSON.parse(init.body);return {ok:true,status:200,json:async()=>({candidates:[{finishReason:"STOP",content:{parts:[{text:JSON.stringify(scene)}]}}]})}};
  const prior=[{scene:"Earlier garden situation",reaction:"Compare leaves"}];
  const response=await handleCompanion({rawBody:JSON.stringify({mode:"curiosity_scene",title:"Nature",topic:"Gardening",prior,sampleConsent:true}),auth:{user:{id:"test"}},env:{GEMINI_API_KEY:"test"},fetchImpl});
  assert.equal(response.status,200);
  assert.deepEqual((await response.json()).scene,scene);
  assert.deepEqual(JSON.parse(request.contents[0].parts[0].text).prior,prior);
  assert.equal(request.generationConfig.responseMimeType,"application/json");
});
