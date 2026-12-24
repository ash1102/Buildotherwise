import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { useAnswers } from "@/lib/workbook";
import { useStore } from "@/lib/store";
import useKeptObservations from "./useKeptObservations";
import { moduleOneStartingPoint } from "@/lib/moduleOne";
import { supabase, USE_SUPABASE } from "@/api/supabaseCompat";

const Flow = createContext(null);
const inFlight = new Map();
const version = "v2-example-only";
const consentKey = id => "entrepalooza-ai-notice-v1:" + id;
const FLOW_CACHE_LIMIT = 12;
function readCache(id) {
  try {return JSON.parse(sessionStorage.getItem("entrepalooza.flow."+id)||"{}")||{};}catch{return {};}
}
function writeCache(id,key,parts) {
  try {
    const cache=readCache(id);
    delete cache[key];
    cache[key]=parts;
    sessionStorage.setItem("entrepalooza.flow."+id,JSON.stringify(Object.fromEntries(Object.entries(cache).slice(-FLOW_CACHE_LIMIT))));
  }catch{}
}
export function AdaptiveFlowProvider({ lesson, children }) {
  const {isAuthenticated,user}=useAuth();
  if(!USE_SUPABASE||!isAuthenticated||!user?.id||!/^M[1-5]-L[1-3]$/.test(lesson.code))return children;
  return <AdaptiveFlowState key={user.id+":"+lesson.code} user={user} lesson={lesson}>{children}</AdaptiveFlowState>;
}
function AdaptiveFlowState({user,lesson,children}) {
  const answers=useAnswers();
  const [topic,setTopic]=useStore("adaptLessonTopic::user::"+user.id,"");
  const [selected,setSelected]=useState([]);
  const [draft,setDraft]=useState(topic);
  const [expanded,setExpanded]=useState(false);
  const [enabled,setEnabled]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [consent,setConsent]=useState(()=>{try{return localStorage.getItem(consentKey(user.id))==="yes";}catch{return false;}});
  const order=Number(lesson.module_order);
  const discoveries = useKeptObservations();
  const prior=useMemo(()=>[
    ...(order>=2?[{label:"My starting point",text:moduleOneStartingPoint(answers)}]:[]),
    ...(order>=3?[{label:"What I discovered",text:answers["M2-L3#9"]},{label:"What I observed",text:answers["M2-L2#2"]}]:[]),
    ...(order>=4?[{label:"What I learned about the conditions",text:answers["M3-L3#5"]},{label:"How it fit into my life",text:answers["M3-L3#life-fit"]}]:[]),
    ...(order>=5?[{label:"My revised understanding",text:answers["M4-L3#4"]}]:[]),
    {label:"Something I noticed",text:answers["M1-L1#notice-text"]},
    {label:"A connection I made",text:answers["M1-L1#connection"]},
    ...discoveries.slice(0,8).map(row=>({label:row.label,text:row.value})),
  ].filter((row,i,all)=>typeof row.text==="string"&&row.text.trim()&&!/^Fictional:/i.test(row.text)&&all.findIndex(x=>x.text===row.text)===i),[answers,order,discoveries]);
  const [restored,setRestored]=useState(()=>{
    try{const stored=JSON.parse(sessionStorage.getItem("entrepalooza.flow.active."+user.id+"."+lesson.code)||"null");return stored?.topic===topic&&stored?.version===version?stored:null;}catch{return null;}
  });
  const [parts,setParts]=useState(()=>restored?.key?readCache(user.id)[restored.key]||null:null);
  const [activeTopic,setActiveTopic]=useState(restored?.topic||"");
  useEffect(()=>{if(!expanded)setDraft(topic);},[topic,expanded]);
  useEffect(()=>{let handler=()=>{try{setConsent(localStorage.getItem(consentKey(user.id))==="yes");}catch{}};window.addEventListener("entrepalooza:ai-consent",handler);return()=>window.removeEventListener("entrepalooza:ai-consent",handler);},[user.id]);
  const acknowledge=()=>{try{localStorage.setItem(consentKey(user.id),"yes");}catch{}setConsent(true);window.dispatchEvent(new Event("entrepalooza:ai-consent"));};
  const generate=async()=>{
    if(busy||!consent)return;
    const topicText=draft.trim().slice(0,500);
    const context=selected.map(x=>x.trim().slice(0,500)).filter(Boolean);
    if(!topicText&&!context.length)return;
    setTopic(topicText);setBusy(true);setError("");setEnabled(true);
    const key=JSON.stringify([version,lesson.code,topicText,context]);
    const requestKey=user.id+key;
    try{
      let result=readCache(user.id)[key];
      if(!result) {
        if(!inFlight.has(requestKey))inFlight.set(requestKey,(async()=>{
          const {data:{session}}=await supabase.auth.getSession();
          if(!session?.access_token||session.user?.id!==user.id)throw Error("Please sign in again.");
          const response=await fetch("/api/discoveryCompanion",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify({mode:"adapt_lesson",style:"flow",lessonCode:lesson.code,topic:topicText,context,sampleConsent:true})});
          const data=await response.json();if(!response.ok||!data.ok||!data.parts)throw Error(data.error||"Personalization unavailable.");
          writeCache(user.id,key,data.parts);return data.parts;
        })().finally(()=>inFlight.delete(requestKey)));
        result=await inFlight.get(requestKey);
      }
      setParts(result);setActiveTopic(topicText);setRestored({key,topic:topicText});try{sessionStorage.setItem("entrepalooza.flow.active."+user.id+"."+lesson.code,JSON.stringify({key,topic:topicText,version}));}catch{}
      setExpanded(false);
    }catch(err){setError("Couldn't prepare the personalized version. The standard examples are ready to use.");}
    finally{setBusy(false);}
  };
  const ctx={parts:enabled?parts:null,activeTopic,busy,expanded,setExpanded,enabled,setEnabled,draft,setDraft,selected,setSelected,prior,consent,acknowledge,generate,error,hasAdaptation:!!parts,topic,restored};
  return <Flow.Provider value={ctx}>{children}</Flow.Provider>;
}
export function PersonalizeLessonControl() {
  const x=useContext(Flow);
  if(!x)return null;
  return <section className="rounded-xl border border-border bg-card p-3 space-y-3" aria-label="Personalize this lesson">
    <div className="flex flex-wrap justify-between items-center gap-2"><div><p className="font-semibold">Make it click for you</p>{x.hasAdaptation&&x.enabled?<p className="text-xs text-muted-foreground">Examples adapted to your interest{x.activeTopic?" · "+x.activeTopic:""}</p>:null}</div><button type="button" className="text-sm font-medium text-accent-ink underline" aria-expanded={x.expanded} onClick={()=>x.setExpanded(v=>!v)}>{x.expanded?"Close":x.hasAdaptation?"Change personalization":"Personalize"}</button></div>
    {x.hasAdaptation?<button type="button" className="text-sm text-accent-ink underline" onClick={()=>x.setEnabled(v=>!v)}>{x.enabled?"Use standard examples":"Use personalized examples"}</button>:null}
    {x.expanded?<div className="space-y-3">
      <label className="block text-sm font-medium">Your interest or topic<input type="text" maxLength={500} value={x.draft} onChange={e=>x.setDraft(e.target.value)} className="mt-1 w-full rounded-lg border bg-background p-3 text-[16px]" placeholder="What would you like examples to be about?"/></label>
      {x.prior.length?<details className="rounded-lg border border-border p-3"><summary className="cursor-pointer text-sm font-medium">Use something you already discovered</summary><p className="mt-2 text-xs text-muted-foreground">Select up to three and edit them before generating. Only share general, non-confidential details.</p>{x.prior.map(row=><button type="button" key={row.label+row.text} className="mt-2 w-full rounded-lg border p-2 text-sm text-left break-words" disabled={x.selected.length>=3||x.selected.includes(row.text.slice(0,500))} onClick={()=>x.setSelected(old=>[...old,row.text.slice(0,500)])}><span className="block text-xs text-muted-foreground">{row.label}</span>{row.text}</button>)}{x.selected.map((v,i)=><div key={i} className="mt-2"><textarea className="w-full rounded border bg-background p-2 text-[16px]" rows={2} maxLength={500} value={v} onChange={e=>x.setSelected(old=>old.map((a,j)=>i===j?e.target.value:a))}/><button type="button" className="text-xs underline" onClick={()=>x.setSelected(old=>old.filter((_,j)=>i!==j))}>Remove</button></div>)}</details>:null}
      <p className="text-xs text-muted-foreground">Your chosen topic and selected observations are sent to Gemini when you generate, along with the lesson objective.</p>
      {!x.consent?<label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={x.consent} onChange={e=>{if(e.target.checked)x.acknowledge();}}/><span>I’m 18 or older. I’ll use non-personal, non-confidential examples. Google Gemini may use what I send to improve its services. <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer" className="underline">Data terms</a></span></label>:null}
      <button type="button" disabled={x.busy||!x.consent||(!x.draft.trim()&&!x.selected.some(s=>s.trim()))} onClick={x.generate} className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50">{x.busy?"Preparing examples…":"Personalize this lesson"}</button>
    </div>:null}
    {x.error?<p role="status" className="text-sm text-muted-foreground">{x.error}</p>:null}
  </section>;
}
export function PersonalizedPart({ id }) {
  const flow=useContext(Flow);const part=flow?.parts?.[id];if(!part)return null;
  return <div className="rounded-xl border border-primary/30 bg-primary-wash p-4 space-y-3">
    <p className="text-xs font-medium text-accent-ink">Fictional example · through your interests</p>
    <p className="text-[16px] leading-relaxed whitespace-pre-wrap break-words">{part.example}</p>
  </div>;
}
