import React, { useEffect, useRef, useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Link, useNavigate } from "react-router-dom";
import { takeWelcomeDestination } from "@/lib/welcomeReturn";
import { ArrowLeft, ArrowRight, List } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useStore } from "@/lib/store";
import { moduleOneStartingPoint } from "@/lib/moduleOne";
import { supabase, USE_SUPABASE } from "@/api/supabaseCompat";
import Prose from "./Prose";
import PrivacyNote from "./PrivacyNote";
import RouteChips from "./RouteChips";
import PromptField from "./PromptField";
import DecisionPicker from "./DecisionPicker";
import CarryForward from "./CarryForward";
import StepNav from "./StepNav";
import StepHeader from "./StepHeader";
import FeedbackForm from "./FeedbackForm";
import LessonBeats from "./LessonBeats";
import WorkedExample from "./WorkedExample";
import StepReading from "./StepReading";
import DiscoverySampler, { OPTIONS as DISCOVERY_OPTIONS } from "./DiscoverySampler";
import DiscoveryFollowThrough from "./DiscoveryFollowThrough";
import TryPlanner from "./TryPlanner";
import TryCheckIn from "./TryCheckIn";
import NoticeFlow from "./NoticeFlow";
import LetMeIn from "./LetMeIn";
import SelfSketch from "./SelfSketch";
import ComeBackAfterTry from "./ComeBackAfterTry";
import { isAfterTryStep } from "@/lib/afterTry";
import { interactionsFor, lessonOwner } from "@/lib/interactions";
import NoticeLesson from "./moduleOne/NoticeLesson";
import AttentionLesson from "./moduleOne/AttentionLesson";
import AgreementLesson from "./moduleOne/AgreementLesson";
import PlanLesson from "./moduleTwo/PlanLesson";
import TryLesson from "./moduleTwo/TryLesson";
import DiscoverLesson from "./moduleTwo/DiscoverLesson";
import SequenceLesson from "./moduleFive/SequenceLesson";
import ResponseLesson from "./moduleFive/ResponseLesson";
import CloseLesson from "./moduleFive/CloseLesson";
import SetupLesson from "./moduleThree/SetupLesson";
import ChangeLesson from "./moduleThree/ChangeLesson";
import M3ReviewLesson from "./moduleThree/ReviewLesson";
import SeparateLesson from "./moduleFour/SeparateLesson";
import ActionLesson from "./moduleFour/ActionLesson";
import ReviewLesson from "./moduleFour/ReviewLesson";
import { journalStepHref, saveAnswer } from "@/lib/journal";
import DecisionFollowUp from "./DecisionFollowUp";
import { BridgeIn, BridgeOut } from "./ModuleBridge";
import { bridgeIn, bridgeOut } from "@/lib/moduleBridges";
import { decisionOptionsFor, participationRoutesFor, routeGuidanceFor, setAnswer, useAnswers, answerKey } from "@/lib/workbook";
import { AGREEMENT_APPROACH, AGREEMENT_CODE, AGREEMENT_NOTE, AGREEMENT_WHY, JOIN_CHOICES, isGettingStartedLesson, joinChoiceText, splitChoice } from "@/lib/gettingStarted";
import LearningAgreement from "@/components/gettingStarted/LearningAgreement";
import GoDeeperJournal from "./GoDeeperJournal";
import { hasGoDeeper } from "@/lib/journalPrompts";

/** Steps drawn entirely by one interactive piece (see src/lib/interactions.js). */
const OWNED_LESSONS = {
  m1Notice: NoticeLesson,
  m1Attention: AttentionLesson,
  m1Agreement: AgreementLesson,
  m2Plan: PlanLesson,
  m2Try: TryLesson,
  m2Discover: DiscoverLesson,
  m5Sequence: SequenceLesson,
  m5Response: ResponseLesson,
  m5Close: CloseLesson,
  m3Setup: SetupLesson,
  m3Change: ChangeLesson,
  m3Review: M3ReviewLesson,
  m4Separate: SeparateLesson,
  m4Action: ActionLesson,
  m4Review: ReviewLesson,
};

/** O.5's second box holds the join choice. On the step page it is a set of buttons, not a writing box. */
const JOIN_CHOICE_CODE = "O.5";
const JOIN_CHOICE_INDEX = 1;
/** The step that ends with a "Let me in" tap. */
const LET_ME_IN_CODE = "O.1";

function JoinChoicePicker({ lessonCode, lessonTitle, index, label }) {
  const answers = useAnswers();
  /** The choice is kept on the step and copied into the journal, like a typed answer. */
  const record = (text) => {
    setAnswer(lessonCode, index, text);
    saveAnswer({
      lessonCode,
      lessonTitle,
      promptKey: `${lessonCode}#${index}`,
      promptLabel: label,
      body: text,
    });
  };
  const { choice, note } = splitChoice((answers || {})[answerKey(lessonCode, index)]);
  const id = `${lessonCode}-${index}`;
  return (
    <fieldset>
      <legend className="block text-[16px] font-medium leading-snug text-foreground">{label}</legend>
      <p className="mt-1 text-[14px] text-muted-foreground">Pick one. No explanation needed.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {JOIN_CHOICES.map((option) => {
          const active = choice === option;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={active}
              onClick={() => record(joinChoiceText(active ? "" : option, note))}
              className={`rounded-md border px-3.5 py-2 text-[15px] transition ${
                active ? "border-accent-ink bg-accent-ink text-primary-foreground" : "border-input bg-card text-foreground hover:bg-secondary"
              }`}
            >
              {option}
            </button>
          );
        })}
      </div>
      <label htmlFor={id} className="mt-3 block text-[14px] text-muted-foreground">
        Add a note if you want (for example, the adjustments you'd like)
      </label>
      <Textarea
        id={id}
        rows={2}
        value={note}
        onChange={(event) => record(joinChoiceText(choice, event.target.value))}
        placeholder="Optional."
        className="mt-1 w-full resize-y rounded-md border border-input bg-card px-3 py-2 text-[16px] leading-relaxed"
      />
    </fieldset>
  );
}

