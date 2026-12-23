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
          <p className="text-sm font-semibold tracking-wide text-primary-soft">Discovery · Entrepalooza</p>
          <Heading
            id="discovery-heading"
            ref={headingRef}
            tabIndex={-1}
            className="mt-3 max-w-[26ch] text-[clamp(1.9rem,1.35rem+2.4vw,2.9rem)] leading-[1.1] text-primary-foreground outline-none"
          >
            Let’s discover something together.
          </Heading>
          <p className="mt-3 max-w-[62ch] text-[17px] leading-relaxed text-primary-foreground/90">
            Discover what matters to you, what you enjoy, and what you want to build. Your interests, experiences, and abilities are starting points for a life that feels more like yours.
          </p>
          <p className="mt-2 max-w-[62ch] text-[15px] leading-relaxed text-primary-foreground/85">You can start with curiosity, learn through experience, and find your own direction. You don’t have to know what that direction is today.</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-card p-4 text-foreground space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">Talk it through</p>
              <h3 className="text-lg font-semibold">Explore an idea</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">Bring a question, an interest, or a thought you can’t quite put into words. Discover new perspectives in conversation.</p>
              {canUseCompanion ? <button type="button" className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground" onClick={() => window.dispatchEvent(new CustomEvent("entrepalooza:companion", { detail: { intent: "open" } }))}>Open Discovery Companion <ArrowRight className="h-4 w-4" /></button> : <p className="text-sm font-medium">AI conversation is currently in testing.</p>}
            </div>
            <div className="rounded-xl bg-card p-4 text-foreground space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">Learn by exploring</p>
              <h3 className="text-lg font-semibold">Find something worth learning</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">Explore interests, passion, assumptions, and practical skills through a lesson that catches your attention.</p>
              <Link to="/workbook" className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-secondary">Explore the workbook <ArrowRight className="h-4 w-4" /></Link>
            </div>
            <div className="rounded-xl bg-card p-4 text-foreground space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">Make connections</p>
              <h3 className="text-lg font-semibold">See the bigger picture</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">Look across the experiences, interests, and people in your life. Keep the connections that matter to you.</p>
              <Link to="/map" className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-secondary">Open your Life Map <ArrowRight className="h-4 w-4" /></Link>
            </div>
            <div className="rounded-xl bg-card p-4 text-foreground space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">Return to what you learned</p>
              <h3 className="text-lg font-semibold">Build on your discoveries</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">Revisit your saved insights, look for patterns across lessons, and decide what you want to explore next.</p>
              <Link to="/record" className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-secondary">Open Discovery Record <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>
          {canUseCompanion && <div data-discovery-companion-host className="mt-4" />}
          <details className="mt-5 rounded-xl border border-primary-foreground/25 p-4">
            <summary className="cursor-pointer text-[15px] font-semibold">Prefer to explore independently? Start with a question</summary>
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
        <h3 className="text-[21px] font-semibold">Explore a topic</h3>
        <p className="max-w-[60ch] text-[16px] leading-relaxed">Start with an idea, see an example, or bring it into a conversation.</p>
        {[
          {
            title: "Who am I beneath the expectations?",
            concept: "The roles and labels we inherit can influence what we believe we're capable of. Identity can also develop through new experiences and the choices we make.",
            example: "A person who was always called quiet discovers they love explaining complex ideas to someone who genuinely wants to listen. Their interests and abilities may depend on the environment as much as on a label.",
            notice: "When has the same person acted differently in two environments? What does that tell you about the limits of a label?",
            draft: "Teach me how expectations, roles and experiences shape self-concept. Give me a concrete example and help me explore how to distinguish a label from evidence about myself.",
            code: "M4-L1", lesson: "Separate what happened from what it means"
          },
          {
            title: "When passion feels like freedom",
            concept: "Harmonious passion is engagement you freely choose and can sustain alongside other parts of life. Obsessive passion can involve pressure, conflict, or difficulty stepping away. The same interest can be experienced differently.",
            example: "Two people love restoring cars. One enjoys the work and can stop for dinner with family; the other feels compelled to finish even when exhausted. The activity alone doesn't tell us which relationship to it is healthier.",
            notice: "What distinguishes enjoying the process from feeling pressured to continue? What allows an interest to fit comfortably into the rest of life?",
            draft: "Show me what distinguishes harmonious and obsessive passion using an example, and help me explore what makes an interest sustainable.",
            code: "M5-L1", lesson: "Listen before you tune"
          },
          {
            title: "Finding people who get it",
            concept: "Shared curiosity can open a relationship. Belonging also depends on trust, fair treatment, respect and the freedom to disagree; it doesn't require everyone to think alike.",
            example: "Two people join a repair group because they enjoy fixing things. One cares about reducing waste; the other loves the technical challenge. Different interests and perspectives can strengthen their connection.",
            notice: "What makes the difference between sharing an interest and feeling genuinely accepted? Notice how the group responds to a different opinion.",
            draft: "Teach me how shared interests can lead to meaningful connections and how to recognize a community that respects individuality. Explore a concrete example with me.",
            code: "", lesson: ""
          },
          {
            title: "Turning curiosity into opportunity",
            concept: "Entrepreneurship starts with noticing a need, understanding who experiences it, and finding a way to create value. The skills transfer to work, education, projects and everyday life.",
            example: "Someone notices neighbors struggling to repair broken appliances. Before building a business, they could learn what people need, test a simple repair guide and see whether it helps.",
            notice: "What evidence would show that the repair guide actually helps someone? How might the person's idea change after hearing from those who would use it?",
            draft: "Teach me how a curiosity or observed problem can become an ethical entrepreneurial opportunity. Show me a concrete example and help me explore what could make a difference.",
            code: "M2-L1", lesson: "Find Something to Try"
          }
        ].map(topic => <details key={topic.title} className="rounded-xl border border-border bg-primary-foreground/10 p-4">
          <summary className="cursor-pointer font-semibold text-[17px]">{topic.title}</summary>
          <div className="mt-3 space-y-3 text-[15px] leading-relaxed">
            <p>{topic.concept}</p>
            <p><strong>See it:</strong> {topic.example}</p>
            <p><strong>Notice:</strong> {topic.notice}</p>
            <div className="flex flex-wrap items-center gap-3">
              {canUseCompanion && <button type="button" className={quietButton} onClick={() => window.dispatchEvent(new CustomEvent("entrepalooza:companion", { detail: { intent: "curiosity", draft: topic.draft } }))}>Explore with the Companion</button>}
              {topic.code && <Link className={textButton} to={"/lesson/" + topic.code}>Related lesson: {topic.lesson}</Link>}
            </div>
          </div>
        </details>)}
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
            <p><strong>Notice:</strong> Someone else may give a different answer for a thoughtful reason. Listen for the principle behind it, and consider what would change your mind. You can disagree and still belong.</p>
            {canUseCompanion && <button type="button" className={quietButton} onClick={() => window.dispatchEvent(new CustomEvent("entrepalooza:companion", { detail: { intent: "ethics" } }))}>Explore with the Companion</button>}
          </div>
        </details>
      </section>

      <div className="mt-6 space-y-3 border-t border-border pt-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <button type="button" className={textButton} onClick={onSkip}>
            Open the workbook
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
            Independent reflection is saved to your account only when you choose Save. The Companion keeps its own chat history on this browser. You can choose which discoveries to keep in your account and add to your Life Map.
          </span>
        </p>
      </div>
    </section>
  );
}
