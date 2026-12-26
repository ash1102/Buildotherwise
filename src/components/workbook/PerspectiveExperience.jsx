import React,{useState} from "react";
import {useAuth} from "@/lib/AuthContext";
import {useStore,readStore,writeStore} from "@/lib/store";
import {getProgressUserId} from "@/lib/progressScope";
import {createDiscoveryConfirmed,listAllDiscoveryRecords,updateDiscoveryConfirmed} from "@/lib/discoveries";

const KEY="curiositySceneHistory";
const EXPERIENCE="behavior-perspectives-v1";
const ACCOUNTS=[
{id:"nia",name:"Nia",line:"I thought she didn't like what I'd written.",detail:"Nia had already rewritten the message twice because she wanted to make sure everyone understood it. She had expected someone to notice that effort."},
{id:"lee",name:"Lee",line:"I thought she was giving me a useful idea.",detail:"Lee had asked for suggestions before sharing the message. He was already planning to revise it and wanted to know which part to improve."},
{id:"jo",name:"Jo",line:"I was only talking about the length of the message.",detail:"Jo had to fit the announcement onto a small sign. She was thinking about available space, not the effort either person had put into writing."}
];
const RESPONSES=[
{id:"explain",text:"I like how clear this is. We only have room for two lines on the sign. Let's choose what to keep.",nia:"Oh, okay. I thought you wanted me to start over. I can make it shorter.",lee:"That makes sense. Let’s keep the date and location."},
{id:"ask",text:"What were you hoping people would take away from this message?",nia:"I wanted to make sure nobody missed the time and place.",lee:"The main thing is that people know it’s free. I can cut the rest."},
{id:"direct",text:"We only have room for two lines. Which detail matters most?",nia:"I wish I’d known about the two-line limit earlier.",lee:"The date and the location. Everything else can go online."}
];