/** Next Decision stays on the closing step. Earlier steps already have a route choice. */
const DECISION_HELD_UNTIL_CLOSE = new Set(["M3-L1", "M3-L2", "M5-L1", "M5-L2"]);

function routeChangesQuestions(code) {
  return code === "M1-L1" || code === "M1-L3" || code === "M3-L2" || code === "M5-L2";
}

/** Hide prompts that belong to a route the participant did not pick. */
function promptForRoute(lesson, prompt, route) {
  const text = String(prompt || "");
  const selected = String(route || "").trim();
  if (lesson.code === "M5-L2") {
    const continuation = /continuation/i.test(selected);
    const navigation = /navigation/i.test(selected);
    if (/^Continuation:/i.test(text)) return continuation;
    if (/^Navigation:/i.test(text)) return navigation;
    return continuation || navigation;
  }
  // Couldn't get to it yet: questions about an encounter that didn't happen are left out;
  // the access questions above take their place.
  if (lesson.code === "M2-L2" && /couldn.?t access/i.test(selected)) {
    return !/actually do or observe|surprised, frustrated|helped or made participation|take in time, money|attention change|people, setting, instructions/i.test(text);
  }
  if (lesson.code === "M3-L2" && /what actually happened|effort or discomfort|might you try again/i.test(text)) {
    return /^attempt it\b/i.test(selected);
  }
  return true;
}

/** The full journal-minimum paragraph is shown on the first steps; after that, a one-line reminder. */
const JOURNAL_MINIMUM_FULL_ON = ["O.1", "O.6"];
const JOURNAL_MINIMUM_SHORT =
  "**Journal minimum:** Save at least one short note for this step. “I don’t know yet” counts. Saving is not sharing.";

function teachTextFor(lesson) {
  const text = String(lesson.teach || "");
  if (JOURNAL_MINIMUM_FULL_ON.includes(lesson.code)) return text;
  return text.replace(/\*\*Journal minimum:\*\*[^\n]*/, JOURNAL_MINIMUM_SHORT);
}

function Module3ExperienceBridge({ lessonCode }) {
  const answers = useAnswers();
  const choice = DISCOVERY_OPTIONS.find((item) => item.id === answers[answerKey("M2-L1", 20)]);
  const notes = [0, 1, 2, 3, 4].map((i) => answers[answerKey("M2-L2", i)]).filter((v) => String(v || "").trim());
  const firstNote = String(answers[answerKey("M2-L2", 1)] || "").trim();
  return (
    <div className="space-y-3">
      <p className="text-[16px] leading-relaxed text-foreground">
        Module 3 examines the <strong>conditions around a task</strong>—instructions, time, noise, help, and choice. Start with your Module 2 encounter when you have one. Otherwise use an ordinary task from this week, or the reply example below.
      </p>
      {/* On M3-L1 the Module 2 recap lives in "Picking up from Module 2" above, so it isn't repeated here. */}
      {lessonCode !== "M3-L1" && choice ? <div className="rounded-lg bg-secondary p-3">
        <p className="text-[14px] text-muted-foreground">A possibility you explored in Module 2</p>
        <p className="mt-1 font-medium text-foreground">{choice.field}</p>
        <p className="mt-1 text-[15px] text-foreground">{choice.task}</p>
        <p className="mt-2 text-[14px] text-muted-foreground">This suggests a subject to investigate, not proof you completed the task.</p>
      </div> : null}
      {lessonCode === "M3-L1" ? null : firstNote ? <div className="rounded-lg border border-border p-3">
        <p className="text-[14px] text-muted-foreground">What you recorded doing or observing</p>
        <p className="mt-1 whitespace-pre-wrap text-[15px] text-foreground">{firstNote}</p>
      </div> : notes.length ? <p className="text-[14px] text-muted-foreground">You saved other observations in Module 2, but did not describe a completed activity.</p> : <p className="text-[14px] text-muted-foreground">No Module 2 observations are recorded. You can still complete this lesson without inventing a past experience.</p>}
      <div className="rounded-lg border border-border p-3">
        <p className="text-[15px] font-medium text-foreground">If you are not using a real task</p>
        <p className="mt-1 text-[15px] leading-relaxed text-foreground">The example below is a three-sentence reply, shown once as a paragraph and once as a checklist. You can write it or only read the two setups.</p>
      </div>
      {lessonCode === "M3-L2" ? <p className="text-[15px] text-foreground">To compare conditions, use the same reply with the two instruction formats, or choose a real task you already know. Keep the task similar, and remember that familiarity from the first attempt could affect the second.</p> : null}
    </div>
  );
}

