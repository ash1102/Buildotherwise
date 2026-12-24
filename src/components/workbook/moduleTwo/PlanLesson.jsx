import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import PromptField from "../PromptField";
import PrivacyNote from "../PrivacyNote";
import { useAnswers, answerKey } from "@/lib/workbook";
import { useStore } from "@/lib/store";
import { MAP_PICK_KEY } from "@/lib/lifeMap";
import { BRIDGES, bridgeSources, readable } from "@/lib/moduleBridges";
import { selectedEncounterIds, moduleOneStartingPoint } from "@/lib/moduleOne";
import { CATEGORIES, possibilityById } from "@/lib/explorationGallery";
import {
  METHODS,
  METHOD_BY_ID,
  OBSTACLE_NONE,
  OBSTACLE_OPTIONS,
  START_MODES,
  WHEN_OPTIONS,
  joinMulti,
  readKey,
  readPlan,
  recordM2,
  splitMulti,
} from "@/lib/moduleTwo";
import { FinishControl, MultiChoice, P, Panel, PartFlow, Quote, SingleChoice } from "../moduleOne/parts";
import ExplorationGallery from "./ExplorationGallery";
import useKeptObservations from "../useKeptObservations";
import { uniqueObservations } from "@/lib/observationSources";
import { EarlierM2, PlanCard, usePlanSync } from "./common";

const CODE = "M2-L1";
const EXPLORE_LABEL = "What will you explore?";
const STEP_LABEL = "What is one manageable step?";

function PartStart({ lesson, answers, onSetExplore }) {
  const [pick] = useStore(MAP_PICK_KEY, {});
  const mode = readKey(answers, CODE, "start-mode");
  const bridgeAnswer = readable((answers || {})[answerKey("BRIDGE-1-2", 0)]).trim();
  const discoveries = useKeptObservations();
  const earlier = uniqueObservations([
    ...(bridgeAnswer ? [{ key: "bridge", label: "Your head start on Module 2", value: bridgeAnswer }] : []),
    ...bridgeSources(BRIDGES[1], answers, pick),
    ...discoveries,
  ]);
  const current = readKey(answers, CODE, 0);
  const chosen = moduleOneStartingPoint(answers);
  const alternatives = earlier.filter((item) => item.value !== chosen);
  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <P>Module 1 was about what pulls at you. Module 2 is about getting closer to one of those things and finding out what it’s really like.</P>
        <P>Anything you noticed earlier can be your starting point. You don’t have to know what interests you yet.</P>
      </div>
      {chosen ? (
        <Panel tone="yours" label="Your starting point from Module 1">
          <Quote>{chosen}</Quote>
          <button type="button" className="min-h-[44px] text-accent-ink underline font-medium" onClick={() => { recordM2(CODE, lesson.title, "start-mode", START_MODES[0], "How I started Module 2"); onSetExplore(chosen); }}>
            {current === chosen ? "Selected for my plan" : "Explore this"}
          </button>
        </Panel>
      ) : !earlier.length ? (
        <p className="rounded-lg border border-dashed border-input p-3 text-[15px] text-muted-foreground">
          Nothing saved from Module 1. The Exploration Gallery is next. Plenty to look at.
        </p>
      ) : null}
      <SingleChoice
        legend="How would you like to start?"
        options={START_MODES}
        value={mode}
        onChange={(next) => recordM2(CODE, lesson.title, "start-mode", next, "How I started Module 2")}
      />
      {(mode === START_MODES[0] || (!mode && discoveries.length > 0)) && alternatives.length ? (
        <div className="space-y-2">
          <p className="text-[15px] text-muted-foreground">Or choose another thing you noticed.</p>
          {alternatives.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={current === item.value}
              onClick={() => { recordM2(CODE, lesson.title, "start-mode", START_MODES[0], "How I started Module 2"); onSetExplore(item.value); }}
              className={`block w-full rounded-lg border px-4 py-3 text-left text-[15px] ${
                current === item.value ? "border-accent-ink bg-accent-ink text-primary-foreground" : "border-input bg-card text-foreground hover:bg-secondary"
              }`}
            >
              <span className="block text-xs opacity-80">{item.label}</span>{item.value}
            </button>
          ))}
        </div>
      ) : null}
      {mode === START_MODES[0] && !earlier.length ? (
        <p className="text-[15px] text-muted-foreground">Nothing saved to bring forward. Use your own idea, or browse the gallery.</p>
      ) : null}
      {mode === START_MODES[1] ? <p className="text-[15px] text-muted-foreground">Continue to the Exploration Gallery to see what’s out there.</p> : null}
      {mode === START_MODES[2] ? (
        <PromptField key="own-topic" lessonCode={CODE} lessonTitle={lesson.title} index={0} label={`${EXPLORE_LABEL} Your own words are enough.`} variant="inline" />
      ) : null}
      {mode === START_MODES[3] ? (
        <Panel tone="note">
          <P>Good place to start. Browse the gallery. You don’t have to pick anything to move on.</P>
        </Panel>
      ) : null}
      <PrivacyNote />
    </div>
  );
}

