import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { USE_SUPABASE } from "@/api/supabaseCompat";
import { ArrowRight, ChevronDown, Info } from "lucide-react";
import {
  OWN_EXPERIMENT,
  OWN_FOLLOW_UP,
  QUESTIONS,
  STARTING_POINTS,
  anotherQuestionFor,
  firstQuestionFor,
  framingFor,
  groupQuestionsForPath,
  thoughtFor,
} from "@/lib/dashboardDiscovery";
import { TITLE_MAX, threadFromDiscovery } from "@/lib/discoveryThreadData";
import { createDiscoveryConfirmed, updateDiscoveryConfirmed } from "@/lib/discoveries";
import { recordFieldsFromDiscovery } from "@/lib/discoveryMigration";

/**
 * Discovery on the dashboard: Notice -> Explore -> Choose.
 * Everything is component state until the participant presses Save on the Choose step. Save is the only
 * thing that writes: it creates one DiscoveryThread row on their account (see src/lib/discoveryThreads.js),
 * and Save again updates that same row. Nothing is copied into the Journal, the Life Map, My Records or the workbook.
 * Start over, Explore something else and Skip write nothing.
 * One invitation shows at a time, and the way to the workbook is on screen at every step.
 */

const primaryButton =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-primary-soft px-5 py-3 text-[15px] font-semibold text-[hsl(277_34%_16%)] transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground";
const quietButton =
  "inline-flex min-h-[44px] items-center justify-center rounded-lg border border-border bg-primary-foreground/10 px-5 py-3 text-[15px] font-medium text-primary-foreground transition hover:bg-primary-foreground/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground";
const textButton =
  "inline-flex min-h-[44px] items-center rounded-md px-1 text-[15px] font-medium text-primary-foreground underline underline-offset-2 transition hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground";
const choiceButton =
  "flex min-h-[52px] w-full items-center rounded-xl border border-border bg-primary-foreground/10 px-4 py-3 text-left text-[16px] leading-snug text-primary-foreground transition hover:bg-primary-foreground/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground";

const pickButton =
  "flex min-h-[44px] w-full items-center rounded-lg border border-border bg-primary-foreground/5 px-4 py-2.5 text-left text-[15px] leading-snug text-primary-foreground transition hover:bg-primary-foreground/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground";

/**
 * All six questions, grouped by the path the participant started on, behind a collapsed control.
 * Nothing is listed until the participant opens it. Picking a question opens that one and closes the list;
 * it doesn't change the starting path.
 */
