import React, { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import PromptField from "../PromptField";
import { useAuth } from "@/lib/AuthContext";
import { supabase } from "@/api/supabaseCompat";
import { reloadDiscoveries } from "@/lib/discoveries";
import { getAnswer, useAnswers } from "@/lib/workbook";
import {
  noticeCandidates, chosenNotice, moduleOneStartingPoint, readAnswer, recordAnswer,
  splitMulti, SUPPORT_OPTIONS, SUPPORT_NONE, joinMulti
} from "@/lib/moduleOne";
import useKeptObservations from "../useKeptObservations";
import { EarlierAnswers, FinishControl, MultiChoice, P, Panel, PartFlow, Quote } from "./parts";

const LABEL = "What observation or question would you like to bring into Module 2?";

/** M1-L3 is a short handoff. The existing route and answer keys stay intact. */
function Handoff({ lesson, answers }) {
  const mode = readAnswer(answers, lesson.code, "carry-mode");
  const chosen = moduleOneStartingPoint(answers);
  const own = readAnswer(answers, lesson.code, 1);
  const savedNotice = chosenNotice(answers);
  const discoveries = useKeptObservations();
  const candidates = [...noticeCandidates(answers), ...discoveries];
  const rows = [
    ...(savedNotice ? [{ key: "kept", label: "What you chose in Lesson 1", value: savedNotice }] : []),
    ...candidates,
    ...(own ? [{ key: "earlier", label: "Your earlier starting point", value: own }] : []),
  ].filter((row, i, all) => all.findIndex(item => item.value === row.value) === i);
  const [writing, setWriting] = useState(false);
  const [rev, setRev] = useState(0);
  const { user } = useAuth();
  const navigate = useNavigate();
  const [saveState,setSaveState] = useState("");
  const draftRef = useRef(null);
  const bindDraft = (_key, field) => { draftRef.current = field; };
  const keep = async value => { if(!value || !user?.id || !supabase)return;setSaveState("Saving…");const {error}=await supabase.rpc("keep_module_one_choice",{p_text:value});if(error){setSaveState("Saved in your workbook. Couldn’t add to Discovery Record yet; tap again to retry.");return;}setSaveState("Discovery Record updated");reloadDiscoveries(); };
  const choose = (value) => {
    setWriting(false);
    if (value) {
      recordAnswer(lesson, 1, value, LABEL);
      recordAnswer(lesson, "carry-mode", "Change it", "My Module 1 starting point");
      keep(value);
    } else {
      recordAnswer(lesson, "carry-mode", "Leave it open", "My Module 1 starting point");
    }
    setRev(v => v + 1);
  };
  const sourceLabel = row => row.key === "notice-text" ? "From Notice" : row.key === "connection" || row.key === "stood-out" ? "From Connect" : row.key.startsWith("explore-") || row.key.startsWith("scene-") || row.key.startsWith("card-") ? "From Discover · " + row.label : row.label;
  const legacyRows = [["willing","What I was willing to try"],["approach","How I would approach it"],["revisit","When I might check in"],[4,"A thought I saved earlier"]].map(([key,label])=>({key,label,value:readAnswer(answers, lesson.code, key)})).filter(row=>row.value);
  const support = splitMulti(readAnswer(answers, lesson.code, "support"));
  return (
    <div className="space-y-5">
      <P>Choose something you noticed earlier. In Module 2, you’ll get a chance to explore it.</P>
      <div role="group" aria-label="Choose a starting point" className="space-y-2">
        {rows.map(row => (
          <button key={row.key} type="button" aria-pressed={!writing && chosen === row.value && mode !== "Leave it open"} onClick={() => choose(row.value)}
            className={`block w-full rounded-lg border px-4 py-3 text-left break-words ${!writing && chosen === row.value && mode !== "Leave it open" ? "border-accent-ink bg-accent-ink text-primary-foreground" : "border-input bg-card hover:bg-secondary"}`}>
            <span className="block text-[13px] opacity-80">{sourceLabel(row)}</span>
            <span className="block whitespace-pre-wrap text-[16px]">{row.value}</span>
          </button>
        ))}
        <button type="button" aria-pressed={writing} onClick={() => { setWriting(true); recordAnswer(lesson, "carry-mode", "Change it", "My Module 1 starting point"); }}
          className="block min-h-[44px] w-full rounded-lg border border-input bg-card px-4 py-3 text-left text-[16px]">Write something different</button>
        <button type="button" aria-pressed={mode === "Leave it open"} onClick={() => choose("")}
          className={`block min-h-[44px] w-full rounded-lg border px-4 py-3 text-left text-[16px] ${mode === "Leave it open" ? "border-accent-ink bg-accent-ink text-primary-foreground" : "border-input bg-card"}`}>Nothing specific yet</button>
      </div>
      {writing ? <PromptField key={rev} lessonCode={lesson.code} lessonTitle={lesson.title} index={1} label={LABEL} variant="inline" fieldKey="carry-draft" onBind={bindDraft} onSaved={() => { const value = getAnswer(lesson.code,1); if(value) setSaveState("Ready to carry forward"); }} /> : null}
      <details className="rounded-lg border border-border p-3">
        <summary className="cursor-pointer font-medium text-[15px]">Anything that would make exploring easier? (optional)</summary>
        <div className="mt-3 space-y-3">
          <MultiChoice options={SUPPORT_OPTIONS} values={support} only={SUPPORT_NONE} onChange={next => recordAnswer(lesson, "support", joinMulti(next), "What makes exploring workable for me")} />
          <PromptField lessonCode={lesson.code} lessonTitle={lesson.title} index="support-other" label="Anything else (optional)" variant="inline" compact />
        </div>
      </details>
      {saveState ? <p role="status" className="text-sm text-muted-foreground">{saveState}</p> : null}
      <Link to="/lesson/M2-L1" onClick={async e => { e.preventDefault(); const current = writing ? (draftRef.current?.getValue() ?? getAnswer(lesson.code,1)) : chosen; if(writing && current) recordAnswer(lesson,1,current,LABEL); if(current && (writing || saveState !== "Discovery Record updated")) await keep(current); navigate("/lesson/M2-L1"); }} className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-primary px-5 text-[16px] font-medium text-primary-foreground hover:bg-primary/90">Go to Module 2<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
      {legacyRows.length ? <details className="rounded-lg border border-border p-3">
        <summary className="cursor-pointer text-[15px] font-medium">Earlier answers from My Way Forward</summary>
        <div className="mt-3 space-y-3">
          {legacyRows.map(row => <Quote key={row.key} label={row.label}>{row.value}</Quote>)}
        </div>
      </details> : null}
      <EarlierAnswers code={lesson.code} answers={answers} />
      <FinishControl code={lesson.code} answers={answers} />
    </div>
  );
}

export default function AgreementLesson({ lesson }) {
  const answers = useAnswers();
  const parts = [{ id: "handoff", short: "Next", title: "What would you like to explore?", content: <Handoff lesson={lesson} answers={answers} /> }];
  return <PartFlow lessonCode={lesson.code} parts={parts} storageVersion={2} />;
}