export default function PerspectiveExperience({source="workbook",round=0,onReaction,onNext}){
  const {user,isAuthenticated}=useAuth();
  const uid=isAuthenticated&&user?.id?String(user.id):"";
  const key=source+":"+EXPERIENCE+":"+round;
  useStore(KEY,{});
  const scopedKey=uid?KEY+"::user::"+uid:"";
  const stored=uid&&getProgressUserId()===uid?readStore(scopedKey,{})?.[key]:null;
  const [local,setLocal]=useState({});
  const value=stored||local;
  const opened=value.opened||[];
  const [status,setStatus]=useState("");
  const [busy,setBusy]=useState(false);
  function patch(changes){
    const next={...value,...changes,id:"behavior",source,round,scene:"Fictional feedback exchange: Nia, Lee and Jo",at:Date.now()};
    setLocal(next);
    if(uid&&getProgressUserId()===uid){const history=readStore(scopedKey,{});writeStore(KEY,{...history,[key]:next});}
    setStatus("");
  }
  const note=value.note||"";
  const response=RESPONSES.find(r=>r.id===value.response);
  function continueExploring(direction=""){
    const details=[note.trim()?"My thought: "+note.trim():"",direction?"What I'd like to explore: "+direction:""].filter(Boolean).join("\n\n");
    window.dispatchEvent(new CustomEvent("entrepalooza:companion",{detail:{intent:"curiosity",draft:"I explored the fictional conversation where Jo gave Nia and Lee identical feedback and they interpreted it differently."+ (details?"\n\n"+details:"\n\nI'd like to understand how expectations, context and interpretation shape responses.")+"\n\nHelp me explore this further, using a concrete example or an interactive way to investigate it."}}));
  }
  function openAccount(id){if(!opened.includes(id))patch({opened:[...opened,id]});}
  async function keep(){
    if(!uid||busy)return;
    setBusy(true);setStatus("");
    try{
      const records=await listAllDiscoveryRecords();
      if(getProgressUserId()!==uid)return;
      const former=records.find(r=>r.source?.spark_key===key);
      const observation="Opened "+opened.length+" perspectives on Jo’s fictional feedback."+(response?" Compared an alternate line: "+response.text:"");
      const data={title:"How people interpret the same feedback",body:note.trim()||observation,context:{happened:observation,meaning:note.trim()},source:{type:"curiosity_scene",label:"Interactive human behavior discovery",scene_id:"behavior",spark_key:key}};
      if(former)await updateDiscoveryConfirmed(former.id,data);else await createDiscoveryConfirmed(data);
      if(getProgressUserId()===uid){onReaction?.(note.trim()||observation);setStatus("Kept in your Discovery Record.");}
    }catch{setStatus("Couldn't save yet. Your words are still here.");}
    finally{setBusy(false);}
  }
  return <section className="mt-3 w-full min-w-0 max-w-full break-words rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-5" aria-label="Interactive human behavior discovery">
    <div><p className="text-xs font-semibold uppercase tracking-wide text-accent-ink">Human behavior · interactive discovery</p><h3 className="mt-2 font-heading text-2xl">The same words, three different meanings</h3><p className="mt-2 text-[15px] text-muted-foreground">Two people show their draft of a community announcement to Jo. She tells each of them exactly the same thing.</p></div>
    <div className="rounded-xl bg-secondary/60 p-4"><p className="text-xs font-semibold text-accent-ink">Jo says</p><p className="mt-1 text-lg font-medium">“This could be a little shorter.”</p></div>
    <div className="grid min-w-0 gap-2 sm:grid-cols-2">{ACCOUNTS.slice(0,2).map(p=><div key={p.id} className="min-w-0 rounded-xl border p-3"><p className="text-xs font-medium text-muted-foreground">{p.name} interprets it as...</p><p className="mt-1 font-medium">“{p.line}”</p><button type="button" aria-expanded={opened.includes(p.id)} onClick={()=>openAccount(p.id)} className="mt-2 min-h-[44px] text-sm font-semibold text-accent-ink underline">{opened.includes(p.id)?"Their perspective":"See their perspective"}</button>{opened.includes(p.id)?<p className="mt-2 text-sm leading-relaxed">{p.detail}</p>:null}</div>)}</div>
    <div className="rounded-lg border border-dashed p-3"><button type="button" className="min-h-[44px] text-sm font-semibold text-accent-ink underline" onClick={()=>openAccount("jo")}>{opened.includes("jo")?"Jo's perspective":"What was Jo actually thinking?"}</button>{opened.includes("jo")?<div className="mt-2 space-y-1"><p className="font-medium">“{ACCOUNTS[2].line}”</p><p className="text-sm">{ACCOUNTS[2].detail}</p></div>:null}</div>
    {opened.length===ACCOUNTS.length?<section className="space-y-3 rounded-xl border p-3"><h4 className="font-semibold">Try changing the conversation</h4><p className="text-sm text-muted-foreground">What if Jo said something different?</p><div className="grid gap-2 min-w-0">{RESPONSES.map(r=><button type="button" key={r.id} aria-pressed={value.response===r.id} onClick={()=>patch({response:r.id})} className={`w-full min-w-0 break-words rounded-lg border p-3 text-left text-sm ${value.response===r.id?"bg-secondary border-accent-ink":"border-input"}`}>{r.text}</button>)}</div>{response?<div role="status" className="grid gap-2 min-w-0 sm:grid-cols-2">{[["Nia",response.nia],["Lee",response.lee]].map(([name,line])=><div key={name} className="min-w-0 rounded-lg bg-secondary/50 p-3"><p className="text-xs font-semibold text-accent-ink">{name} might respond</p><p className="mt-1 break-words text-[15px]">“{line}”</p></div>)}</div>:null}</section>:null}
    {opened.length===ACCOUNTS.length?<div className="space-y-2 min-w-0"><label className="block text-sm font-medium">Anything catch your attention? (optional)<textarea className="mt-1 block w-full min-w-0 max-w-full rounded-lg border bg-background p-3 text-[16px]" rows={2} placeholder="Only if you want to keep a thought…" value={note} onChange={e=>patch({note:e.target.value})}/></label><div className="flex flex-wrap gap-2">{uid?<button type="button" onClick={keep} disabled={busy||status==="Kept in your Discovery Record."} className="rounded-lg bg-primary px-4 py-2 text-primary-foreground font-medium text-sm disabled:opacity-50">{busy?"Keeping…":"Keep my discovery"}</button>:null}{status?<p role="status" className="text-sm">{status}</p>:null}</div></div>:null}

    <div className="flex flex-wrap gap-2"><button type="button" onClick={()=>continueExploring()} className="rounded-full border px-4 py-2 text-sm font-medium">Explore the idea in chat</button>{onNext?<button type="button" onClick={onNext} className="rounded-full border px-4 py-2 text-sm font-medium">Try another discovery</button>:null}</div>
  </section>
}