function PartGallery({ lesson, answers, onStart, view, setView }) {
  const savedIds = splitMulti(readKey(answers, CODE, "saved-possibilities"));
  const startId = readKey(answers, CODE, "possibility");
  const start = possibilityById(startId);
  const noticed = selectedEncounterIds(readKey(answers, "M1-L1", "encounter"));
  const carried = readKey(answers, CODE, 0) || moduleOneStartingPoint(answers);
  const explicitCategory = CATEGORIES.find(c => carried.toLowerCase().includes(c.title.toLowerCase()));
  const preferred = start?.categoryId || explicitCategory?.id || noticed[0] || "";
  const toggleSave = (id) => {
    const next = savedIds.includes(id) ? savedIds.filter((item) => item !== id) : [...savedIds, id];
    const titles = next.map((value) => possibilityById(value)?.title).filter(Boolean);
    recordM2(CODE, lesson.title, "saved-possibilities", joinMulti(next), "Possibilities I saved to look at again");
    return titles;
  };
  return (
    <div className="space-y-4">
      {carried ? <Panel tone="yours" label="Your starting point"><Quote>{carried}</Quote></Panel> : null}
      <P>
        Each area holds specific things you could try. Open one to see what it involves and how to try it without money, special equipment, or contacts.
      </P>
      <p className="text-[15px] text-muted-foreground">
        Don’t try to see it all. Save what catches you. Pick a starting point when you’re ready, or write your own in the plan.
      </p>
      <ExplorationGallery view={view} setView={setView} preferred={preferred} noticed={noticed} savedIds={savedIds} startId={startId} onToggleSave={toggleSave} onStart={onStart} />
      <div aria-live="polite" className="space-y-1 text-[15px]">
        {start ? (
          <p className="text-foreground">
            Your starting point: <strong>{start.title}</strong>
          </p>
        ) : (
          <p className="text-muted-foreground">No starting point yet.</p>
        )}
        {savedIds.length ? <p className="text-muted-foreground">Saved to look at again: {savedIds.length}</p> : null}
      </div>
    </div>
  );
}

const ACTIVE_METHODS = { do: "Run a 15-minute mini-experiment", observe: "See it up close in the wild", ask: "Pick someone’s brain who actually does this", investigate: "Follow a question and find out how it works" };

