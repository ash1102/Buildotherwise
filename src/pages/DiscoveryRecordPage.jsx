import React, { useCallback, useEffect, useState } from "react";
import moment from "moment";
import { Download, Plus, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import {
  contextRows,
  createDiscovery,
  createDiscoveryConfirmed,
  listAllDiscoveryRecords,
  listAllThreads,
  listDiscoveries,
  migrateThreadsToRecords,
  readMovedThreadIds,
  reloadDiscoveries,
  removeDiscoveryConfirmed,
  updateDiscoveryConfirmed,
  useDiscoveries,
} from "@/lib/discoveries";
import {
  editableFromRecord,
  editableFromThread,
  isDiscoveryFlowRecord,
  migrationAllowed,
  recordPatchFromEdit,
  unmovedThreads,
} from "@/lib/discoveryMigration";
import { deleteThread, updateThread } from "@/lib/discoveryThreads";
import { Link, useSearchParams } from "react-router-dom";
import { useJournalEntries } from "@/lib/journal";
import MyRecordsPage from "@/pages/MyRecordsPage";
import DiscoveryMapPage from "@/pages/DiscoveryMapPage";
import { supabase, USE_SUPABASE } from "@/api/supabaseCompat";
import { useAuth } from "@/lib/AuthContext";
import { GROUP_LABELS, entriesFromAnswers, tryLogValues } from "@/lib/discovery";
import { useDecisions, useDiscoveryNotes, useWorkbook } from "@/lib/workbook";
import { downloadText } from "@/lib/download";
import PrivacyNote from "@/components/workbook/PrivacyNote";
import DiscoveryForm from "@/components/discovery/DiscoveryForm";
import DiscoveryCard from "@/components/discovery/DiscoveryCard";
import WorkbookSources from "@/components/discovery/WorkbookSources";
import DiscoveryFlowEntry from "@/components/discovery/DiscoveryFlowEntry";

/**
 * Discoveries saved from Discovery before the Discovery Record took them over, read straight from the account.
 * Shows only threads no record points at, so a moved discovery appears once. When migration is switched on for
 * this account (see MIGRATION_SWITCH), it runs first; until then the earlier saves are shown and edited in place.
 */
function useEarlierDiscoveries(email) {
  const [threads, setThreads] = useState([]);
  const [state, setState] = useState("loading");

  const refresh = useCallback(async () => {
    try {
      if (migrationAllowed(email)) {
        try {
          await migrateThreadsToRecords();
          // Always read again: another tab may have done the move while this one waited its turn.
          await reloadDiscoveries();
        } catch (error) {
          // Nothing is lost: anything not moved is still shown below from its original copy.
          console.error("Discovery migration did not finish", error);
        }
      }
      const [records, all, movedIds] = await Promise.all([listAllDiscoveryRecords(), listAllThreads(), readMovedThreadIds()]);
      setThreads(unmovedThreads(all, records, movedIds));
      setState("ready");
    } catch (error) {
      console.error("Earlier discoveries could not load", error);
      setState("failed");
    }
  }, [email]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { threads, setThreads, state };
}

function newestFirst(a, b) {
  return (a.created_date || "") < (b.created_date || "") ? 1 : -1;
}

function DiscoverySynthesis({ discoveries, answers, journalEntries }) {
  const [params]=useSearchParams();
  const { isAuthenticated } = useAuth();
  const [expanded, setExpanded] = useState(()=>params.get("compare")==="1");
  const [picked, setPicked] = useState([]);
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState("");
  const [insight, setInsight] = useState("");
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const entriesParam=params.get("entries") || "";
  useEffect(()=>{if(params.get("compare")==="1")setExpanded(true);if(!entriesParam)return;const ids=entriesParam.split(",").slice(0,6);const answerSources=entriesFromAnswers(answers,journalEntries);const chosen=journalEntries.filter(entry=>ids.includes(entry.id)&&entry.body?.trim()).map(entry=>{const answer=answerSources.find(item=>item.journal_id===entry.id);return answer?{id:"answer:"+answer.key,label:answer.key.split("#")[0]+" · "+answer.label,text:answer.value.slice(0,1500)}:{id:"journal:"+entry.id,label:entry.lesson_title||entry.prompt_label||"Journal entry",text:entry.body.slice(0,1500)};});setPicked(chosen);setConfirmed(false);setReply("");setInsight("");},[entriesParam, params.get("compare"), journalEntries.length]);
  if (!USE_SUPABASE || !isAuthenticated) return null;
  const sources = [
    ...discoveries.filter(item => item.body?.trim()).map(item => ({ id: "discovery:" + item.id, label: item.title || "Discovery", text: item.body })),
    ...entriesFromAnswers(answers,journalEntries).map(item => ({ id:"answer:" + item.key, label:item.key.split("#")[0]+" · "+item.label, text:item.value })),
    ...journalEntries.filter(item => item.body?.trim() && (item.kind !== "lesson" || item.follow_up_of || item.revision_of)).map(item=>({id:"journal:"+item.id,label:item.lesson_title||item.prompt_label||"Journal entry",text:item.body})),
  ];
  const change = next => { if (saving) return; setPicked(next); setConfirmed(false); setReply(""); setInsight(""); setStatus(""); };
  const toggle = item => change(picked.some(x=>x.id===item.id) ? picked.filter(x=>x.id!==item.id) : [...picked,{...item,text:item.text.slice(0,1500)}]);
  const canCompare = confirmed && picked.length>=1 && picked.length<=6 && picked.every(x=>x.text.trim()) && !busy;
  const compare = async () => {
    if (!canCompare) return;
    setBusy(true); setReply(""); setInsight(""); setStatus("");
    try {
      const {data:{session}}=await supabase.auth.getSession();
      if(!session?.access_token) throw new Error("Please sign in again.");
      const response=await fetch("/api/discoveryCompanion",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify({mode:"synthesis",sampleConsent:true,sources:picked.map(({id,text},index)=>({label:id.startsWith("answer:")?"Workbook observation "+(index+1):id.startsWith("journal:")?"Journal observation "+(index+1):"Discovery observation "+(index+1),text}))})});
      const data=await response.json();
      if(!response.ok||!data.ok) throw new Error(data.error||"Could not compare these notes.");
      setReply(data.reply);
      setInsight(typeof data.insight==="string"?data.insight.slice(0,1500):"");
    } catch(error){setStatus(error.message||"Comparison unavailable.");}
    finally {setBusy(false);setConfirmed(false);}
  };
  const keep=async()=>{
    if(saving||!insight.trim())return;
    setSaving(true);setStatus("");
    try{
      const saved=await createDiscoveryConfirmed({title:"Connections across my discoveries",body:insight.trim(),source:{kind:"discovery_synthesis",label:"Selected Discovery, workbook and journal observations"}});
      if(!saved?.id)throw new Error("No confirmation");
      setInsight("");setStatus("Saved. Review and place it on your Life Map whenever you want.");
    }catch{setStatus("Could not save. Your draft is still here.");}
    finally{setSaving(false);}
  };
  return <section className="rounded-xl border border-border bg-card p-5 space-y-3" aria-label="Connect my discoveries">
    <h2 className="text-xl font-semibold">Connect the dots</h2>
    <p className="text-sm text-muted-foreground">Compare lesson observations, journal entries and discoveries for recurring interests, helpful conditions, contradictions, and possibilities.</p>
    <Button type="button" variant="outline" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?"Hide comparison":"Explore connections with AI"}</Button>
    {expanded&&<div className="space-y-3">
      <p className="text-sm">Select one to six observations, then edit them into non-personal examples. Nothing goes to Gemini until you choose Explore selected observations.</p>
      <div className="max-h-[280px] overflow-auto rounded border p-3 space-y-2">
        {!sources.length&&<p className="text-sm">No saved notes yet. Add sample observations to explore.</p>}
        {sources.map(item=><label key={item.id} className="flex gap-2 text-sm"><input type="checkbox" checked={picked.some(x=>x.id===item.id)} disabled={busy||saving||(picked.length>=6&&!picked.some(x=>x.id===item.id))} onChange={()=>toggle(item)}/><span className="min-w-0 break-words"><strong>{item.label}</strong><br/>{item.text.slice(0,150)}{item.text.length>150?"…":""}</span></label>)}
      </div>
      <Button type="button" variant="outline" disabled={busy||picked.length>=6} onClick={()=>change([...picked,{id:"sample:"+crypto.randomUUID(),label:"Sample observation",text:""}])}>Add sample observation</Button>
      {picked.map((item,index)=><div key={item.id} className="space-y-1 rounded-lg border p-3"><label className="text-sm font-medium" htmlFor={"compare-source-"+index}>{index+1}. {item.label}</label><textarea id={"compare-source-"+index} maxLength={1500} disabled={busy||saving} rows={3} value={item.text} className="w-full rounded border bg-background p-2 text-sm" onChange={e=>change(picked.map(x=>x.id===item.id?{...x,text:e.target.value}:x))}/><button type="button" disabled={busy||saving} className="text-xs underline" onClick={()=>change(picked.filter(x=>x.id!==item.id))}>Remove</button></div>)}
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={confirmed} disabled={busy} onChange={e=>setConfirmed(e.target.checked)}/> I’m 18 or older, and I’ve reviewed these non-personal examples for sharing with Gemini. <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer" className="underline">AI data terms</a></label>
      <Button type="button" disabled={!canCompare} onClick={compare}>{busy?"Looking for connections…":"Explore selected observations"}</Button>
      {reply&&<div className="rounded-lg border p-4 space-y-3"><p className="whitespace-pre-wrap break-words text-sm">{reply}</p><label htmlFor="synthesis-insight" className="block text-sm font-medium">An insight I want to keep (optional)</label><textarea id="synthesis-insight" rows={3} maxLength={1500} value={insight} onChange={e=>setInsight(e.target.value)} className="w-full rounded border bg-background p-2 text-sm" placeholder="Edit or write only what fits."/><Button type="button" disabled={saving||!insight.trim()} onClick={keep}>{saving?"Saving…":"Keep in Discovery Record"}</Button><div><Link to="/map" className="text-sm underline">Open your Life Map</Link></div></div>}
      <p role="status" className="text-sm">{status}</p>
    </div>}
  </section>;
}

