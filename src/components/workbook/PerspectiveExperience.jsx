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
const LENSES=[{id:"words",title:"Look closely at the words",detail:"The sentence points to the message, not the person. It doesn't say that either writer is bad at communicating. But people can attach a meaning the speaker never intended."},{id:"expectations",title:"Compare what each person expected",detail:"One writer was waiting for feedback about the effort; the other was waiting for a practical suggestion. The same sentence met one expectation and missed the other."},{id:"context",title:"Change the context",detail:"Imagine Jo starts by saying the announcement needs to fit a small sign. That makes the purpose visible before the suggestion. The wording can stay exactly the same while its meaning changes."}];
const RESPONSES=[
{id:"explain",text:"I like how clear this is. We only have room for two lines on the sign. Let's choose what to keep.",effect:"This version separates recognition of effort from the practical constraint. It gives both writers a clearer reason for the change."},
{id:"ask",text:"What were you hoping people would take away from this message?",effect:"This opens a conversation about the writer's intent before giving advice. Jo still needs to explain the space constraint."},
{id:"direct",text:"We only have room for two lines. Which detail matters most?",effect:"This makes the task clear and gives both writers a decision to make. Nia may still want her earlier work to be recognized."}
];

export default function PerspectiveExperience({source="workbook",round=0,onReaction,onNext}){
  const {user,isAuthenticated}=useAuth();
  const uid=isAuthenticated&&user?.id?String(user.id):"";
  const key=source+":"+EXPERIENCE+":"+round;
  useStore(KEY,{});
  const stored=uid?readStore(KEY,{})?.[key]:null;
  const [local,setLocal]=useState({});
  const value=stored||local;
  const opened=value.opened||[];
  const viewed=value.viewed||[];
  const [status,setStatus]=useState("");
  const [busy,setBusy]=useState(false);
  function patch(changes){
    const next={...value,...changes,id:"behavior",source,round,scene:"Fictional feedback exchange: Nia, Lee and Jo",at:Date.now()};
    setLocal(next);
    if(uid&&getProgressUserId()===uid){const history=readStore(KEY,{});writeStore(KEY,{...history,[key]:next});}
    setStatus("");
  }
  const note=value.note||"";
  const response=RESPONSES.find(r=>r.id===value.response);
  function continueExploring(direction=""){
    const details=[note.trim()?"My thought: "+note.trim():"",direction?"What I'd like to explore: "+direction:""].filter(Boolean).join("\n\n");
    window.dispatchEvent(new CustomEvent("entrepalooza:companion",{detail:{intent:"curiosity",draft:"I explored the fictional conversation where Jo gave Nia and Lee identical feedback and they interpreted it differently."+ (details?"\n\n"+details:"\n\nI'd like to understand how expectations, context and interpretation shape responses.")+"\n\nHelp me explore this further, using a concrete example or an interactive way to investigate it."}}));
  }
  function openAccount(id){if(!opened.includes(id))patch({opened:[...opened,id]});}
  function explore(id){if(!viewed.includes(id))patch({viewed:[...viewed,id]});}
  async function keep(){
    if(!uid||busy||!note.trim())return;
    setBusy(true);setStatus("");
    try{
      const records=await listAllDiscoveryRecords();
      if(getProgressUserId()!==uid)return;
      const former=records.find(r=>r.source?.spark_key===key);
      const data={title:"How people interpret the same feedback",body:note.trim(),context:{happened:"Explored a fictional feedback exchange from "+opened.length+" perspectives.",meaning:note.trim()},source:{type:"curiosity_scene",label:"Interactive human behavior discovery",scene_id:"behavior",spark_key:key}};
      if(former)await updateDiscoveryConfirmed(former.id,data);else await createDiscoveryConfirmed(data);
      if(getProgressUserId()===uid){onReaction?.(note.trim());setStatus("Kept in your Discovery Record.");}
    }catch{setStatus("Couldn't save yet. Your words are still here.");}
    finally{setBusy(false);}
  }
  return <section className="mt-3 rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-5 min-w-0" aria-label="Interactive human behavior discovery">
    <div><p className="text-xs font-semibold uppercase tracking-wide text-accent-ink">Human behavior · interactive discovery</p><h3 className="mt-2 font-heading text-2xl">The same words, three different meanings</h3><p className="mt-2 text-[15px] text-muted-foreground">Two people show their draft of a community announcement to Jo. She tells each of them exactly the same thing.</p></div>
    <div className="rounded-xl bg-secondary/60 p-4"><p className="text-xs font-semibold text-accent-ink">Jo says</p><p className="mt-1 text-lg font-medium">“This could be a little shorter.”</p></div>
    <div className="grid gap-2 sm:grid-cols-2">{ACCOUNTS.slice(0,2).map(p=><div key={p.id} className="rounded-xl border p-3"><p className="text-xs font-medium text-muted-foreground">{p.name} interprets it as</p><p className="mt-1 font-medium">“{p.line}”</p><button type="button" aria-expanded={opened.includes(p.id)} onClick={()=>openAccount(p.id)} className="mt-3 text-sm font-semibold text-accent-ink underline">{opened.includes(p.id)?"Their perspective":"See their perspective"}</button>{opened.includes(p.id)?<p className="mt-2 text-sm leading-relaxed">{p.detail}</p>:null}</div>)}</div>
    <div className="rounded-lg border border-dashed p-3"><button type="button" className="text-sm font-semibold text-accent-ink underline" onClick={()=>openAccount("jo")}>{opened.includes("jo")?"Jo's perspective":"What was Jo actually thinking?"}</button>{opened.includes("jo")?<div className="mt-2 space-y-1"><p className="font-medium">“{ACCOUNTS[2].line}”</p><p className="text-sm">{ACCOUNTS[2].detail}</p></div>:null}</div>
    {opened.length?<div className="space-y-2"><h4 className="font-semibold">There's more going on here</h4><p className="text-sm text-muted-foreground">Explore whichever part makes you curious.</p>{LENSES.map(l=><div key={l.id} className="rounded-lg border p-3"><button type="button" className="w-full text-left font-medium text-accent-ink" aria-expanded={viewed.includes(l.id)} onClick={()=>explore(l.id)}>{l.title} {viewed.includes(l.id)?"":"↗"}</button>{viewed.includes(l.id)?<p className="mt-2 text-[15px] leading-relaxed">{l.detail}</p>:null}</div>)}</div>:null}
    {viewed.length?<details className="rounded-xl border p-3"><summary className="cursor-pointer font-medium">Try changing the conversation</summary><p className="mt-2 text-sm text-muted-foreground">See how different ways of responding could change what happens next.</p><div className="mt-3 grid gap-2">{RESPONSES.map(r=><button type="button" key={r.id} aria-pressed={value.response===r.id} onClick={()=>patch({response:r.id})} className={`rounded-lg border p-3 text-left text-sm ${value.response===r.id?"bg-secondary border-accent-ink":"border-input"}`}>{r.text}</button>)}</div>{response?<p role="status" className="mt-3 text-[15px]">{response.effect}</p>:null}</details>:null}
    {opened.length?<div className="space-y-2"><label className="block text-sm font-medium">Did something make you curious, or change how you saw the conversation?<textarea className="mt-1 w-full rounded-lg border bg-background p-3 text-[16px]" rows={2} placeholder="Only if you want to keep a thought…" value={note} onChange={e=>patch({note:e.target.value})}/></label><div className="flex flex-wrap gap-2">{note.trim()?<button type="button" onClick={()=>continueExploring()} className="rounded-lg bg-primary px-4 py-2 text-primary-foreground text-sm font-medium">Explore my thought</button>:null}{uid?<button type="button" onClick={keep} disabled={busy||!note.trim()||status==="Kept in your Discovery Record."} className="rounded-lg bg-primary px-4 py-2 text-primary-foreground font-medium text-sm disabled:opacity-50">{busy?"Keeping…":"Keep my discovery"}</button>:null}{status?<p role="status" className="text-sm">{status}</p>:null}</div></div>:null}
    {opened.length?<div className="space-y-2"><p className="text-sm font-medium">Where else could this take you?</p><div className="flex flex-wrap gap-2">{["Why we interpret the same words differently","How expectations shape what people notice","How people come to believe things about themselves"].map(direction=><button key={direction} type="button" onClick={()=>continueExploring(direction)} className="rounded-lg border px-3 py-2 text-left text-sm hover:bg-secondary">{direction}</button>)}</div></div>:null}
    <div className="flex flex-wrap gap-2"><button type="button" onClick={()=>continueExploring()} className="rounded-full border px-4 py-2 text-sm font-medium">Explore the idea in chat</button>{onNext?<button type="button" onClick={onNext} className="rounded-full border px-4 py-2 text-sm font-medium">Try another discovery</button>:null}</div>
  </section>
}