function PartWays({ lesson, answers }) {
  const [open, setOpen] = useState([]);
  const current = readPlan(answers);
  const topic = current.explore || readKey(answers, CODE, 0);
  const method = current.method;
  const toggle = (id) => setOpen((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));
  return (
    <div className="space-y-5">
      <Panel tone="reading">
        {/* DRAFT (Claude), from the Module 2 instructions and the published M2-L1 reading. */}
        <P>Exploring something doesn’t mean doing the whole thing. You can learn a lot from a small piece of it.</P>
        <P>
          Four ways to get closer to something in real life. Each shows you something different. Watching doesn’t show you what doing feels like. One conversation is one person’s experience. One beginner task isn’t the daily work. All four count.
        </P>
      </Panel>
      {topic ? <Panel tone="yours" label="What you want to explore"><Quote>{topic}</Quote></Panel> : null}
      <SingleChoice legend="What sounds worth trying?" options={METHODS.map(item => ACTIVE_METHODS[item.id]).concat("Write my own step")} value={method ? ACTIVE_METHODS[method] : readKey(answers, CODE, "custom-step") === "yes" ? "Write my own step" : ""} onChange={next => {
        const selected = METHODS.find(item => ACTIVE_METHODS[item.id] === next);
        recordM2(CODE, lesson.title, "method", selected?.id || "", "How I’ll explore it");
        recordM2(CODE, lesson.title, "custom-step", next === "Write my own step" ? "yes" : "", "I chose to write my own step");
      }} />
      {readKey(answers, CODE, "custom-step") === "yes" ? <PromptField lessonCode={CODE} lessonTitle={lesson.title} index={1} label={STEP_LABEL} variant="inline" /> : null}
      <details className="rounded-xl border border-border p-3"><summary className="cursor-pointer font-medium text-[15px]">See examples for each approach</summary>
      <ul className="grid gap-3 sm:grid-cols-2" role="list">
        {METHODS.map((method) => {
          const isOpen = open.includes(method.id);
          return (
            <li key={method.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggle(method.id)}
                className={`w-full rounded-2xl border p-4 text-left transition-colors ${isOpen ? "border-accent-ink bg-card" : "border-border bg-card hover:bg-secondary"}`}
              >
                <span className="block font-heading text-[20px] font-semibold text-foreground">{method.label}</span>
                <span className="mt-1 block text-[15px] text-muted-foreground">{method.short}</span>
                {isOpen ? (
                  <span className="mt-3 block space-y-2">
                    <span className="block text-[15px] leading-relaxed text-foreground">{method.explain}</span>
                    <span className="block text-[13px] font-semibold uppercase tracking-wide text-muted-foreground">For example</span>
                    {method.examples.map((example) => (
                      <span key={example} className="block text-[15px] leading-relaxed text-foreground">
                        · {example}
                      </span>
                    ))}
                  </span>
                ) : (
                  <span className="mt-2 block text-[13px] font-medium text-accent-ink">Tap to see examples</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      </details>
      <Panel tone="reading">
        <P>A small try gives you clues, not a verdict. What you imagined may differ from what you notice, and the setting, time, support, and access all shape the experience.</P>
        <P>Interest, frustration, uncertainty, or a barrier are all information. One encounter cannot prove your ability or decide your direction.</P>
        <Link to="/program-library?lesson=M2-L1" className="text-[15px] font-medium text-accent-ink underline underline-offset-2">Read the full explanation in the Library</Link>
      </Panel>
    </div>
  );
}

function PartPlan({ lesson, answers, rev, onUseStep, onClearPossibility }) {
  const plan = readPlan(answers);
  const obstacles = splitMulti(readKey(answers, CODE, "obstacles"));
  const examples = plan.possibility
    ? plan.possibility.tryIt.filter((way) => !plan.method || way.method === plan.method).map((way) => way.text)
    : plan.method
      ? METHOD_BY_ID[plan.method].examples
      : [];
  return (
    <div className="space-y-6">
      <P>Keep it small enough to fit your time, money, energy and life. Change it anytime.</P>
      {plan.possibility ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-secondary p-3 text-[15px]">
          <span className="text-foreground">
            From the gallery: <strong>{plan.category.title} · {plan.possibility.title}</strong>
          </span>
          <button type="button" onClick={onClearPossibility} className="min-h-[44px] text-[14px] text-muted-foreground underline underline-offset-2">
            Clear
          </button>
        </div>
      ) : null}
      <PromptField key={`explore-${rev}`} lessonCode={CODE} lessonTitle={lesson.title} index={0} label={EXPLORE_LABEL} variant="inline" />
      {plan.method ? <Panel tone="yours" label="How you decided to explore"><P>{ACTIVE_METHODS[plan.method]}</P></Panel> : null}
      <details className="rounded-lg border border-border p-3" open={!plan.method && readKey(answers, CODE, "custom-step") !== "yes"}>
        <summary className="cursor-pointer font-medium text-[15px]">{plan.method ? "Change how I’ll explore" : "Choose an approach (optional)"}</summary>
        <div className="mt-3">
      <SingleChoice
        legend="What sounds worth trying?"
        options={METHODS.map((method) => ACTIVE_METHODS[method.id])}
        value={plan.method ? ACTIVE_METHODS[plan.method] : ""}
        onChange={(next) => {
          const method = METHODS.find((item) => next === ACTIVE_METHODS[item.id]);
          recordM2(CODE, lesson.title, "method", method ? method.id : "", "How I'll explore it");
          recordM2(CODE, lesson.title, "custom-step", "", "I chose to write my own step");
        }}
      />
        </div>
      </details>
      <div className="space-y-3">
        <PromptField key={`step-${rev}`} lessonCode={CODE} lessonTitle={lesson.title} index={1} label={STEP_LABEL} variant="inline" />
        {examples.length ? (
          <details className="rounded-lg border border-border p-3">
            <summary className="cursor-pointer text-[15px] font-medium text-foreground">Need an idea?</summary>
            <ul className="mt-2 space-y-2">
              {examples.map((text) => (
                <li key={text} className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                  <span className="text-[15px] leading-relaxed text-foreground">{text}</span>
                  <button type="button" onClick={() => onUseStep(text)} className="min-h-[44px] shrink-0 self-start text-[14px] font-medium text-accent-ink underline underline-offset-2">
                    Use this
                  </button>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </div>
      <SingleChoice
        legend="When might you do it?"
        options={WHEN_OPTIONS}
        value={plan.when}
        onChange={(next) => recordM2(CODE, lesson.title, "when", next, "When I might do it")}
      />
      <MultiChoice
        legend="What might make this difficult?"
        hint="Pick any that fit. This is for planning, not judging."
        options={OBSTACLE_OPTIONS}
        values={obstacles}
        only={OBSTACLE_NONE}
        onChange={(next) => recordM2(CODE, lesson.title, "obstacles", joinMulti(next), "What might make it difficult")}
      />
      <PromptField
        lessonCode={CODE}
        lessonTitle={lesson.title}
        index="smaller"
        label="Is there a smaller or easier version?"
        variant="inline"
      />
      <details className="rounded-lg border border-border p-3">
        <summary className="cursor-pointer text-[15px] font-medium text-foreground">See an example plan</summary>
        <dl className="mt-2 space-y-1.5 text-[15px] text-foreground">
          <div><dt className="inline text-muted-foreground">Area: </dt><dd className="inline">Human Behavior</dd></div>
          <div><dt className="inline text-muted-foreground">Possibility: </dt><dd className="inline">Explore how habits develop.</dd></div>
          <div><dt className="inline text-muted-foreground">How: </dt><dd className="inline">Investigate</dd></div>
          <div><dt className="inline text-muted-foreground">Small step: </dt><dd className="inline">Read about how habits form and observe one everyday routine.</dd></div>
        </dl>
        <p className="mt-2 text-[13px] text-muted-faint">Just an example. Yours can look nothing like it.</p>
      </details>
    </div>
  );
}

function PartSummary({ lesson, answers }) {
  const plan = readPlan(answers);
  return (
    <div className="space-y-5">
      <PlanCard plan={plan} empty="Nothing planned yet. Go on to Lesson 2 and plan there, or come back here." />
      <p className="text-[15px] leading-relaxed text-muted-foreground">
        To change anything, tap “Plan” above. It’ll be waiting in Lesson 2.
      </p>
      <Panel tone="note">
        <P>A plan is a starting point. If it changes or doesn’t happen, you still learn something.</P>
      </Panel>
      <EarlierM2 code={CODE} answers={answers} />
      <FinishControl code={CODE} answers={answers} />
    </div>
  );
}

/** M2-L1 · Find something to try. */
export default function PlanLesson({ lesson }) {
  const answers = useAnswers();
  const [rev, setRev] = useState(0);
  const [galleryView, setGalleryView] = useState({ category: "", possibility: "" });
  const selectedGalleryItem = readKey(answers, CODE, "possibility");
  const browsingUnselected = Boolean(galleryView?.category && (!galleryView.possibility ? !selectedGalleryItem : galleryView.possibility !== selectedGalleryItem));
  const continueGallery = () => {
    if (!browsingUnselected) return false;
    setGalleryView({ category: "", possibility: "" });
    return true;
  };
  // Keep the plain-sentence plan (used by the journal and the records page) in step with the choices.
  usePlanSync(answers);
  const carried = moduleOneStartingPoint(answers);
  const hasTopic = Boolean(readKey(answers, CODE, 0));
  const hasMode = Boolean(readKey(answers, CODE, "start-mode"));
  useEffect(() => {
    if (!carried || hasTopic || hasMode) return;
    recordM2(CODE, lesson.title, "start-mode", START_MODES[0], "How I started Module 2");
    recordM2(CODE, lesson.title, 0, carried, EXPLORE_LABEL);
    setRev(value => value + 1);
  }, [carried, hasTopic, hasMode, lesson.title]);

  const setExplore = (text) => {
    recordM2(CODE, lesson.title, 0, text, EXPLORE_LABEL);
    setRev((value) => value + 1);
  };

  /** Choosing a gallery possibility fills "What will you explore?" only if it's empty or still holds the last gallery title. */
  const choosePossibility = (id) => {
    const previous = possibilityById(readKey(answers, CODE, "possibility"));
    const next = possibilityById(id);
    recordM2(CODE, lesson.title, "possibility", next ? next.id : "", "My starting point from the Exploration Gallery");
    const explore = readKey(answers, CODE, 0);
    if (next && (!explore || (previous && explore === previous.title))) setExplore(next.title);
    if (!next && previous && explore === previous.title) setExplore("");
  };

  const useStep = (text) => {
    recordM2(CODE, lesson.title, 1, text, STEP_LABEL);
    setRev((value) => value + 1);
  };

  const parts = [
    { id: "start", short: "Start", title: "Bring forward a possibility", content: <PartStart lesson={lesson} answers={answers} onSetExplore={setExplore} /> },
    { id: "gallery", short: "Explore", title: "The Exploration Gallery", onContinue: continueGallery, continueHint: browsingUnselected ? "back to the gallery" : "", content: <PartGallery lesson={lesson} answers={answers} onStart={choosePossibility} view={galleryView} setView={setGalleryView} /> },
    { id: "ways", short: "Ways", title: "What counts as trying something?", content: <PartWays lesson={lesson} answers={answers} /> },
    {
      id: "plan",
      short: "Plan",
      title: "Make a realistic plan",
      content: <PartPlan lesson={lesson} answers={answers} rev={rev} onUseStep={useStep} onClearPossibility={() => choosePossibility("")} />,
    },
    { id: "summary", short: "Your plan", title: "Your starting plan", content: <PartSummary lesson={lesson} answers={answers} /> },
  ];
  return <PartFlow lessonCode={lesson.code} parts={parts} />;
}