function KeptDiscoveries() {
  const discoveries = useDiscoveries();
  const { user } = useAuth();
  const earlier = useEarlierDiscoveries(user?.email);
  const { answers } = useWorkbook();
  const journalEntries=useJournalEntries();
  const decisions = useDecisions();
  const notes = useDiscoveryNotes();
  const [adding, setAdding] = useState(false);
  const [status, setStatus] = useState("");
  const { toast } = useToast();

  /** The form stays open when the browser refuses the write, so nothing typed is lost. */
  const add = (values) => {
    const created = createDiscovery(values);
    const kept = listDiscoveries().some((item) => item.id === created.id);
    if (kept) {
      setAdding(false);
      setStatus("Added to your Discovery Record.");
      toast({ title: "Added to your Discovery Record." });
    } else {
      setStatus("This browser did not keep the entry, so it is still open below.");
      toast({ title: "That did not save. Try again." });
    }
  };

  const download = () => {
    const blocks = [];

    if (discoveries.length || earlier.threads.length) {
      const fromThreads = earlier.threads.map((thread) => ({
        title: thread.title,
        body: thread.response,
        created_date: thread.created_date,
        source: { question_text: thread.question_text, option_label: thread.option_label, notes: thread.notes },
      }));
      const lines = [...discoveries, ...fromThreads].map((entry) => {
        const parts = [`### ${entry.title || moment(entry.created_date).format("D MMMM YYYY")}`];
        parts.push(entry.body || "(no words yet)");
        if (entry.decision) parts.push(`Next decision: ${entry.decision}`);
        (entry.decision_updates || []).forEach((update) =>
          parts.push(`Earlier decision: ${update.decision} (${moment(update.date).format("D MMMM YYYY")})`)
        );
        const from = entry.source && (entry.source.lesson_title || entry.source.label || entry.source.question_text);
        if (from) parts.push(`From: ${from}`);
        if (entry.source && entry.source.option_label) parts.push(`You chose: ${entry.source.option_label}`);
        if (entry.source && entry.source.notes) parts.push(`Your notes: ${entry.source.notes}`);
        contextRows(entry.context).forEach((row) => parts.push(`- ${row.label} ${row.value}`));
        return parts.join("\n");
      });
      blocks.push(`## Discoveries you chose to keep\n${lines.join("\n\n")}`);
    }

    blocks.push(`## Current life context\n${notes.context || "(nothing written yet)"}`);
    const fromAnswers = entriesFromAnswers(answers,journalEntries);
    Object.entries(GROUP_LABELS).forEach(([section, label]) => {
      const items = fromAnswers.filter((item) => item.section === section);
      blocks.push(
        `## ${label}\n${
          items.length ? items.map((item) => `- ${item.label}: ${item.value}`).join("\n") : "- (nothing yet)"
        }`
      );
    });
    const tryLog = tryLogValues(answers).filter((item) => item.value);
    if (tryLog.length) {
      blocks.push(`## Try log\n${tryLog.map((item) => `- ${item.label}: ${item.value}`).join("\n")}`);
    }
    const decided = Object.entries(decisions || {}).filter(([, value]) => value);
    if (decided.length) {
      blocks.push(`## Next decisions\n${decided.map(([code, value]) => `- ${code}: ${value}`).join("\n")}`);
    }

    downloadText("entrepalooza-discovery-record.md", `# Discovery Record\n\n${blocks.join("\n\n")}`);
  };

  const afterDelete = (result) => {
    const words = result?.originalKept
      ? "Deleted from your Discovery Record. An earlier saved copy couldn’t be removed. It is hidden and won’t come back. Delete your whole Discovery Record in Settings to clear it, or email Start@buildotherwise.org."
      : "Deleted from your Discovery Record.";
    setStatus(words);
    toast({ title: words });
  };

  const items = [
    ...discoveries.map((entry) =>
      isDiscoveryFlowRecord(entry)
        ? {
            kind: "flow",
            key: `record-${entry.id}`,
            created_date: entry.created_date,
            editable: editableFromRecord(entry),
            onSave: (next) => updateDiscoveryConfirmed(entry.id, recordPatchFromEdit(entry, next)),
            onDelete: async () => afterDelete(await removeDiscoveryConfirmed(entry.id)),
          }
        : { kind: "card", key: `record-${entry.id}`, created_date: entry.created_date, entry }
    ),
    ...earlier.threads.map((thread) => ({
      kind: "flow",
      key: `thread-${thread.id}`,
      created_date: thread.created_date,
      editable: editableFromThread(thread),
      onSave: async (next) => {
        const saved = await updateThread(thread.id, next);
        earlier.setThreads((list) => list.map((t) => (t.id === thread.id ? { ...t, ...next, ...(saved || {}) } : t)));
      },
      onDelete: async () => {
        await deleteThread(thread.id);
        earlier.setThreads((list) => list.filter((t) => t.id !== thread.id));
        afterDelete({ originalKept: false });
      },
    })),
  ].sort(newestFirst);

  return (
    <div className="space-y-7">
      <header className="border-b border-border pb-5"><p className="text-sm text-muted-foreground">Keep the insights worth revisiting. Compare selected discoveries and workbook observations, or place an insight on your Life Map.</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button
            type="button"
            aria-expanded={adding}
            onClick={() => setAdding(!adding)}
            className="rounded-md bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
            Add a discovery
          </Button>
          <Button type="button" variant="outline" onClick={download} className="rounded-md border-input bg-card">
            <Download className="mr-2 h-4 w-4" aria-hidden="true" />
            Download
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => window.print()}
            className="rounded-md border-input bg-card"
          >
            <Printer className="mr-2 h-4 w-4" aria-hidden="true" />
            Print
          </Button>
        </div>
        <div className="mt-3"><PrivacyNote>Your discoveries are saved to your account. <Link to="/map" className="underline">Open your Life Map</Link>.</PrivacyNote></div>
      </header>

      <section className="space-y-4">
        <h2 className="workbook-label">Discoveries you chose to keep</h2>

        {adding ? <DiscoveryForm onSubmit={add} onCancel={() => setAdding(false)} /> : null}

        <p aria-live="polite" className="text-[15px] text-accent-ink">
          {status}
        </p>

        {earlier.state === "failed" ? (
          <p className="text-[15px] text-muted-foreground">
            Some discoveries you saved earlier didn’t load. Refresh the page. Nothing has been deleted.
          </p>
        ) : null}

        {items.length ? (
          <div className="space-y-3">
            {items.map((item) =>
              item.kind === "card" ? (
                <DiscoveryCard key={item.key} entry={item.entry} />
              ) : (
                <DiscoveryFlowEntry key={item.key} item={item.editable} onSave={item.onSave} onDelete={item.onDelete} />
              )
            )}
          </div>
        ) : adding || earlier.state === "loading" ? null : (
          <div className="rounded-xl border border-dashed border-input bg-card p-5">
            <p className="text-[17px] font-semibold text-foreground">Nothing kept yet.</p>
            <p className="mt-2 max-w-[68ch] text-[16px] leading-relaxed text-muted-foreground">
              Keep something when it is worth carrying forward, here or with Save to Discovery Record on your dashboard.
              Answers you saved in the steps below are already yours and do not need adding here.
            </p>
          </div>
        )}
      </section>

      <DiscoverySynthesis discoveries={discoveries} answers={answers} journalEntries={journalEntries} />
      <WorkbookSources />
    </div>
  );
}
export default function DiscoveryRecordPage() {
  const [params,setParams]=useSearchParams();
  const requested=params.get("view");
  const view=["learning","progress"].includes(requested)?requested:"discoveries";
  const tabs=[["discoveries","Discoveries"],["learning","Learning records"],["progress","Learning progress"]];
  return <div className="space-y-5">
    <header><h1>Discovery Record</h1><p className="mt-2 text-muted-foreground">Review discoveries you want to keep, your learning records, and your progress.</p></header>
    <nav aria-label="Record views" className="flex flex-wrap gap-2">
      {tabs.map(([id,label])=><button type="button" key={id} aria-pressed={view===id} onClick={()=>setParams(id==="discoveries"?{}:{view:id})} className={"rounded-lg border px-3 py-2 text-sm "+(view===id?"bg-primary text-primary-foreground font-semibold":"bg-card hover:bg-secondary")}>{label}</button>)}
    </nav>
    {view==="discoveries"?<KeptDiscoveries/>:view==="learning"?<MyRecordsPage/>:<DiscoveryMapPage/>}
  </div>;
}