function BrowseQuestions({ pointId, currentId, onPick }) {
  const [open, setOpen] = useState(false);
  const { closest, rest } = groupQuestionsForPath(pointId);
  const panelId = "discovery-all-questions";
  const item = (q) => {
    const current = q.id === currentId;
    return (
      <li key={q.id}>
        <button
          type="button"
          aria-current={current ? "true" : undefined}
          onClick={() => onPick(q)}
          className={`${pickButton} ${current ? "border-primary-foreground bg-primary-foreground/15 font-semibold" : ""}`}
        >
          {q.text}
        </button>
      </li>
    );
  };
  return (
    <div className="mt-5">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((value) => !value)}
        className={textButton}
      >
        Browse all questions
        <ChevronDown className={`ml-1.5 h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open ? (
        <div id={panelId} className="mt-3 space-y-4">
          <div>
            <p className="text-[13px] font-semibold text-primary-foreground/85">Closest to where you started</p>
            <ul className="mt-2 grid gap-2">{closest.map(item)}</ul>
          </div>
          <div>
            <p className="text-[13px] font-semibold text-primary-foreground/85">Other questions</p>
            <ul className="mt-2 grid gap-2">{rest.map(item)}</ul>
          </div>
        </div>
      ) : null}
    </div>
  );
}

const INITIAL = {
  stage: "welcome",
  pointId: null,
  questionId: null,
  seen: [],
  own: false,
  text: "",
  optionId: null,
  notes: "",
  related: false,
  saveOpen: false,
  title: "",
  savedId: null,
};

const textareaClass = "mt-2 w-full rounded-xl border border-border bg-card px-3 py-2 text-[16px] leading-relaxed text-foreground";


const DISCOVERY_EXPERIENCES = [
  {
    id: "make", title: "Make something work better", description: "A small challenge in spotting and improving a problem.",
    task: "Choose a drawer, a digital folder, a small routine, or a cluttered surface. Spend a few minutes making one part easier to use. If you cannot do that now, sketch a better arrangement on paper.",
    choices: ["I wanted to figure out why it wasn't working", "I liked putting things in order", "I enjoyed seeing a visible improvement", "I wanted to make it easier for someone else", "It wasn't particularly interesting to me"],
    next: "Try a different small problem and compare which part draws your attention."
  },
  {
    id: "learn", title: "Follow a question", description: "Explore something you don't already know.",
    task: "Pick an ordinary object, a surprising idea, or a question that catches your eye. Spend a few minutes looking for an explanation from a source you can access. Then explain one thing you learned in your own words.",
    choices: ["I liked finding out how something works", "I wanted to compare explanations", "I enjoyed making the idea understandable", "I wanted to keep following related questions", "It wasn't particularly interesting to me"],
    next: "Follow a second question and see whether the same part of the process is appealing."
  },
  {
    id: "connect", title: "Find someone who shares a curiosity", description: "Practice finding a meaningful connection, even if you don't contact anyone.",
    task: "Choose a subject you have wondered about. Look for one person, group, article, or project exploring that subject. Read a little of their work. Draft one question you would genuinely want to ask. You don't need to send it.",
    choices: ["I enjoyed finding people interested in the same thing", "I wanted to understand their ideas", "I saw an opportunity to share or collaborate", "I liked finding a question worth asking", "It wasn't particularly interesting to me"],
    next: "Find another perspective on that subject, or keep your question for a future conversation."
  },
];

function DiscoveryExperience({ canUseCompanion }) {
  const [chosen, setChosen] = useState(null);
  const [stage, setStage] = useState("pick");
  const [did, setDid] = useState("");
  const [observations, setObservations] = useState([]);
  const [note, setNote] = useState("");
  const [insight, setInsight] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(null);
  const [error, setError] = useState("");
  const section = useRef(null);
  const focus = () => requestAnimationFrame(() => section.current?.focus());
  const start = experience => {
    setChosen(experience); setStage("try"); setDid(""); setObservations([]); setNote("");
    setInsight(""); setSaved(null); setError(""); focus();
  };
  const reset = () => { setChosen(null); setStage("pick"); setDid(""); setObservations([]); setNote(""); setInsight(""); setSaved(null); setError(""); focus(); };
  const toggle = observation => { const notInterested = chosen.choices[chosen.choices.length - 1]; setObservations(current => current.includes(observation) ? current.filter(v => v !== observation) : observation === notInterested ? [observation] : [...current.filter(v => v !== notInterested), observation]); };
  const reflect = () => {
    setInsight([note.trim(), ...observations].filter(Boolean).join("\n"));
    setStage("keep"); focus();
  };
  const save = async () => {
    if (!insight.trim() || saving || saved) return;
    setSaving(true); setError("");
    try {
      const entry = await createDiscoveryConfirmed({
        title: chosen.title,
        body: insight.trim(),
        context: { happened: did.trim(), meaning: "", reconsider: chosen.next },
        source: { kind: "discovery_experience", label: chosen.title, experience_id: chosen.id },
      });
      if (!entry?.id) throw new Error("No record returned");
      setSaved(entry.id); setStage("saved"); focus();
    } catch (e) {
      setError("This hasn't saved to your account. Your insight is still here. Try again.");
    } finally { setSaving(false); }
  };
  const guide = () => {
    const draft = "Help me reflect on the Discovery exercise called " + chosen.title + ". The activity is: " + chosen.task + " Help me distinguish observations from conclusions and suggest one small next experience. Ask me to describe what I actually tried; don't assign me a personality type.";
    window.dispatchEvent(new CustomEvent("entrepalooza:companion", { detail: { intent: "reflect", draft } }));
  };
  return (
    <div ref={section} tabIndex={-1} className="mt-6 rounded-2xl border border-primary-foreground/25 bg-primary-foreground/10 p-4 outline-none sm:p-6" aria-label="Discovery experiences">
      <p className="text-xs font-semibold uppercase tracking-wider text-primary-foreground/85">Discovery · {stage === "pick" ? "Begin" : stage === "try" ? "1 of 3 · Try" : stage === "reflect" ? "2 of 3 · Notice" : stage === "keep" ? "3 of 3 · Keep" : "Complete"}</p>
      {stage === "pick" && <>
        <h3 className="mt-2 text-xl font-semibold">Find out by doing</h3>
        <p className="mt-2 text-[15px] leading-relaxed">Pick an experience. Give yourself a few minutes to try it, then look at what actually drew you in. You do not need to know your passion or have a business idea.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {DISCOVERY_EXPERIENCES.map(experience => <button key={experience.id} type="button" className={choiceButton + " flex-col items-start gap-1"} onClick={() => start(experience)}><span className="font-semibold">{experience.title}</span><span className="text-sm text-primary-foreground/85">{experience.description}</span></button>)}
        </div>
      </>}
      {stage === "try" && <>
        <h3 className="mt-2 text-xl font-semibold">{chosen.title}</h3>
        <p className="mt-3 text-[16px] leading-relaxed">{chosen.task}</p>
        <p className="mt-3 text-sm text-primary-foreground/85">Take as much or as little time as you want. A small attempt is enough. You can pick another activity at any time.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className={primaryButton} onClick={() => { setStage("reflect"); focus(); }}>I've tried it <ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
          <button type="button" className={quietButton} onClick={reset}>Pick another experience</button>
        </div>
      </>}
      {stage === "reflect" && <>
        <h3 className="mt-2 text-xl font-semibold">What actually happened?</h3>
        <label className="mt-4 block text-sm" htmlFor="experience-did">What did you try? (optional)</label>
        <textarea id="experience-did" className={textareaClass} rows={2} value={did} maxLength={600} onChange={e => setDid(e.target.value)} placeholder="A few words about what you did" />
        <fieldset className="mt-4">
          <legend className="text-[16px] font-semibold">Which parts, if any, drew your attention?</legend>
          <div className="mt-2 grid gap-2">{chosen.choices.map(choice => <label key={choice} className="flex cursor-pointer items-center gap-3 rounded-lg border border-primary-foreground/25 p-3 text-[15px]"><input type="checkbox" checked={observations.includes(choice)} onChange={() => toggle(choice)} className="h-5 w-5 shrink-0 accent-primary-soft" />{choice}</label>)}</div>
        </fieldset>
        <label className="mt-4 block text-sm" htmlFor="experience-note">Anything else you noticed? (optional)</label>
        <textarea id="experience-note" className={textareaClass} rows={2} value={note} maxLength={600} onChange={e => setNote(e.target.value)} placeholder="What surprised you? What would you change to make this fit your life?" />
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className={primaryButton} onClick={reflect}>See what I discovered <ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
          <button type="button" className={quietButton} onClick={() => {setStage("try"); focus();}}>Back</button>
        </div>
      </>}
      {stage === "keep" && <>
        <h3 className="mt-2 text-xl font-semibold">Make sense of what you noticed</h3>
        <p className="mt-2 text-[15px] leading-relaxed">{observations.length || note.trim() ? "These are your observations from one experience. They can help you decide what to explore next. Read them and change anything that doesn't feel accurate." : "Nothing clear yet is useful information. You can leave this empty and try another experience."}</p>
        <label className="mt-4 block text-sm font-semibold" htmlFor="experience-insight">An insight I want to keep</label>
        <textarea id="experience-insight" className={textareaClass} rows={4} value={insight} maxLength={2000} onChange={e => setInsight(e.target.value)} placeholder="For example: I enjoyed explaining what I learned." />
        <div className="mt-4 rounded-xl border border-primary-foreground/25 p-3 text-sm"><strong>A possible next experiment</strong><p className="mt-1">{chosen.next}</p></div>
        {canUseCompanion && <button type="button" className={textButton + " mt-2"} onClick={guide}>Talk it through with the Companion</button>}
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className={primaryButton + " disabled:opacity-50"} disabled={!insight.trim() || saving} onClick={save}>{saving ? "Saving…" : "Keep in Discovery Record"}</button>
          <button type="button" className={quietButton} disabled={saving} onClick={() => {setStage("reflect"); focus();}}>Back</button>
          <button type="button" className={quietButton} disabled={saving} onClick={reset}>Explore something else</button>
        </div>
        <p className="mt-2 text-sm text-primary-foreground/85">Your insight and what you tried are saved only when you choose to keep them. Opening the Companion does not send your personal notes.</p>
        {error && <p role="alert" className="mt-3">{error}</p>}
      </>}
      {stage === "saved" && <>
        <h3 className="mt-2 text-xl font-semibold">You have something to build on</h3>
        <p className="mt-2 text-[15px] leading-relaxed" role="status">Your insight is saved in your Discovery Record. You can revisit it or add it to your Life Map.</p>
        <p className="mt-3 whitespace-pre-wrap break-words rounded-lg bg-primary-foreground/10 p-3">{insight}</p>
        <div className="mt-4 flex flex-wrap gap-2"><Link to="/map" className={primaryButton}>Add it to my Life Map <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link><Link to="/record" className={quietButton}>Open Discovery Record</Link><button type="button" className={quietButton} onClick={reset}>Try another experience</button></div>
      </>}
    </div>
  );
}

export default function DiscoveryStart({ onSkip, headingLevel = "h2" }) {
  const [state, setState] = useState(INITIAL);
  const { isAuthenticated, user } = useAuth();
  const canUseCompanion = USE_SUPABASE && isAuthenticated && user?.role === "admin";
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const headingRef = useRef(null);
  const firstRender = useRef(true);
  const Heading = headingLevel;

  // Move focus to the new heading when the step changes, so a keyboard or screen-reader user lands on it.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (headingRef.current) headingRef.current.focus();
  }, [state.stage, state.questionId, state.own]);

  const question = state.questionId && !state.own ? QUESTIONS[state.questionId] : null;
  const written = state.text.trim();
  const followUp = question ? framingFor(state.pointId, question.id).followUp : OWN_FOLLOW_UP;
  const experiment = question ? framingFor(state.pointId, question.id).experiment : OWN_EXPERIMENT;

  const showQuestion = (next, extra = {}) =>
    setState((current) => ({
      ...current,
      ...extra,
      stage: "question",
      questionId: next.id,
      seen: current.seen.includes(next.id) ? current.seen : [...current.seen, next.id],
      own: false,
      text: "",
      optionId: null,
      notes: "",
      related: false,
      saveOpen: false,
      title: "",
      savedId: null,
    }));

  const choosePoint = (pointId) => showQuestion(firstQuestionFor(pointId), { pointId, seen: [] });
  const another = () => {
    const next = anotherQuestionFor(state.pointId, state.questionId, state.seen);
    if (next) showQuestion(next);
  };
  const setOwn = (own) =>
    setState((c) => ({ ...c, own, text: "", optionId: null, notes: "", related: false, saveOpen: false, title: "", savedId: null }));

  // The only function in this file that writes anything. It runs from the Save form's submit and nowhere else.
  // Success is shown only after the account confirms the write. On failure the entered words stay on screen.
  const saveDiscovery = async () => {
    setSaving(true);
    setSaveMessage("");
    try {
      const data = threadFromDiscovery({ title: state.title, state });
      const entry = state.savedId
        ? await updateDiscoveryConfirmed(state.savedId, recordFieldsFromDiscovery(data))
        : await createDiscoveryConfirmed(recordFieldsFromDiscovery(data));
      const savedId = entry?.id || state.savedId;
      setState((c) => ({ ...c, savedId, saveOpen: false }));
      setSaveMessage(state.savedId ? "Your Discovery Record entry was updated." : "Saved to Discovery Record.");
    } catch (error) {
      console.error("Discovery save failed", error);
      setSaveMessage("That didn’t save to your account. Your words are still here. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const OriginalResponse = ({ label }) =>
    written ? (
      <p className="max-w-[62ch] rounded-xl bg-primary-foreground/10 px-4 py-3 text-[15px] leading-relaxed text-primary-foreground/90">
        <span className="block text-[13px] font-semibold">{label}</span>
        <span className="mt-1 block whitespace-pre-wrap break-words">{written}</span>
      </p>
    ) : null;

  const actionButton = `${quietButton} w-full justify-start text-left`;

  return (
    <section
      aria-labelledby="discovery-heading"
      className="discovery-surface relative overflow-hidden rounded-2xl border border-border bg-primary px-5 py-7 text-primary-foreground sm:px-8 sm:py-9"
    >
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-primary-soft" />
      {state.stage === "welcome" ? (
        <>
          <Heading
            id="discovery-heading"
            ref={headingRef}
            tabIndex={-1}
            className="max-w-[22ch] text-[clamp(1.7rem,1.2rem+2vw,2.4rem)] leading-[1.1] text-primary-foreground outline-none"
          >
            What might be waiting to be discovered?
          </Heading>
          <p className="mt-3 max-w-[60ch] text-[17px] leading-relaxed text-primary-foreground/90">
            Explore what genuinely draws you in, challenge the assumptions you’ve inherited, and give an idea a chance to become something real. You don’t have to know your direction before you begin.
          </p>
          <DiscoveryExperience canUseCompanion={canUseCompanion} />
          <details className="mt-5 rounded-xl border border-primary-foreground/25 p-4">
            <summary className="cursor-pointer text-[15px] font-semibold">Already have something in mind? Explore a question instead</summary>
            <ul className="mt-3 grid gap-3">
              {STARTING_POINTS.map((point) => (
                <li key={point.id}>
                  <button type="button" className={choiceButton} onClick={() => choosePoint(point.id)}>
                    {point.label}
                  </button>
                </li>
              ))}
            </ul>
          </details>
        </>
      ) : null}

      {state.stage === "question" && (question || state.own) ? (
        <>
          <p className="text-[13px] font-semibold text-accent-ink">Notice</p>
          <Heading
            id="discovery-heading"
            ref={headingRef}
            tabIndex={-1}
            className="mt-2 max-w-[34ch] text-[clamp(1.4rem,1.1rem+1.4vw,1.9rem)] leading-snug text-primary-foreground outline-none"
          >
            {state.own ? "Write your own question, or something you’ve noticed." : question.text}
          </Heading>
          <div className="mt-4">
            <label htmlFor="discovery-own-words" className="block text-[15px] text-primary-foreground/90">
              {state.own ? "Your question or observation" : "Your response, if you want to write one. Optional."}
            </label>
            <textarea
              id="discovery-own-words"
              rows={3}
              maxLength={600}
              value={state.text}
              onChange={(event) => setState((c) => ({ ...c, text: event.target.value }))}
              className={textareaClass}
            />
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              className={`${primaryButton} disabled:cursor-not-allowed disabled:opacity-60`}
              disabled={state.own && !written}
              onClick={() => setState((c) => ({ ...c, stage: "explore" }))}
            >
              {state.own ? "Explore this" : "Explore this one"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            {state.own ? (
              <button type="button" className={quietButton} onClick={() => setOwn(false)}>
                Use one of the questions instead
              </button>
            ) : (
              <>
                <button type="button" className={quietButton} onClick={another}>
                  Show me another question
                </button>
                <button type="button" className={quietButton} onClick={() => setOwn(true)}>
                  Write my own instead
                </button>
              </>
            )}
          </div>
          {state.own ? null : <BrowseQuestions key={question.id} pointId={state.pointId} currentId={question.id} onPick={showQuestion} />}
        </>
      ) : null}

      {state.stage === "explore" && (question || state.own) ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setState((c) => ({ ...c, stage: "choose" }));
          }}
        >
          <p className="text-[13px] font-semibold text-accent-ink">Explore</p>
          <p className="mt-2 text-[15px] font-semibold text-primary-foreground/90">{question ? question.text : "Your own question or observation"}</p>
          <div className="mt-3">
            <OriginalResponse label={question ? "What you wrote" : "Your question or observation"} />
          </div>
          <Heading
            id="discovery-heading"
            ref={headingRef}
            tabIndex={-1}
            className="mt-4 text-[clamp(1.4rem,1.1rem+1.4vw,1.9rem)] leading-snug text-primary-foreground outline-none"
          >
            {followUp}
          </Heading>
          {question ? (
            <fieldset className="mt-4">
              <legend className="sr-only">{followUp} Choose one, or skip.</legend>
              <div className="grid gap-3">
                {question.options.map((option) => (
                  <label key={option.id} className="block cursor-pointer">
                    <input
                      type="radio"
                      name={`follow-${question.id}`}
                      value={option.id}
                      checked={state.optionId === option.id}
                      onChange={() => setState((c) => ({ ...c, optionId: option.id }))}
                      className="peer sr-only"
                    />
                    <span className="flex min-h-[52px] items-center gap-3 rounded-xl border border-border bg-primary-foreground/10 px-4 py-3 text-[16px] leading-snug text-primary-foreground transition hover:bg-primary-foreground/20 peer-checked:border-primary-foreground peer-checked:bg-primary-foreground/25 peer-checked:font-semibold peer-checked:shadow-[inset_0_0_0_1px_hsl(var(--primary-foreground))] peer-checked:[&_.dot_span]:opacity-100 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary-foreground">
                      <span aria-hidden="true" className="dot grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 border-primary-foreground/70">
                        <span className="h-2.5 w-2.5 rounded-full bg-primary-foreground opacity-0 transition-opacity" />
                      </span>
                      {option.label}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}
          <div className="mt-4">
            <label htmlFor="discovery-notes" className="block text-[15px] text-primary-foreground/90">
              Anything you notice, about the subject or about yourself. Optional.
            </label>
            <textarea
              id="discovery-notes"
              rows={3}
              maxLength={600}
              value={state.notes}
              onChange={(event) => setState((c) => ({ ...c, notes: event.target.value }))}
              className={textareaClass}
            />
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button type="submit" className={primaryButton}>
              Continue
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" className={quietButton} onClick={() => setState((c) => ({ ...c, stage: "question" }))}>
              Back
            </button>
          </div>
        </form>
      ) : null}

      {state.stage === "choose" && (question || state.own) ? (
        <div className="space-y-5">
          <p className="text-[13px] font-semibold text-accent-ink">Choose</p>
          <Heading
            id="discovery-heading"
            ref={headingRef}
            tabIndex={-1}
            className="text-[clamp(1.3rem,1.05rem+1.2vw,1.7rem)] leading-snug text-primary-foreground outline-none"
          >
            What would you like to do next?
          </Heading>
          <OriginalResponse label={question ? "What you wrote" : "Your question or observation"} />
          {state.notes.trim() ? (
            <p className="max-w-[62ch] rounded-xl bg-primary-foreground/10 px-4 py-3 text-[15px] leading-relaxed text-primary-foreground/90">
              <span className="block text-[13px] font-semibold">Your notes</span>
              <span className="mt-1 block whitespace-pre-wrap break-words">{state.notes.trim()}</span>
            </p>
          ) : null}
          {question && state.optionId ? (
            <p className="max-w-[62ch] text-[16px] leading-relaxed text-primary-foreground/95">{thoughtFor(question.id, state.optionId)}</p>
          ) : null}

          <ul className="grid gap-3 sm:grid-cols-2">
            <li>
              <button type="button" className={actionButton} onClick={() => setState((c) => ({ ...c, stage: "explore" }))}>
                Keep exploring
              </button>
            </li>
            <li>
              <button
                type="button"
                aria-expanded={state.saveOpen}
                aria-controls={state.saveOpen ? "discovery-save-form" : undefined}
                className={actionButton}
                onClick={() => {
                  setSaveMessage("");
                  setState((c) => ({ ...c, saveOpen: !c.saveOpen }));
                }}
              >
                {state.savedId ? "Update Discovery Record" : "Save to Discovery Record"}
              </button>
            </li>
            <li>
              <button
                type="button"
                aria-expanded={state.related}
                aria-controls={state.related ? "discovery-experiment" : undefined}
                className={actionButton}
                onClick={() => setState((c) => ({ ...c, related: !c.related }))}
              >
                Try something related
              </button>
            </li>
            <li>
              <button type="button" className={actionButton} onClick={another}>
                Explore something else
              </button>
            </li>
          </ul>
          {state.saveOpen ? (
            <form
              id="discovery-save-form"
              className="rounded-xl border border-border px-4 py-4"
              onSubmit={(event) => {
                event.preventDefault();
                saveDiscovery();
              }}
            >
              <label htmlFor="discovery-title" className="block text-[15px] text-primary-foreground/90">
                Give it a title, if you want one. Optional.
              </label>
              <input
                id="discovery-title"
                type="text"
                maxLength={TITLE_MAX}
                value={state.title}
                onChange={(event) => setState((c) => ({ ...c, title: event.target.value }))}
                className="mt-2 w-full rounded-xl border border-border bg-card px-3 py-2 text-[16px] text-foreground"
              />
              <p className="mt-2 text-[14px] leading-relaxed text-primary-foreground/85">
                This keeps the question, what you wrote, your answer to the follow-up, and your notes. It goes to your
                Entrepalooza account. It isn’t copied to your Journal, Life Map or Records.
              </p>
              <div className="mt-3 flex flex-wrap gap-3">
                <button type="submit" disabled={saving} className={`${primaryButton} disabled:opacity-60`}>
                  {saving ? "Saving…" : state.savedId ? "Update" : "Save"}
                </button>
                <button type="button" className={quietButton} onClick={() => setState((c) => ({ ...c, saveOpen: false }))}>
                  Not now
                </button>
              </div>
            </form>
          ) : null}
          {saveMessage ? (
            <p role="status" className="text-[15px] font-medium text-primary-foreground">
              {saveMessage}{" "}
              {state.savedId && saveMessage !== "" && !saveMessage.startsWith("That didn") ? (
                <Link to="/record" className="underline underline-offset-2">
                  Open Discovery Record
                </Link>
              ) : null}
            </p>
          ) : null}

          {state.related ? (
            <div id="discovery-experiment" className="rounded-xl border border-border px-4 py-4">
              <p className="text-[13px] font-semibold text-accent-ink">A small experiment · optional</p>
              <p className="mt-1 max-w-[60ch] text-[16px] leading-relaxed text-primary-foreground/95">{experiment}</p>
              <p className="mt-2 text-[14px] text-primary-foreground/80">Skip it if it doesn’t fit.</p>
            </div>
          ) : null}
        </div>
      ) : null}

      <section className="mt-7 space-y-3 border-t border-border pt-5" aria-label="Explore your beliefs and identity">
        <h3 className="text-[21px] font-semibold">Who am I beneath the assumptions?</h3>
        <p className="max-w-[60ch] text-[16px] leading-relaxed">Explore the stories you have heard about yourself and the principles you want to live by.</p>
        <details className="rounded-xl border border-border bg-primary-foreground/10 p-4">
          <summary className="cursor-pointer font-semibold text-[17px]">When a setback becomes a shame script</summary>
          <div className="mt-3 space-y-3 text-[15px] leading-relaxed">
            <p>A shame script is a story that turns something that happened into a judgment about who you are. A setback can suddenly feel like proof that you should stop trying.</p>
            <p><strong>See it:</strong> Imagine you miss a deadline. “I missed the deadline” describes an event. “I never follow through; why even bother?” turns that event into an identity. You can take responsibility for the missed deadline without accepting the larger verdict.</p>
            <p><strong>Try it:</strong> Use the example or another ordinary situation. Separate four things: what actually happened; what the story says about the person; what other explanations fit the evidence; and one thing the person could choose to do next. You can think it through privately.</p>
            <p><strong>Notice:</strong> Does a more precise description change what seems possible? What responsibility remains, even when the identity judgment is removed?</p>
            {canUseCompanion && <button type="button" className={quietButton} onClick={() => window.dispatchEvent(new CustomEvent("entrepalooza:companion", { detail: { intent: "shame" } }))}>Explore with the Companion</button>}
          </div>
        </details>
        <details className="rounded-xl border border-border bg-primary-foreground/10 p-4">
          <summary className="cursor-pointer font-semibold text-[17px]">What do I actually believe?</summary>
          <div className="mt-3 space-y-3 text-[15px] leading-relaxed">
            <p>Morals and ethics overlap. Morals often describe our beliefs about right and wrong. Ethical reasoning asks how we put those beliefs into practice, particularly when important principles pull us in different directions.</p>
            <p><strong>See it:</strong> A friend asks for your honest opinion on a project they are proud of. You see a serious flaw. Honesty, kindness and loyalty all matter, but how you act on them may differ.</p>
            <p><strong>Try it:</strong> Think of two possible responses. What would each protect? What might each cost? Where did your own view come from, and would you apply that same principle if the roles were reversed?</p>
            <p><strong>Discuss:</strong> Someone else may give a different answer for a thoughtful reason. Listen for the principle behind it, and consider what would change your mind. You can disagree and still belong.</p>
            {canUseCompanion && <button type="button" className={quietButton} onClick={() => window.dispatchEvent(new CustomEvent("entrepalooza:companion", { detail: { intent: "ethics" } }))}>Explore with the Companion</button>}
          </div>
        </details>
      </section>

      {canUseCompanion ? (
        <div className="mt-7 space-y-4 border-t border-border pt-5">
          <p className="text-[13px] font-semibold uppercase tracking-wider text-primary-foreground/85">Discover with a guide</p>
          <h3 className="text-[21px] font-semibold">Choose an experience</h3>
          <p className="max-w-[60ch] text-[16px] leading-relaxed">Explore a fresh possibility with Discovery. Each choice opens an editable conversation starter; send it when you're ready.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              ["curiosity", "Find something that fascinates me", "A tiny experience that might spark a new interest."],
              ["assumptions", "Question what I've been taught", "Practice looking at an idea from more than one angle."],
              ["passion", "Understand what drives me", "Explore passion that leaves room for the rest of your life."],
              ["opportunity", "Build something meaningful", "Turn curiosity into a project, a useful skill, or a way to help."],
            ].map(([intent, title, detail]) => (
              <button type="button" key={intent} className={choiceButton + " flex-col items-start gap-1"} onClick={() => window.dispatchEvent(new CustomEvent("entrepalooza:companion", { detail: { intent } }))}>
                <span className="font-semibold">{title}</span><span className="text-[14px] text-primary-foreground/85">{detail}</span>
              </button>
            ))}
          </div>
          <div data-discovery-companion-host className="rounded-xl bg-card p-3 text-foreground"/>
          <p className="text-[14px] text-primary-foreground/85">Try this with non-sensitive sample text while the program is in testing. Your workbook answers and Discovery Record are not automatically shared.</p>
        </div>
      ) : null}

      <div className="mt-6 space-y-3 border-t border-border pt-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <button type="button" className={textButton} onClick={onSkip}>
            Skip this and go to the workbook
          </button>
          <Link to="/record" className={textButton}>
            Discovery Record
          </Link>
          {state.stage !== "welcome" ? (
            <button type="button" className={textButton} onClick={() => {
                setSaveMessage("");
                setState(INITIAL);
              }}>
              Start over
            </button>
          ) : null}
        </div>
        <p className="flex items-start gap-2 text-[14px] leading-relaxed text-primary-foreground/85">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Nothing you choose or type here is saved unless you choose to keep or save it in your Discovery Record. If you don’t, it’s gone
            when you leave this page. If you do, it goes to your Entrepalooza account, and it isn’t automatically copied into your Journal or Life Map. You can choose to add a discovery to your map later.
          </span>
        </p>
      </div>
    </section>
  );
}