function Module3ReviewBridge() {
  const answers = useAnswers();
  const previous = [
    { code: "M3-L1", labels: ["Task considered", "Condition identified"], indexes: [0, 1] },
    { code: "M3-L2", labels: ["Condition to change", "Task kept similar", "Time limit and stop rule", "Balance signal", "What happened or why it was not tried", "Effort or discomfort", "What might be tested again"], indexes: [0, 1, 2, 3, 4, 5, 6] },
  ];
  const entries = previous.flatMap((step) => step.indexes.map((index, i) => ({
    key: step.code + "-" + index,
    label: step.labels[i],
    value: String(answers[answerKey(step.code, index)] || "").trim(),
  }))).filter((item) => item.value);
  return (
    <div className="space-y-4">
      <p className="text-[16px] leading-relaxed text-foreground">Before reviewing your result, look at what you actually recorded. An intended change is not evidence it was tried. An observation does not automatically prove what caused it.</p>
      {entries.length ? (
        <div className="space-y-3">
          {entries.map((entry) => <div key={entry.key} className="border-l-2 border-border pl-3">
            <p className="text-[13px] text-muted-foreground">{entry.label}</p>
            <p className="mt-1 whitespace-pre-wrap text-[15px] text-foreground">{entry.value}</p>
          </div>)}
          <p className="text-[15px] text-muted-foreground">What does this support? What else could explain the result? What did the task cost in time, effort, or support?</p>
        </div>
      ) : <p className="rounded-lg border border-dashed border-input p-3 text-[15px] text-muted-foreground">You haven't recorded a task-condition attempt yet. You may use the reply example to notice what the two instruction formats ask for, or leave the outcome unknown. There is no single correct reply, and no made-up result is needed.</p>}
      <p className="text-[14px] text-muted-foreground">A useful takeaway can be a tentative observation, a condition to test again, or a question you cannot answer yet. The next module will examine how claims compare with available evidence.</p>
    </div>
  );
}

function DiscoveryReviewNotes() {
  const answers = useAnswers();
  const selected = DISCOVERY_OPTIONS.find((item) => item.id === answers[answerKey("M2-L1", 20)]);
  const questions = [
    "What caught your attention?",
    "What did you actually do or observe?",
    "What surprised, frustrated, or interested you?",
    "What helped or made participation difficult?",
    "What did it take in time, money, energy, or support?",
  ];
  const notes = [
    ...questions.map((label, index) => ({ label, value: answers[answerKey("M2-L2", index)] })),
    ...["What kind of encounter did you actually have: reading, watching, a conversation, a visit, doing an activity yourself, or a combination? If you did not have an opportunity, record that.","At what point did your attention change? Was there a particular part you wanted to understand better?","How did the people, setting, instructions, or available support affect the experience? What remains uncertain?"].map((label, index) => ({ label, value: answers[answerKey("M2-L2", 11 + index)] })),
    { label: "What got in the way", value: answers[answerKey("M2-L2", 30)] },
    { label: "The smallest version that doesn't need it", value: answers[answerKey("M2-L2", 31)] },
    { label: "Who or what might know a way around it", value: answers[answerKey("M2-L2", 32)] },
  ]
    .filter((item) => String(item.value || "").trim());
  return (
    <div className="space-y-4">
      {selected ? <div className="rounded-lg bg-secondary p-4">
        <p className="text-[14px] text-muted-foreground">Your selected starting point from Lesson 1</p>
        <p className="mt-1 font-medium text-foreground">{selected.field}</p>
        <p className="mt-2 text-[15px] text-foreground">{selected.fact}</p>
        {selected.source ? <a className="mt-2 inline-block text-[14px] text-accent-ink underline" href={selected.source} target="_blank" rel="noopener noreferrer">Revisit the source</a> : null}
        <p className="mt-2 text-[14px] text-muted-foreground">Selecting this card does not establish that you completed the activity. Review what you actually recorded below.</p>
      </div> : <p className="text-[15px] text-muted-foreground">No sampler selection was saved. You may have explored something else.</p>}
      {notes.length ? <div className="space-y-3">
        <p className="text-[15px] font-medium">What you recorded in Lesson 2</p>
        {notes.map((note) => <div key={note.label} className="border-l-2 border-border pl-3">
          <p className="text-[13px] text-muted-foreground">{note.label}</p>
          <p className="mt-1 whitespace-pre-wrap text-[15px]">{note.value}</p>
        </div>)}
        <p className="text-[15px] text-muted-foreground">Compare these notes with the source. What is established, and what still needs checking?</p>
      </div> : <p className="rounded-lg border border-border p-3 text-[15px] text-muted-foreground">No Lesson 2 observations are saved yet. You can review what the source taught you, return to try something later, or leave the question open.</p>}
    </div>
  );
}

/** Optional personalized teaching beside the unmodified lesson. Only the chosen sample topic is sent. */
function AdaptiveLesson({ lesson }) {
  const { isAuthenticated, user } = useAuth();
  if (!USE_SUPABASE || !isAuthenticated || !user?.id || !/^M[1-5]-L[1-3]$/.test(lesson.code)) return null;
  return <AdaptiveLessonForm key={user.id} lesson={lesson} user={user} />;
}

function AdaptiveLessonForm({ lesson, user }) {
  const [expanded, setExpanded] = useState(false);
  const [topic, setTopic] = useStore(`adaptLessonTopic::user::${user.id}`, "");
  const answers = useAnswers();
  const order = Number(lesson.module_order);
  const sourceSlots = [
    ...(order >= 2 ? [{ label: "My Module 1 starting point", value: moduleOneStartingPoint(answers) }] : []),
    ...(order >= 3 ? [{ label: "What I discovered in Module 2", value: answers["M2-L3#9"] }, { label: "Something I observed", value: answers["M2-L2#2"] }] : []),
    ...(order >= 4 ? [{ label: "What I learned about my conditions", value: answers["M3-L3#5"] }] : []),
    ...(order >= 5 ? [{ label: "What I learned by checking an assumption", value: answers["M4-L3#4"] }] : []),
    { label: "Something I noticed", value: answers["M1-L1#notice-text"] },
    { label: "A connection I made", value: answers["M1-L1#connection"] },
  ].filter((row,i,all) => typeof row.value === "string" && row.value.trim() && !/^Fictional:/i.test(row.value) && all.findIndex(other=>other.value===row.value)===i);
  const [style, setStyle] = useState("example");
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [requested, setRequested] = useState(null);
  const [confirmed,setConfirmed]=useState(false);
  useEffect(()=>{const refresh=()=>{try{if(user?.id)setConfirmed(localStorage.getItem("entrepalooza-ai-notice-v1:"+user.id)==="yes");}catch{}};refresh();window.addEventListener("entrepalooza:ai-consent",refresh);return()=>window.removeEventListener("entrepalooza:ai-consent",refresh);},[user?.id]);
  const acknowledgeAI=checked=>{setConfirmed(checked);try{if(user?.id&&checked)localStorage.setItem("entrepalooza-ai-notice-v1:"+user.id,"yes");}catch{}window.dispatchEvent(new Event("entrepalooza:ai-consent"));};
  const generate = async () => {
    if (busy || !confirmed) return;
    setBusy(true); setError(""); setReply(""); setRequested({style,topic:topic.trim()});
    try {
      const {data:{session}}=await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Please sign in again.");
      const res=await fetch("/api/discoveryCompanion",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify({mode:"adapt_lesson",lessonCode:lesson.code,style,topic:topic.trim(),sampleConsent:true})});
      const data=await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Could not generate an example.");
      setReply(data.reply);
    }catch(e){setError(e.message || "The personalized example is unavailable.");}
    finally{setBusy(false);}
  };
  return <section className="rounded-xl border border-border bg-card p-4 space-y-3" aria-label="Personalize this lesson">
    <div className="flex flex-wrap justify-between items-center gap-2">
      <div><h2 className="font-semibold text-lg">Make it click for you</h2><p className="text-sm text-muted-foreground">Learn the same idea through something you care about.</p></div>
      <button type="button" className="rounded-lg border px-3 py-2 text-sm font-medium hover:bg-secondary" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?"Close":"Personalize this lesson"}</button>
    </div>
    {expanded&&<div className="space-y-3">
      <fieldset disabled={busy} className="flex flex-wrap gap-2"><legend className="mb-2 text-sm font-medium">What would help?</legend>
        {[["explain","Explain it differently"],["example","Show me an example"],["activity","Something small to try"]].map(([id,label])=><label key={id} className={"rounded-lg border px-3 py-2 text-sm cursor-pointer "+(style===id?"bg-secondary font-medium":"")}><input type="radio" name={"adapt-style-"+lesson.code} checked={style===id} onChange={()=>setStyle(id)} className="mr-2"/>{label}</label>)}
      </fieldset>
      {sourceSlots.length ? <details className="rounded-lg border border-border p-3"><summary className="cursor-pointer text-sm font-medium">Use something I already discovered</summary><p className="mt-2 text-xs text-muted-foreground">Choose one to edit before sending. Keep it general and remove private details.</p><div className="mt-2 space-y-2">{sourceSlots.map(row=><button type="button" key={row.label} disabled={busy} className="block w-full rounded-lg border border-border p-3 text-left text-sm break-words" onClick={()=>setTopic(row.value.slice(0,500))}><span className="block text-xs text-muted-foreground">{row.label}</span>{row.value}</button>)}</div></details> : null}
      <label htmlFor={"adapt-topic-"+lesson.code} className="block text-sm font-medium">Use an interest or topic (optional)</label>
      <input id={"adapt-topic-"+lesson.code} maxLength={500} disabled={busy} value={topic} onChange={e=>setTopic(e.target.value)} className="w-full rounded-lg border bg-background p-3 text-sm" placeholder="e.g., fixing cars, cooking, music, or leave blank"/>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">Your topic stays here for the next lesson. Change it anytime.</p>
        {topic ? <button type="button" disabled={busy} onClick={() => setTopic("")} className="text-xs font-medium text-accent-ink underline">Clear topic</button> : null}
      </div>
      <p className="text-xs text-muted-foreground">Only your chosen example topic and the lesson objective are sent to Gemini when you generate.</p>
      {!confirmed && <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={confirmed} onChange={e=>acknowledgeAI(e.target.checked)} disabled={busy}/><span>I’m 18 or older. I’ll use non-personal, non-confidential examples. Google Gemini receives what I send and may use it to improve its services. <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer" className="underline">Data terms</a></span></label>}
      <button type="button" disabled={busy || !confirmed} onClick={generate} className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60">{busy?"Preparing your example…":"Generate"}</button>
      {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
      {reply&&<div className="space-y-3 rounded-lg bg-secondary/50 border p-4">
        <p className="text-xs font-semibold text-muted-foreground">AI-generated learning aid{requested?.topic?" · "+requested.topic:""}</p>
        <p className="whitespace-pre-wrap break-words leading-relaxed text-sm">{reply}</p>
        <button type="button" className="text-sm font-medium underline" onClick={()=>window.dispatchEvent(new CustomEvent("entrepalooza:companion",{detail:{intent:"learn",draft:"Help me explore this example from "+lesson.title+". "+reply.slice(0,3000)}}))}>Explore this further in Discovery</button>
      </div>}
      <p className="text-xs text-muted-foreground">The original lesson and its activities are unchanged.</p>
    </div>}
  </section>;
}

function LessonDiscoveryGuide({ lesson }) {
  const { isAuthenticated } = useAuth();
  const answers = useAnswers();
  const [showNotes, setShowNotes] = useState(false);
  const notes = Object.entries(answers || {}).filter(([key, value]) => key.startsWith(`${lesson.code}#`) && typeof value === "string" && value.trim()).map(([key, value]) => ({ key, value: value.trim() }));
  if (!USE_SUPABASE || !isAuthenticated) return null;
  const choices = [
    ["reflect", "Explore what I discovered", "Make sense of it and consider what to try next."],
  ];
  return (
    <section className="rounded-2xl border border-border bg-card p-5 space-y-3" aria-label="Explore with Discovery">
      <h2 className="text-xl font-semibold">Continue in Discovery</h2>
      <p className="text-[15px] leading-relaxed">Talk through what you learned or bring a saved observation into your Discovery conversation.</p>
      <div className="grid gap-2">
        {choices.map(([intent, title, description]) => (
          <button key={intent} type="button" className="rounded-lg border border-input p-3 text-left hover:bg-secondary" onClick={() => window.dispatchEvent(new CustomEvent("entrepalooza:companion", { detail: { intent } }))}>
            <span className="block text-[16px] font-medium">{title}</span>
            <span className="block mt-1 text-[14px] text-muted-foreground">{description}</span>
          </button>
        ))}
      </div>
      {notes.length > 0 && <div className="space-y-2">
        <button type="button" className="text-sm underline" aria-expanded={showNotes} onClick={() => setShowNotes(v => !v)}>Explore something I already recorded</button>
        {showNotes && <div className="space-y-2"><p className="text-sm text-muted-foreground">Choose one saved note to prepare an editable chat message. Remove any personal details before sending.</p>
          {notes.map(note => <button key={note.key} type="button" className="block w-full rounded-lg border p-3 text-left text-sm break-words" onClick={() => window.dispatchEvent(new CustomEvent("entrepalooza:companion", { detail: { intent: "reflect", draft: "Help me look for a grounded insight from this activity. Here is what I recorded: " + note.value.slice(0, 3500) } }))}>{note.value}</button>)}
        </div>}
      </div>}
      <p className="text-[13px] text-muted-foreground">This opens an editable draft; nothing from your workbook is sent automatically. </p><Link to="/" className="inline-block text-sm font-medium underline">Return to Discovery →</Link>
    </section>
  );
}

/** Keep lesson navigation visible at the start, independent of progress or completion. */
function LessonShortcutNav({ lesson, stepCount, workbookLink, prev, next }) {
  const previous = prev && prev.module_order === lesson.module_order ? prev : null;
  const following = next && next.module_order === lesson.module_order ? next : null;
  return (
    <nav aria-label="Lesson navigation" className="no-print flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border border-border bg-card px-3 py-1">
      <Link to={workbookLink} className="inline-flex min-h-[44px] items-center gap-1.5 text-[15px] font-semibold text-accent-ink"><List className="h-4 w-4" aria-hidden="true" />All {stepCount} lessons</Link>
      <div className="flex items-center gap-3">
        {previous ? <Link to={`/lesson/${previous.code}`} aria-label={`Previous lesson: ${previous.title}`} className="inline-flex min-h-[44px] items-center gap-1 text-[14px] font-medium text-accent-ink"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Previous</Link> : null}
        {following ? <Link to={`/lesson/${following.code}`} aria-label={`Next lesson: ${following.title}`} className="inline-flex min-h-[44px] items-center gap-1 text-[14px] font-medium text-accent-ink">Next<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link> : null}
      </div>
    </nav>
  );
}

export default function LessonView({
  lesson,
  moduleTitle,
  stepNumber,
  stepCount,
  prev,
  next,
  nextIsModule,
  workbookLink,
  backLabel,
  forward,
  endNote,
  decisions,
  route,
  onRouteChange,
  onDecisionChange,
  carried,
  onCarriedChange,
  carrySources,
  status,
  readings = [],
}) {
  const navigate = useNavigate();
  const decisionOptions = decisionOptionsFor(lesson);
  const optionNames = new Set(decisionOptions.map((option) => option.trim().toLowerCase()));
  const decisionStep = lesson.type === "next_decision";
  const rawTry = lesson.try_prompts || [];
  const rawReflect = lesson.reflect_prompts || [];
  // A step whose interaction owns its questions does not also print the generic prompt boxes.
  const ownsPrompts = interactionsFor(lesson.code).some((item) => item.type === "noticeFlow");
  // Empty slots keep historic answer indices stable when curriculum questions are retired.
  const notAnOption = (prompt) => !ownsPrompts && Boolean(String(prompt || "").trim()) && !optionNames.has(String(prompt).trim().toLowerCase());
  // Try and Reflect questions are numbered in one run: the Reflect boxes start after the
  // Try ones. That way no two questions in a step share a stored answer, so nothing
  // written in one box can appear in, or overwrite, another. Same order the
  // carry-forward sources use, so a saved answer still reads back where it was written.
  const tryPrompts = rawTry
    .map((prompt, index) => ({ prompt, index, fieldKey: `try-${index}` }))
    .filter((item) => notAnOption(item.prompt) && promptForRoute(lesson, item.prompt, route));
  const reflectPrompts = rawReflect
    .map((prompt, index) => ({ prompt, index: rawTry.length + index, fieldKey: `reflect-${index}` }))
    .filter((item) => notAnOption(item.prompt) && promptForRoute(lesson, item.prompt, route));
  // O.1 ends with a single "Let me in" tap instead of a box or a skip link.
  const letMeIn = lesson.code === LET_ME_IN_CODE;
  const routes = letMeIn ? [] : participationRoutesFor(lesson);
  const guidance = routeGuidanceFor(route);
  const hasRoutes = routes.length > 0;
  const oneLine = guidance ? guidance.field === "line" : false;

  // Optional tap-to-answer pieces for this step, set in src/lib/interactions.js.
  const interactions = interactionsFor(lesson.code);
  const hasPlanner = interactions.some((item) => item.type === "tryPlanner");
  const hasCheckIn = interactions.some((item) => item.type === "tryCheckIn");
  const renderInteraction = (item) => {
    if (item.type === "tryPlanner") return <TryPlanner key="tryPlanner" lesson={lesson} />;
    if (item.type === "tryCheckIn") return <TryCheckIn key="tryCheckIn" lesson={lesson} planCode={item.planCode} />;
    if (item.type === "noticeFlow") return <NoticeFlow key="noticeFlow" lesson={lesson} route={route} />;
    return null;
  };

  const detailRef = useRef(null);
  // Bumped when a carried-over answer is copied in, so the boxes below re-read it.
  const [bridgeRev, setBridgeRev] = useState(0);

  // A lesson drawn by its own interactive piece keeps the shared header, feedback and
  // step navigation, and skips the generic sections built from the Lesson record.
  const owner = lessonOwner(lesson.code);
  const OwnedLesson = owner ? OWNED_LESSONS[owner.type] : null;
  if (OwnedLesson) {
    const ownedOrder = Number(lesson.module_order);
    const ownedLast = !next || nextIsModule;
    return (
      <article className="space-y-6">
        <LessonShortcutNav lesson={lesson} stepCount={stepCount} workbookLink={workbookLink} prev={prev} next={next} />
        <StepHeader
          moduleTitle={moduleTitle}
          stepNumber={stepNumber}
          stepCount={stepCount}
          title={lesson.title}
          duration={lesson.duration_min}
          purpose={lesson.purpose}
          status={status}
        />
        <AdaptiveLesson key={lesson.code} lesson={lesson} />
        <OwnedLesson lesson={lesson} readings={readings} />
        {ownedOrder === 1 && ownedLast ? (
          <div className="space-y-1">
            <Link
              to={`/tribe-threads?lesson=${encodeURIComponent(lesson.code)}#lesson-thread`}
              className="inline-block text-[15px] font-medium text-accent-ink underline underline-offset-2"
            >
              Explore the related Tribe Thread (optional)
            </Link>
            <p className="text-[14px] text-muted-faint">
              Tribe replies are shared with other participants. Your journal stays private unless you choose to share.
            </p>
          </div>
        ) : null}
        {!isGettingStartedLesson(lesson) && <LessonDiscoveryGuide lesson={lesson} />}
        <FeedbackForm moduleOrder={lesson.module_order} lessonCode={lesson.code} />
        <StepNav
          prev={prev}
          next={next}
          nextIsModule={nextIsModule}
          workbookLink={lesson.code === "M5-L3" ? `${workbookLink}#continue` : workbookLink}
          backLabel={backLabel}
          forward={forward}
          endNote={endNote}
          nameNext
          journalHref={journalStepHref(lesson.code)}
          backEqual={lesson.code === "M5-L3"}
        />
      </article>
    );
  }

  // Reflection or reading questions do not implicitly require a decision.
  // Preserve explicit next-decision steps and deliberately configured decision choices.
  const asksForDecision =
    !DECISION_HELD_UNTIL_CLOSE.has(lesson.code) &&
    lesson.has_decision !== false &&
    (decisionStep || (lesson.decision_options || []).length > 0 ||
      (lesson.type !== "reading" && (rawTry.length > 0 || rawReflect.length > 0)));

  const promptField = (prompt, index, key) =>
    lesson.code === AGREEMENT_CODE && index === AGREEMENT_WHY ? (
      <LearningAgreement key={key} lessonTitle={lesson.title} />
    ) : lesson.code === AGREEMENT_CODE && (index === AGREEMENT_APPROACH || index === AGREEMENT_NOTE) ? null
    : lesson.code === JOIN_CHOICE_CODE && index === JOIN_CHOICE_INDEX ? (
      <JoinChoicePicker key={key} lessonCode={lesson.code} lessonTitle={lesson.title} index={index} label={prompt} />
    ) : (
    <PromptField
      key={`${key}-${bridgeRev}`}
      lessonCode={lesson.code}
      lessonTitle={lesson.title}
      index={index}
      label={prompt}
      route={route}
      variant="inline"
      compact={oneLine}
    />
  );

  const substantiveRoutes = routes.filter((option) => !/^pass$/i.test(option));
  const watching = /^watch$/i.test(String(route || "").trim());
  const answerChoices = hasRoutes ? (
    <div className="space-y-3">
      {substantiveRoutes.length ? <>
        <p id={`answer-route-${lesson.code}`} className="text-[15px] font-medium text-foreground">
          {routeChangesQuestions(lesson.code) ? "Where would you like to start?" : "How are you taking this step?"}
        </p>
        <RouteChips routes={substantiveRoutes} value={route} onChange={(next) => onRouteChange(next)} labelledBy={`answer-route-${lesson.code}`} />
      </> : null}
      {routes.some((option) => /^pass$/i.test(option)) ? (
        <button type="button" className="text-[14px] text-muted-foreground underline underline-offset-2"
          onClick={() => onRouteChange(/^pass$/i.test(String(route || "")) ? "" : "Pass")}>
          {/^pass$/i.test(String(route || "")) ? "Step skipped · Undo" : "Skip this step"}
        </button>
      ) : null}
    </div>
  ) : null;

  const beats = [];

  // First step of a module: pick up where the last module left off.
  const incoming = stepNumber === 1 ? bridgeIn(lesson.module_order) : null;
  if (incoming) {
    beats.push({
      key: "bridge-in",
      label: `Picking up from Module ${incoming.from}`,
      content: <BridgeIn bridge={incoming} lesson={lesson} onUsed={() => setBridgeRev((value) => value + 1)} />,
    });
  }

  if (lesson.readings_note) {
    beats.push({
      key: "reference",
      label: "Look at this",
      tone: "out",
      content: <Prose text={lesson.readings_note} />,
    });
  }

  if (lesson.teach) {
    beats.push({
      key: "teach",
      label: "What to know",
      content: <Prose text={teachTextFor(lesson)} />,
    });
  }

  if (readings.length) {
    beats.push({
      key: "reading",
      label: readings.length > 1 ? "Readings" : "Reading",
      content: (
        <div className="divide-y divide-border">
          {readings.map((reading) => (
            <div key={reading.id} className="py-5 first:pt-0 last:pb-0">
              <StepReading title={reading.title} body={reading.body} startOpen={lesson.type === "reading"} />
            </div>
          ))}
        </div>
      ),
    });
  }

  if (lesson.code === "M3-L3") {
    beats.push({ key: "module-3-review", label: "Review what actually happened", content: <Module3ReviewBridge /> });
  }

  if (lesson.code === "M4-L1") {
    beats.push({
      key: "self-sketch",
      label: "Another way to begin (optional)",
      hasInput: true,
      content: <SelfSketch lesson={lesson} route={route} />,
    });
  }

  if (lesson.code === "M3-L1" || lesson.code === "M3-L2") {
    beats.push({
      key: "module-3-experience",
      label: "Work with a real observation or a provided task",
      content: <Module3ExperienceBridge lessonCode={lesson.code} />,
    });
  }

  if (lesson.code === "M2-L3") {
    beats.push({
      key: "review-discovery",
      label: "Review what you explored",
      content: <DiscoveryReviewNotes />,
    });
  }

  if (lesson.code === "M2-L2") {
    beats.push({ key: "guided-follow-through", label: "Explore what you encountered", content: <DiscoveryFollowThrough lesson={lesson} route={route} /> });
  }

  if (lesson.code === "M2-L1") {
    beats.push({
      key: "discovery-sampler",
      label: "Explore real possibilities",
      content: <DiscoverySampler route={route} />,
    });
  }

  if (lesson.show) {
    beats.push({
      key: "show",
      label: "See the example",
      tone: "show",
      content: <WorkedExample text={lesson.show} />,
    });
  }

  if (lesson.type === "tool") {
    beats.push({
      key: "tool",
      label: "Work in the tool",
      content: (
        <Link
          to="/map"
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-[15px] font-medium text-primary-foreground transition hover:bg-primary/90"
        >
          Open the Life Map
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      ),
    });
  }

  if (letMeIn) {
    beats.push({
      key: "let-me-in",
      label: "Ready?",
      content: (
        <LetMeIn
          ready={/^ready$/i.test(String(route || "").trim())}
          onChange={(on) => {
            onRouteChange(on ? "Ready" : "");
            // Only a fresh tap moves on. The saved acknowledgement is the same one the gate reads.
            if (on) navigate(takeWelcomeDestination());
          }}
        />
      ),
    });
  }

  if (tryPrompts.length) {
    beats.push({
      key: "try",
      label: "Try",
      hasInput: true,
      content: (
        <div className="space-y-6">
          {answerChoices}
          <PrivacyNote />
          {carrySources && carrySources.length ? (
            <CarryForward sources={carrySources} selected={carried} onChange={onCarriedChange} />
          ) : null}
          {interactions.map(renderInteraction)}
          {watching ? (
            <p className="text-[15px] leading-relaxed text-muted-foreground">Watching counts. You can move on without writing.</p>
          ) : hasPlanner || hasCheckIn ? (
            <details ref={detailRef} className="rounded-xl border border-border bg-card p-4 sm:p-5">
              <summary className="cursor-pointer text-[16px] font-medium text-foreground">
                Add more detail (optional) · {tryPrompts.length} questions
              </summary>
              <div className="mt-4 space-y-6">
                {tryPrompts.map((item) => promptField(item.prompt, item.index, item.fieldKey))}
              </div>
            </details>
          ) : (
            <div className="space-y-6">
              {tryPrompts.map((item) => promptField(item.prompt, item.index, item.fieldKey))}
            </div>
          )}
        </div>
      ),
    });
  } else if (hasRoutes && !reflectPrompts.length) {
    beats.push({
      key: "try",
      label: "Try",
      content: (
        <div className="space-y-6">
          {answerChoices}
          {interactions.length ? <PrivacyNote /> : null}
          {interactions.map(renderInteraction)}
        </div>
      ),
    });
  }

  if (reflectPrompts.length) {
    beats.push({
      key: "reflect",
      label: "Reflect",
      hasInput: true,
      content: (
        <div className="space-y-6">
          {tryPrompts.length ? null : answerChoices}
          {tryPrompts.length ? null : <PrivacyNote />}
          {watching ? (
            tryPrompts.length ? null : (
              <p className="text-[15px] leading-relaxed text-muted-foreground">Watching counts. You can move on without writing.</p>
            )
          ) : (
            reflectPrompts.map((item) => promptField(item.prompt, item.index, item.fieldKey))
          )}
        </div>
      ),
    });
  }

  // Conversation Journal: Go Deeper, after the lesson's own questions and before the Next Decision.
  // Interactive lessons draw it on their last part instead (see moduleOne/parts.jsx).
  if (hasGoDeeper(lesson.code)) {
    beats.push({ key: "go-deeper", label: "Conversation Journal — Go Deeper", bare: true, content: <GoDeeperJournal lessonCode={lesson.code} lessonTitle={lesson.title} /> });
  }

  if (asksForDecision) {
    beats.push({
      key: "decision",
      label: "Next decision",
      content: (
        <div>
          <DecisionPicker
            value={decisions[lesson.code] || ""}
            onChange={onDecisionChange}
            options={decisionOptions}
          />
          {decisions[lesson.code] ? (
            <DecisionFollowUp
              key={decisions[lesson.code]}
              lessonCode={lesson.code}
              lessonTitle={lesson.title}
              decision={decisions[lesson.code]}
            />
          ) : null}
        </div>
      ),
    });
  }

  const journalHref = journalStepHref(lesson.code);
  const savesToJournal =
    tryPrompts.length > 0 || reflectPrompts.length > 0 || asksForDecision || interactions.length > 0;
  const moduleOrder = Number(lesson.module_order);
  const focusModule = moduleOrder === 1 || moduleOrder === 3 || moduleOrder === 5;
  const lastOfModule = !next || nextIsModule;
  const showTribe = moduleOrder === 1 && lastOfModule;
  // Journal sits beside Next for these modules, so the footer link stays off.
  // Getting Started never points to the journal: it isn't part of the workbook yet.
  const closingJournalHref =
    isGettingStartedLesson(lesson) || focusModule || lesson.what_comes_out || !savesToJournal ? "" : journalHref;
  const returnLink = lesson.code === "M5-L3" ? `${workbookLink}#continue` : workbookLink;

  // Last step of a module: a short bridge built from the participant's own earlier answers.
  const outgoing = lastOfModule && stepNumber > 0 ? bridgeOut(moduleOrder) : null;
  if (outgoing) {
    beats.push({
      key: "bridge-out",
      label: `Bridge to Module ${outgoing.to}`,
      hasInput: true,
      content: <BridgeOut bridge={outgoing} lesson={lesson} />,
    });
  }

  if (lesson.what_comes_out) {
    beats.push({
      key: "ending",
      label: "Wrapping up",
      tone: "out",
      content: (
        <div className="space-y-3">
          <p className="max-w-[68ch] text-[17px] leading-relaxed text-foreground">{lesson.what_comes_out}</p>
          {showTribe ? (
            <div className="space-y-2">
              <Link
                to={`/tribe-threads?lesson=${encodeURIComponent(lesson.code)}#lesson-thread`}
                className="inline-block text-[15px] font-medium text-accent-ink underline underline-offset-2"
              >
                Explore the related Tribe Thread (optional)
              </Link>
              <p className="text-[14px] text-muted-faint">
                Tribe replies are shared with other participants. Your journal stays private unless you choose to share.
              </p>
            </div>
          ) : null}
          {focusModule ? null : (
            <Link to={journalHref} className="inline-block text-[15px] font-medium text-accent-ink underline underline-offset-2">
              See it in your journal
            </Link>
          )}
        </div>
      ),
    });
  }

  return (
    <article className="space-y-6">
      <StepHeader
        moduleTitle={moduleTitle}
        stepNumber={stepNumber}
        stepCount={stepCount}
        title={lesson.title}
        duration={lesson.duration_min}
        purpose={lesson.purpose}
        status={status}
      />

      <AdaptiveLesson key={lesson.code} lesson={lesson} />
      {beats.length ? (
        <LessonBeats key={lesson.code} beats={beats} journalHref={closingJournalHref} />
      ) : null}

      {!isGettingStartedLesson(lesson) && <LessonDiscoveryGuide lesson={lesson} />}

      <FeedbackForm moduleOrder={lesson.module_order} lessonCode={lesson.code} />

      {next && isAfterTryStep(lesson.code) ? (
        <ComeBackAfterTry
          lesson={lesson}
          next={next}
          workbookLink={workbookLink}
          backLabel={backLabel}
          journalHref={focusModule ? journalHref : ""}
        />
      ) : (
        <StepNav
          prev={prev}
          next={next}
          nextIsModule={nextIsModule}
          workbookLink={returnLink}
          backLabel={backLabel}
          forward={forward}
          endNote={endNote}
          nextLabel={focusModule ? "" : "Next"}
          nameNext={focusModule}
          journalHref={focusModule ? journalHref : ""}
          backEqual={lesson.code === "M5-L3"}
        />
      )}
    </article>
  );
}
