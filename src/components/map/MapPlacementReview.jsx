import React,{useState} from "react";
import {Button} from "@/components/ui/button";
import MobileSelect from "@/components/ui/MobileSelect";
import {MAP_SECTIONS} from "@/lib/lifeMap";
import {useAuth} from "@/lib/AuthContext";
import {supabase,USE_SUPABASE} from "@/api/supabaseCompat";
import {getProgressUserId} from "@/lib/progressScope";

export default function MapPlacementReview({initial,nodes,onApply,onCancel}){
  const {user}=useAuth();
  const userId=user?.id;
  const [text,setText]=useState(initial.text);
  const [section,setSection]=useState(initial.section||"threads");
  const [label,setLabel]=useState("");
  const [chosen,setChosen]=useState([]);
  const [suggestion,setSuggestion]=useState(null);
  const [selected,setSelected]=useState([]);
  const [share,setShare]=useState(false);
  const [open,setOpen]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  // Start with an empty selection: participants decide which actual observations leave the app.
  const usable=nodes.filter(n=>n.text?.trim()&&n.text.trim()!==initial.text.trim()).slice(0,100);
  const invalidate=()=>{setSuggestion(null);setChosen([]);setShare(false);};
  const analyze=async()=>{
    if(!share||!text.trim()||busy||!userId)return;
    setBusy(true);setError("");
    try{
      const {data:{session}}=await supabase.auth.getSession();
      if(!session?.access_token||session.user?.id!==userId)throw Error("Sign in again.");
      const response=await fetch("/api/discoveryCompanion",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify({mode:"map_placement",sampleConsent:true,entry:text.trim(),nodes:usable.filter(n=>selected.includes(n.id)).map(n=>({id:n.id,text:n.text.slice(0,700),section:n.section}))})});
      const result=await response.json();
      if(!response.ok||!result.ok||!result.placement)throw Error("Unavailable");
      if(getProgressUserId()!==userId)return;
      setSuggestion(result.placement);
      setSection(result.placement.section);
      setLabel(result.placement.label);
      setChosen(result.placement.links.map(link=>link.id));
    }catch{setError("Couldn't get a suggestion right now. You can still add your entry.");}
    finally{setBusy(false);}
  };
  return <div id="map-placement-review" className="scroll-mt-20 rounded-xl border border-primary/40 bg-card p-4 space-y-3 min-w-0">
    <h3 className="font-heading text-lg">Find its place on your map</h3>
    <label className="block text-sm">Your observation<textarea disabled={busy} className="mt-1 w-full rounded border bg-background p-2 text-[16px]" rows={3} maxLength={1500} value={text} onChange={e=>{setText(e.target.value);invalidate();}}/></label>
    {USE_SUPABASE&&userId?<div className="space-y-2">
      <Button type="button" variant="outline" onClick={()=>setOpen(!open)}>{open?"Hide connection options":"Find meaningful connections with AI"}</Button>
      {open?<div className="space-y-2">
        <p className="text-sm text-muted-foreground">Let Gemini look at the entries you choose, then suggest a short label, where this belongs, and meaningful links with reasons.</p>
        {usable.length?<><div className="flex items-center gap-3 text-sm"><button type="button" disabled={busy} className="text-accent-ink underline" onClick={()=>{setSelected(usable.slice(0,20).map(n=>n.id));invalidate();}}>Select up to 20 entries</button><button type="button" disabled={busy} className="text-accent-ink underline" onClick={()=>{setSelected([]);invalidate();}}>Clear</button></div><div className="max-h-64 overflow-y-auto space-y-1 rounded border p-2">
          {usable.map(n=><label key={n.id} className="flex items-start gap-2 text-sm"><input type="checkbox" disabled={busy||(!selected.includes(n.id)&&selected.length>=20)} checked={selected.includes(n.id)} onChange={e=>{setSelected(old=>e.target.checked?[...old,n.id]:old.filter(id=>id!==n.id));invalidate();}}/><span className="break-words">{n.text}</span></label>)}
        </div></>:null}
        <label className="flex items-start gap-2 text-xs"><input type="checkbox" disabled={busy} checked={share} onChange={e=>setShare(e.target.checked)}/><span>I'm 18 or older and agree to send this observation and the selected entries to Google Gemini. Use non-confidential examples only; Google may use input to improve its services. <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer" className="underline">Data terms</a></span></label>
        <Button type="button" disabled={!share||busy||!text.trim()||text.length>1500} onClick={analyze}>{busy?"Looking for connections…":"Think through this entry"}</Button>
      </div>:null}
      {error?<p role="status" className="text-sm text-muted-foreground">{error}</p>:null}
    </div>:null}
    {suggestion?<div className="rounded-lg bg-secondary/60 p-3 space-y-2">
      <p className="text-sm font-semibold">A possible way to connect this</p>
      <p className="text-sm">{suggestion.reason}</p>
      {suggestion.links.length?<div className="space-y-2">{suggestion.links.map(link=>{const n=nodes.find(x=>x.id===link.id);return n?<label key={link.id} className="flex items-start gap-2 text-sm"><input type="checkbox" checked={chosen.includes(link.id)} onChange={e=>setChosen(old=>e.target.checked?[...old,link.id]:old.filter(id=>id!==link.id))}/><span><strong className="block">{n.label||n.text}</strong>{link.reason}</span></label>:null;})}</div>:<p className="text-sm">No clear connection yet. It's fine for this to start a new branch.</p>}
      {suggestion.question?<p className="text-sm">{suggestion.question}</p>:null}
    </div>:null}
    <label className="block text-sm">Short label (optional)<input className="mt-1 w-full rounded border bg-background p-2 text-[16px]" value={label} onChange={e=>setLabel(e.target.value)} maxLength={90}/></label>
    <label className="block text-sm">Map area<MobileSelect className="mt-1 w-full" value={section} onChange={e=>setSection(e.target.value)}>{MAP_SECTIONS.map(s=><option key={s.key} value={s.key}>{s.label}</option>)}</MobileSelect></label>
    <div className="flex flex-wrap gap-2"><Button disabled={busy||!text.trim()} onClick={()=>onApply({text,section,label:label.trim(),links:chosen,linkReasons:Object.fromEntries((suggestion?.links||[]).map(l=>[l.id,l.reason]))})}>Add to my Life Map</Button><Button variant="outline" disabled={busy} onClick={onCancel}>Cancel</Button></div>
  </div>;
}
