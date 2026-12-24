import React, { useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { useSyncStatus } from "@/lib/accountSync";
import { getProgressUserId } from "@/lib/progressScope";
import { useStore, readStore, writeStore } from "@/lib/store";
import { useAnswers } from "@/lib/workbook";
import { supabase, USE_SUPABASE } from "@/api/supabaseCompat";
import { MessageCircle } from "lucide-react";

export const SCENES = {
  "repair": {
    "scene": "A drawer keeps sticking even after someone has emptied it. The owner is ready to replace it.",
    "instincts": [
      "Check where it catches",
      "Look at how the runners fit together",
      "Ask the owner when it started"
    ],
    "reflectionNote": "Notice which part of figuring it out appeals to you.",
    "reflectionNotes": [
      "You chose to inspect the symptom.",
      "You chose to understand how parts fit together.",
      "You chose to ask about the history."
    ]
  },
  "design": {
    "scene": "A notice for a neighborhood event is full of useful information, but people keep missing the date. You can change one thing.",
    "instincts": [
      "Make the date stand out",
      "Watch someone read it first",
      "Ask what the organizer most wants people to know"
    ],
    "reflectionNote": "You might be drawn to clarity, how people respond, or understanding the purpose.",
    "reflectionNotes": [
      "You focused on making a detail easier to find.",
      "You focused on how another person interacts with information.",
      "You focused on understanding the purpose of the message."
    ]
  },
  "community": {
    "scene": "A shared noticeboard has requests for help, offers, and events tangled together. Someone wants to make it more useful.",
    "instincts": [
      "Connect two people with matching needs",
      "Rearrange the board",
      "Ask what people wish it included"
    ],
    "reflectionNote": "There are different ways to contribute to the same community.",
    "reflectionNotes": [
      "You looked for a connection between people.",
      "You looked for a clearer arrangement.",
      "You looked for what people need."
    ]
  },
  "nature": {
    "scene": "You notice two plants growing beside each other, but one looks very different. You have a moment to look closer.",
    "instincts": [
      "Compare their leaves",
      "Look for differences in light or water",
      "Find out what species they are"
    ],
    "reflectionNote": "Which part of the mystery would you enjoy following?",
    "reflectionNotes": [
      "You chose to compare details.",
      "You chose to explore the conditions around the plants.",
      "You chose to investigate what the plants are."
    ]
  },
  "sound": {
    "scene": "A familiar sound changes when you move across a room. You have a chance to find out what changed.",
    "instincts": [
      "Listen from different spots",
      "Look for what reflects or absorbs sound",
      "Ask someone else what they hear"
    ],
    "reflectionNote": "Your attention might be on patterns, the environment, or another perspective.",
    "reflectionNotes": [
      "You chose to compare how the sound changes.",
      "You chose to investigate its surroundings.",
      "You chose to compare another person's experience."
    ]
  },
  "making": {
    "scene": "A friend needs something to hold a phone upright and has several ordinary objects nearby. There is no need to buy anything.",
    "instincts": [
      "Try combining two objects",
      "Sketch a few possibilities",
      "Look for an existing object that already works"
    ],
    "reflectionNote": "Which approach is most interesting to you?",
    "reflectionNotes": [
      "You chose to experiment with materials.",
      "You chose to imagine different designs.",
      "You chose to look for a resource that already exists."
    ]
  },
  "behavior": {
    "scene": "Two people get the same feedback; one feels encouraged and the other dismissed. You overhear both reactions.",
    "instincts": [
      "Compare the wording and context",
      "Imagine each person's perspective",
      "Ask what each expected to hear"
    ],
    "reflectionNote": "Different explanations are possible; what would make you curious enough to investigate?",
    "reflectionNotes": [
      "You chose to investigate context.",
      "You chose to consider different perspectives.",
      "You chose to learn about expectations."
    ]
  },
  "food": {
    "scene": "Two people use the same ingredients but get different results. You have a chance to find out why.",
    "instincts": [
      "Compare the method",
      "Ask what each person changed",
      "Look for the effect of one ingredient"
    ],
    "reflectionNote": "You might enjoy the process, the variations, or understanding the result.",
    "reflectionNotes": [
      "You chose to compare processes.",
      "You chose to learn from the people involved.",
      "You chose to isolate one variable."
    ]
  },
  "tech": {
    "scene": "A calendar app keeps showing an event at the wrong local time. Someone wants to understand what happened.",
    "instincts": [
      "Compare the settings",
      "Trace the information through the app",
      "Ask what the person was trying to do"
    ],
    "reflectionNote": "Your reaction gives you something to explore about the way you approach problems.",
    "reflectionNotes": [
      "You chose to check how it is configured.",
      "You chose to trace how information moves.",
      "You chose to understand what the person needs."
    ]
  },
  "stories": {
    "scene": "Two people describe the same strange incident in completely different ways. You could turn it into a short account.",
    "instincts": [
      "Find what both accounts agree on",
      "Imagine how the two viewpoints change the story",
      "Choose the detail that makes it compelling"
    ],
    "reflectionNote": "Notice what attracts you: evidence, perspective, or expression.",
    "reflectionNotes": [
      "You chose to compare evidence.",
      "You chose to explore differing perspectives.",
      "You chose to consider how to communicate the story."
    ]
  },
  "systems": {
    "scene": "A group keeps missing deliveries even though everyone is working hard. The same mix-up happens twice.",
    "instincts": [
      "Trace where information gets lost",
      "Ask each person how the process works",
      "Sketch a simpler sequence"
    ],
    "reflectionNote": "Which aspect of the system makes you want to keep looking?",
    "reflectionNotes": [
      "You chose to trace the flow of information.",
      "You chose to learn from people in the system.",
      "You chose to explore a different structure."
    ]
  },
  "movement": {
    "scene": "You see a simple movement demonstrated three different ways. Each version has a different rhythm and purpose.",
    "instincts": [
      "Notice the differences in timing",
      "Imagine how the movement feels",
      "Explore how changing one element affects the result"
    ],
    "reflectionNote": "You can explore with your eyes, imagination, or comfortable movement.",
    "reflectionNotes": [
      "You chose to compare timing.",
      "You chose to imagine the experience.",
      "You chose to explore variation."
    ]
  },
  "services": {
    "scene": "A neighbor has found three pages about a service but cannot tell which one applies. You have time to help them make sense of it.",
    "instincts": [
      "Check the eligibility details",
      "Make a clear comparison",
      "Ask what they actually need"
    ],
    "reflectionNote": "You might enjoy finding information, making it useful, or understanding another person.",
    "reflectionNotes": [
      "You chose to verify facts.",
      "You chose to clarify information.",
      "You chose to understand someone's needs."
    ]
  },
  "organizing": {
    "scene": "A small kitchen counter is crowded every morning: the coffee mugs are hard to reach, and the keys keep getting lost. You have five minutes to make the space easier to use without buying anything.",
    "instincts": [
      "Watch how someone uses the counter",
      "Move the everyday items within easy reach",
      "Ask what keeps getting in the way"
    ],
    "reflectionNote": "Notice whether the process, the clarity, or helping someone is the interesting part.",
    "reflectionNotes": [
      "You chose to observe how the space is used.",
      "You chose to try a new arrangement.",
      "You chose to find out what makes the space frustrating."
    ]
  },
  "investigating": {
    "scene": "Two explanations are offered for why a familiar object stopped working. Neither has been checked yet.",
    "instincts": [
      "Look for a detail that distinguishes them",
      "Find a reliable explanation",
      "Ask someone what they would check first"
    ],
    "reflectionNote": "What kind of investigation would you want to continue?",
    "reflectionNotes": [
      "You chose to distinguish explanations.",
      "You chose to look for reliable information.",
      "You chose to learn from another person's approach."
    ]
  },
  "own": {
    "scene": "Imagine a moment involving something you've wondered about. You have a chance to see a little more of how it works.",
    "instincts": [
      "Try a small part myself",
      "Watch how someone else approaches it",
      "Ask a question about what interests me"
    ],
    "reflectionNote": "Your choice is a starting point you can change.",
    "reflectionNotes": [
      "You chose to start by doing.",
      "You chose to start by watching.",
      "You chose to start by asking."
    ]
  }
};


const HISTORY = "curiositySceneHistory";
const SETTINGS = "curiositySceneSettings";
const inFlight = new Map();
const OTHER = "Something else / still curious";
const consentKey = id => "entrepalooza-ai-notice-v1:" + id;
const scoped = (key,userId) => key + "::user::" + userId;
const allHistory = userId => Object.values(readStore(scoped(HISTORY,userId),{}) || {});
function remember(userId,key,entry) {
  if (!userId || getProgressUserId() !== userId) return;
  const storeKey = scoped(HISTORY,userId);
  const old = readStore(storeKey,{}) || {};
  writeStore(HISTORY,{...old,[key]:{...entry,at:Date.now()}});
}
function legacyHistory(answers) {
  return Object.entries(SCENES).flatMap(([id,s])=>{
    const reaction=answers["M1-L1#scene-"+id];
    return reaction ? [{id,scene:s.scene,reaction,instincts:s.instincts}] : [];
  });
}
function priorScenes(userId,answers,sceneId) {
  const items=[...allHistory(userId).sort((a,b)=>b.at-a.at),...legacyHistory(answers)];
  // Recent scenes plus same-interest encounters first. Do not send journal or workbook free text.
  const ordered=[...items.filter(x=>x.id===sceneId),...items];
  const unique=new Map();
  for(const item of ordered) if(item.scene&&!unique.has(item.scene)) unique.set(item.scene,{scene:item.scene.slice(0,750),reaction:typeof item.reaction==="string"&&item.instincts?.includes(item.reaction)?item.reaction.slice(0,180):""});
  return [...unique.values()].slice(0,12);
}
async function generateScene(userId,key,title,id,topic,answers) {
  const requestKey=userId+":"+key;
  if (!inFlight.has(requestKey)) inFlight.set(requestKey,(async()=>{
    const {data:{session}}=await supabase.auth.getSession();
    if(!session?.access_token||session.user?.id!==userId) throw Error("Sign in again.");
    const prior=priorScenes(userId,answers,id);
    const response=await fetch("/api/discoveryCompanion",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify({mode:"curiosity_scene",title,topic,prior,sampleConsent:true})});
    const data=await response.json();
    if(!response.ok||!data.ok||!data.scene)throw Error("Couldn't prepare a fresh scene.");
    return data.scene;
  })().finally(()=>inFlight.delete(requestKey)));
  return inFlight.get(requestKey);
}
export function CuriosityScene({ id, title, scene, instincts, reflectionNote, savedReaction, onReaction, source="workbook", round=0, onScene }) {
  const {user,isAuthenticated}=useAuth();
  const userId=isAuthenticated&&user?.id?String(user.id):"";
  const sync=useSyncStatus();
  const answers=useAnswers();
  useStore(HISTORY,{});
  useStore(SETTINGS,{});
  const settings=userId?readStore(scoped(SETTINGS,userId),{}):{};
  const key=source+":"+id+":"+round;
  const example=SCENES[id]||SCENES.own;
  const alternate = id==="nature" && source==="quick" ? {scene:"On a walk, you find a patch of bare ground surrounded by tiny round holes. A few ants move in and out, but one hole is much larger than the others. What would you investigate?",instincts:["Watch which creatures enter each hole","Compare the soil around the holes","Look up what makes holes that size"],consequences:["You notice the ants avoid the largest hole.","The soil by the larger opening is piled in a different shape.","You find several possible explanations, but none is confirmed."],reflectionNote:"Which clue would you want to follow?"} : id==="nature" && source==="sampler" ? {scene:"After a rainstorm, a sidewalk is covered in earthworms, but the grass beside it is almost empty. You have a few minutes to look for clues.",instincts:["Compare the ground on both sides","Watch where the worms move","Look up why worms surface after rain"],consequences:["The edge of the grass is still soaked with water.","Some worms move toward shade rather than back into the soil.","You find several explanations involving moisture and movement."],reflectionNote:"What would help you distinguish those explanations?"} : null;
  const fallback=alternate||{scene:scene||example.scene,instincts:instincts||example.instincts,reflectionNote:reflectionNote||example.reflectionNote,consequences:example.reflectionNotes};
  const stored=userId&&getProgressUserId()===userId?readStore(scoped(HISTORY,userId),{})?.[key]:null;
  const current=stored||fallback;
  const [localReaction,setLocalReaction]=useState("");
  const reaction=stored?.reaction??savedReaction??localReaction;
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [topic,setTopic]=useState("");
  const [expanded,setExpanded]=useState(false);
  const [consent,setConsent]=useState(()=>{try{return Boolean(userId&&localStorage.getItem(consentKey(userId))==="yes");}catch{return false;}});
  const [attempted,setAttempted]=useState("");
  const aiAvailable=Boolean(USE_SUPABASE&&userId);
  const ready=Boolean(userId&&sync!=="loading"&&sync!=="idle");
  useEffect(()=>{const refresh=()=>{try{setConsent(Boolean(userId&&localStorage.getItem(consentKey(userId))==="yes"));}catch{setConsent(false);}};refresh();window.addEventListener("entrepalooza:ai-consent",refresh);return()=>window.removeEventListener("entrepalooza:ai-consent",refresh);},[userId]);
  function accept(){
    try{localStorage.setItem(consentKey(userId),"yes");}catch{}
    setConsent(true);window.dispatchEvent(new Event("entrepalooza:ai-consent"));
  }
  function install(value,reacted=""){
    remember(userId,key,{...value,id,source,round,reaction:reacted});
  }
  async function fresh(nextTopic=settings?.topic||""){
    if(!aiAvailable||!ready||busy||!consent)return;
    const requestUser=userId;
    setBusy(true);setError("");setAttempted(key);
    try{
      const result=await generateScene(requestUser,key,title,id,nextTopic,answers);
      if(getProgressUserId()!==requestUser)return;
      // Never overwrite a reaction or an already generated scene on a background response.
      const latest=readStore(scoped(HISTORY,requestUser),{})?.[key];
      if(latest?.reaction||latest?.ai)return;
      if(latest)remember(requestUser,key+":earlier",latest);
      install({...result,ai:true});
      setExpanded(false);
    }catch{if(getProgressUserId()===requestUser)setError("A fresh scene couldn't load. You can try again or use this example.");}
    finally{setBusy(false);}
  }
  // A scene is recorded even if it was opened and skipped. Existing answers are preserved.
  useEffect(()=>{
    if(!ready||stored)return;
    if(aiAvailable&&settings?.enabled&&consent&&!savedReaction&&attempted!==key)return;
    if(busy)return; // generate first, rather than recording a scene not displayed
    install(fallback,savedReaction||"");
  },[ready,key,stored,settings?.enabled,consent,savedReaction,attempted,busy]);
  useEffect(()=>{
    if(aiAvailable&&ready&&consent&&settings?.enabled&&!stored&&!reaction&&!busy&&attempted!==key)fresh();
  },[ready,consent,settings?.enabled,key,stored?.ai,reaction,busy,attempted]);
  const setReaction=next=>{
    if(userId)install(current,next);
    if(onReaction)onReaction(next);else setLocalReaction(next);
  };
  const chat=()=>window.dispatchEvent(new CustomEvent("entrepalooza:companion",{detail:{intent:"curiosity",draft:"Let's explore "+title+" together. Here is the fictional moment: "+current.scene+(reaction?"\n\nMy initial reaction: "+reaction:"")+"\n\nHelp me investigate what catches my attention, with a small optional twist if useful."}}));
  const chosen=current.instincts.indexOf(reaction);
  const loading=busy||(aiAvailable&&ready&&consent&&settings?.enabled&&!stored&&!reaction&&attempted!==key);
  useEffect(()=>{onScene?.(loading?null:current);},[current.scene,stored?.reaction,loading]);
  return <div className="mt-3 min-w-0 space-y-3 rounded-xl bg-secondary/60 p-4 break-words">
    {loading?<p role="status" className="text-sm text-muted-foreground">Preparing a fresh situation for you…</p>:<>
      <p className="text-[14px] font-semibold text-accent-ink">{current.ai?"Imagine this · AI-generated":"Imagine this"}</p>
      <p className="text-[16px] leading-relaxed text-foreground">{current.scene}</p>
      <p className="text-[15px] font-medium">What would you try first?</p>
      <div role="group" aria-label="Possible reactions" className="grid gap-2">
        {[...current.instincts,OTHER].map(choice=><button key={choice} type="button" aria-pressed={reaction===choice} onClick={()=>setReaction(reaction===choice?"":choice)} className={`min-h-[44px] rounded-lg border p-3 text-left text-[15px] break-words ${reaction===choice?"border-accent-ink bg-accent-ink text-primary-foreground":"border-input bg-card hover:bg-muted"}`}>{choice}</button>)}
      </div>
      {reaction?<div role="status" className="space-y-2 text-[15px] leading-relaxed">{current.ai&&chosen>=0?<p className="font-semibold text-accent-ink">Here's what you discover</p>:null}<p>{current.consequences?.[chosen]||"Something else caught your attention."} {current.reflectionNote}</p></div>:null}
      <button type="button" onClick={chat} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-input bg-card px-4 text-[15px] font-medium hover:bg-muted"><MessageCircle className="h-4 w-4" aria-hidden="true"/> Explore in chat</button>
    </>}
    {aiAvailable?<div className="space-y-2 border-t border-border pt-2">
      {!settings?.enabled?<button type="button" className="text-sm text-accent-ink underline" onClick={()=>{setTopic(settings?.topic||"");setExpanded(x=>!x)}}>{expanded?"Close":"Make my scenes personal"}</button>:<div className="flex flex-wrap gap-x-4 gap-y-1 text-sm"><button type="button" className="text-accent-ink underline" onClick={()=>{setTopic(settings?.topic||"");setExpanded(x=>!x)}}>Scene preferences</button>{!reaction&&!current.ai&&!loading?<button type="button" className="text-accent-ink underline" onClick={()=>fresh()}>Try a fresh example</button>:null}</div>}
      {expanded?<div className="space-y-2">
        <label className="block text-sm">What are you curious about? (optional)<input value={topic} onChange={e=>setTopic(e.target.value)} maxLength={300} className="mt-1 w-full rounded-lg border bg-card p-2 text-[16px]" placeholder="A general interest, like gardening or design"/></label>
        <p className="text-xs text-muted-foreground">Gemini uses your chosen topic, earlier fictional scenes and the options you tapped to make new scenes. It won't receive your journal or private notes. Your scene history stays with your account.</p>
        {!consent?<label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={consent} onChange={e=>{if(e.target.checked)accept();}}/><span>I’m 18 or older. I’ll use non-personal, non-confidential examples. Google Gemini may use what I send to improve its services. <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer" className="underline">Data terms</a></span></label>:null}
        <button type="button" disabled={!ready||!consent||busy} className="rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-50" onClick={()=>{writeStore(SETTINGS,{enabled:true,topic:topic.trim()});setExpanded(false);if(!reaction&&!current.ai)fresh(topic.trim());}}>Use personalized scenes</button>
        {settings?.enabled?<button type="button" className="ml-3 text-sm underline" onClick={()=>{writeStore(SETTINGS,{enabled:false,topic:settings.topic||""});setExpanded(false);}}>Turn off for new scenes</button>:null}
      </div>:null}
      {error?<p role="status" className="text-sm text-muted-foreground">{error}</p>:null}
    </div>:null}
  </div>;
}
