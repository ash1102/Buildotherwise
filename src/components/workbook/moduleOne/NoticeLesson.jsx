import React from "react";
import { Link } from "react-router-dom";
import { Map as MapIcon } from "lucide-react";
import PromptField from "../PromptField";
import PrivacyNote from "../PrivacyNote";
import { useAnswers } from "@/lib/workbook";
import { useStore } from "@/lib/store";
import { MAP_PICK_KEY, exploreLines } from "@/lib/lifeMap";
import {
  CARRY_OPTIONS,
  noticeCandidates,
  chosenNotice,
  ENCOUNTER_CARDS,
  NOTICE_OPTIONS,
  encounterValue,
  readAnswer,
  recordAnswer,
  selectedEncounterIds,
} from "@/lib/moduleOne";
import { EarlierAnswers, FinishControl, P, Panel, PartFlow, Quote, SingleChoice } from "./parts";
import DiscoveryGallery from "./DiscoveryGallery";
import { CuriosityScene } from "../CuriosityScene";
import useKeptObservations from "../useKeptObservations";
import { uniqueObservations } from "@/lib/observationSources";

/** Where the Life Map's "back to your lesson" link should return to. */
const MAP_LINK = `/map?from=${encodeURIComponent("/lesson/M1-L1")}`;

function LifeMapInvite() {
  return (
    <Panel tone="note" label="Optional" title="Want another way to explore?">
      <P>
        Your Life Map helps you look at where your time and energy go, what matters to you, and what you might want to
        understand better.
      </P>
      <P>Come back to it whenever you notice a new connection.</P>
      <Link
        to={MAP_LINK}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-input bg-card px-4 text-[15px] font-medium text-foreground hover:bg-secondary"
      >
        <MapIcon className="h-4 w-4" aria-hidden="true" />
        Open my Life Map
      </Link>
      <p className="text-[14px] text-muted-faint">Your answers here stay saved while you’re there.</p>
    </Panel>
  );
}

/** Lines the participant already wrote in their Life Map. Only brought in when they tap one. */
function MapContext({ lesson, answers }) {
  const [pick] = useStore(MAP_PICK_KEY, {});
  const lines = exploreLines(pick).filter((line) => line.fieldId !== "nothing_yet");
  const chosen = readAnswer(answers, lesson.code, "map-context");
  if (!lines.length && !chosen) return null;
  return (
    <details className="rounded-xl border border-border bg-card p-4" open={Boolean(chosen)}>
      <summary className="cursor-pointer text-[16px] font-medium text-foreground">
        Bring in something from your Life Map
      </summary>
      <p className="mt-2 text-[15px] text-muted-foreground">
        Tap one to keep it next to this lesson. It’s copied exactly as you wrote it, and nothing on your map changes.
      </p>
      <div className="mt-3 flex flex-col gap-2">
        {lines.map((line) => {
          const active = chosen === line.text;
          return (
            <button
              key={line.id}
              type="button"
              aria-pressed={active}
              onClick={() => recordAnswer(lesson, "map-context", active ? "" : line.text, "From my Life Map")}
              className={`rounded-lg border px-4 py-2.5 text-left text-[15px] ${
                active ? "border-accent-ink bg-accent-ink text-primary-foreground" : "border-input bg-card text-foreground hover:bg-secondary"
              }`}
            >
              {line.label ? <span className="block text-[13px] opacity-80">{line.label}</span> : null}
              {line.text}
            </button>
          );
        })}
        {chosen && !lines.some((line) => line.text === chosen) ? (
          <Quote label="Brought in earlier from your Life Map">{chosen}</Quote>
        ) : null}
      </div>
    </details>
  );
}

function PartNotice({ lesson, answers }) {
  const route = readAnswer(answers, lesson.code, "notice-route");
  const option = NOTICE_OPTIONS.find((item) => item.label === route);
  const discoveries = useKeptObservations();
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <P>Think about the things you find yourself drawn to.</P>
        <P>Maybe it's a problem you can't stop thinking about. Something you enjoy doing. A question you keep asking. Or something that frustrates you enough to want to change it.</P>
        <P>Most people don’t call these things interests or strengths. Here, they count.</P>
        <P><strong>That's what we're looking for.</strong> Start with something that comes to mind.</P>

      </div>
      {discoveries.length ? <Panel tone="yours" title="Something you already discovered"><P>Pick up one of your saved observations, or start with something new.</P>{discoveries.map(row => <div key={row.key} className="space-y-1"><Quote label={row.label}>{row.value}</Quote><button type="button" className="min-h-[44px] text-accent-ink underline" onClick={() => recordAnswer(lesson,"discovery-context",row.value,"What I brought from Discovery")}> {readAnswer(answers,lesson.code,"discovery-context") === row.value ? "Selected" : "Bring into this lesson"}</button></div>)}</Panel> : null}
      <SingleChoice
        legend="What feels closest to something you’ve noticed?"
        options={NOTICE_OPTIONS.map((item) => item.label)}
        value={route}
        onChange={(next) => recordAnswer(lesson, "notice-route", next, "What feels closest to something you've noticed?")}
      />
      {option?.prompt ? (
        <div aria-live="polite">
          <PromptField
            lessonCode={lesson.code}
            lessonTitle={lesson.title}
            index="notice-text"
            label={option.prompt}
            variant="inline"
          />
        </div>
      ) : null}

      <MapContext lesson={lesson} answers={answers} />
      <PrivacyNote />
      <LifeMapInvite />
    </div>
  );
}

function PartEncounter({ lesson, answers }) {
  const selectedIds = selectedEncounterIds(readAnswer(answers, lesson.code, "encounter"));
  // Same journal prompt key as before, so the existing journal entry is updated, never duplicated.
  const toggle = (id) => {
    const next = selectedIds.includes(id) ? selectedIds.filter((item) => item !== id) : [...selectedIds, id];
    recordAnswer(lesson, "encounter", encounterValue(next), "Possibilities that caught my attention (not established interests)");
  };
  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <P>There’s more out there than any one of us has had a chance to try.</P>
        <P>Look through these. Some will feel familiar. Some will surprise you.</P>
        <p className="text-[15px] leading-relaxed text-muted-foreground">
          Tap anything that makes you curious. You can choose more than one—or keep exploring without choosing.
        </p>
      </div>
      <DiscoveryGallery selectedIds={selectedIds} onToggle={toggle} />
      {ENCOUNTER_CARDS.filter(card => selectedIds.includes(card.id)).map(card => (
        <details open key={card.id} className="rounded-xl border border-border bg-card p-4">
          <summary className="cursor-pointer text-[16px] font-medium">Explore {card.title}</summary>
          <p className="mt-3 text-[15px] leading-relaxed">{card.description}</p>
          <CuriosityScene source="notice" id={card.id} title={card.title} savedReaction={readAnswer(answers, lesson.code, "scene-" + card.id)} onReaction={next => recordAnswer(lesson, "scene-" + card.id, next, "Imagined reaction: " + card.title)} />
          <details className="mt-3 rounded-lg border border-border p-3">
            <summary className="cursor-pointer text-[15px] font-medium">Jot a quick thought (optional)</summary>
            <div className="mt-3"><PromptField lessonCode={lesson.code} lessonTitle={lesson.title} index={"explore-" + card.id} label="My question or small experiment (optional)" optional={false} variant="inline" /></div>
          </details>
        </details>
      ))}
      {selectedIds.length ? (
        <div aria-live="polite">
          <Panel tone="note" title="Something caught your attention.">
            <P>Maybe you expected it. Maybe you didn't.</P>
            <P>What's one thing you'd like to find out about it? You can explore a question above, or simply keep it in mind.</P>
          </Panel>
        </div>
      ) : (
        <Panel tone="note" title="Still looking?"><P>Keep browsing, or take another direction.</P></Panel>
      )}
      <Link to="/program-library?lesson=M1-L1" className="text-[14px] text-accent-ink underline">Curious about how interests develop? Read more in the Library.</Link>
    </div>
  );
}

function PartLook({ lesson, answers }) {
  const route = readAnswer(answers, lesson.code, "notice-route");
  const text = readAnswer(answers, lesson.code, "notice-text");
  const map = readAnswer(answers, lesson.code, "map-context");
  const encounterIds = selectedEncounterIds(readAnswer(answers, lesson.code, "encounter"));
  const encounterCards = ENCOUNTER_CARDS.filter((card) => encounterIds.includes(card.id));
  const discovery = readAnswer(answers,lesson.code,"discovery-context");
  const anything = text || map || discovery || encounterCards.length || route;
  const nothingYet = route === NOTICE_OPTIONS.find((item) => item.id === "nothing-yet")?.label;
  const savedConnection = readAnswer(answers, lesson.code, "connection");
  const savedNote = readAnswer(answers, lesson.code, "stood-out");
  const showNote = Boolean(savedNote) || (!text && !map && !discovery && !savedConnection && !encounterCards.length && !nothingYet);
  return (
    <div className="space-y-5">
      {anything ? (
        <div className="space-y-4">
          {text || route ? (
            <Panel tone="yours" label="What you noticed">
              {route ? <p className="text-[14px] text-muted-foreground">{route}</p> : null}
              {text ? <Quote>{text}</Quote> : <p className="text-[15px] text-muted-foreground">You didn’t write anything here. That’s fine.</p>}
            </Panel>
          ) : null}
          {discovery ? <Panel tone="yours" label="From Discovery"><Quote>{discovery}</Quote></Panel> : null}
          {map ? (
            <Panel tone="yours" label="From your Life Map">
              <Quote>{map}</Quote>
            </Panel>
          ) : null}
          {encounterCards.length ? (
            <Panel tone="yours" label={encounterCards.length > 1 ? "Possibilities you selected" : "A possibility you selected"}>
              <ul className="space-y-1">
                {encounterCards.map((card) => (
                  <li key={card.id} className="text-[16px] font-medium text-foreground">{card.title}</li>
                ))}
              </ul>
              <p className="text-[14px] text-muted-foreground">
                What drew your attention is worth questioning, not labeling.
              </p>
            </Panel>
          ) : null}
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-input p-3 text-[15px] text-muted-foreground">
          Nothing is saved from earlier in this lesson. You can go back, answer from memory below, or leave it.
        </p>
      )}
      {(savedConnection || (encounterCards.length && (text || map || discovery))) ? (
        <Panel tone="note" title="Could there be a connection?">
          <P>
            {encounterCards.length && (text || map || discovery) ? `You noticed something in your experience and selected ${encounterCards.map((card) => card.title).join(", ")}. Do they connect?` : "Here’s the connection or question you saved."}
          </P>
          <PromptField
            lessonCode={lesson.code}
            lessonTitle={lesson.title}
            index="connection"
            label="Anything these bring to mind? (optional)"
            variant="inline"
          />
        </Panel>
      ) : null}
      {savedConnection ? (
        <Panel tone="note" title="You have a thought worth keeping">
          <P>
            You’ve already put something into words. You don’t need to answer another question about it. You can carry it
            forward, keep exploring, or change your mind.
          </P>
        </Panel>
      ) : nothingYet ? (
        <p className="text-[15px] leading-relaxed text-muted-foreground">
          You already said nothing comes to mind. That is a complete answer; continue, go back, or leave this open.
        </p>
      ) : null}
      {showNote ? (
        <PromptField
          lessonCode={lesson.code}
          lessonTitle={lesson.title}
          index="stood-out"
          label="What do you want to remember from this?"
          variant="inline"
        />
      ) : null}
    </div>
  );
}

function PartKeep({ lesson, answers }) {
  const discoveries = useKeptObservations();
  const rows = uniqueObservations([...noticeCandidates(answers), ...discoveries.map(row => ({...row,kind:CARRY_OPTIONS[2]}))]);
  const kept = chosenNotice(answers);
  const open = readAnswer(answers, lesson.code, "carry-choice") === CARRY_OPTIONS[3];
  const choose = (row) => {
    const clear = kept === row.value;
    recordAnswer(lesson, "carry-item", clear ? "" : row.value, "What I want to explore further");
    recordAnswer(lesson, "carry-choice", clear ? "" : row.kind, "How I found my starting point");
  };
  return (
    <div className="space-y-5">
      <P>Choose something you noticed or wrote earlier, if anything stands out.</P>
      {rows.length ? (
        <div className="space-y-2" role="group" aria-label="Your discoveries">
          {rows.map(row => (
            <button key={row.key} type="button" aria-pressed={kept === row.value} onClick={() => choose(row)}
              className={`block min-h-[48px] w-full rounded-lg border px-4 py-3 text-left break-words ${kept === row.value ? "border-accent-ink bg-accent-ink text-primary-foreground" : "border-input bg-card hover:bg-secondary"}`}>
              <span className="block text-[13px] opacity-80">{row.label}</span>
              <span className="block whitespace-pre-wrap text-[16px]">{row.value}</span>
            </button>
          ))}
        </div>
      ) : <P>Nothing specific has caught your attention yet. You can keep looking.</P>}
      {kept && !rows.some(row => row.value === kept) ? <Panel tone="yours" label="You chose this earlier"><Quote>{kept}</Quote></Panel> : null}
      <SingleChoice options={["Nothing specific yet"]} value={open ? "Nothing specific yet" : ""} onChange={next => {
        recordAnswer(lesson, "carry-item", "", "What I want to explore further");
        recordAnswer(lesson, "carry-choice", next ? CARRY_OPTIONS[3] : "", "How I found my starting point");
      }} />
      {kept ? (
        <Panel tone="note" title="Take this a little further">
          <P>“{kept}” will be your starting point for the next steps. What part of it makes you want to know more?</P>
          <button type="button" className="min-h-[44px] text-accent-ink underline" onClick={() => window.dispatchEvent(new CustomEvent("entrepalooza:companion", { detail: { intent: "curiosity", draft: "I chose to explore this from my workbook: " + kept + "\nHelp me find one small, interesting way to explore it." } }))}>Explore this in chat</button>
        </Panel>
      ) : null}
      <EarlierAnswers code={lesson.code} answers={answers} />
      <FinishControl code={lesson.code} answers={answers} />
    </div>
  );
}

/** M1-L1 · Notice what draws your attention. */
export default function NoticeLesson({ lesson }) {
  const answers = useAnswers();
  const parts = [
    { id: "notice", short: "Notice", title: "What catches your attention?", content: <PartNotice lesson={lesson} answers={answers} /> },
    { id: "encounter", short: "Discover", title: "Something you’ve never considered", content: <PartEncounter lesson={lesson} answers={answers} /> },
    { id: "look", short: "Connect", title: "See what connects", content: <PartLook lesson={lesson} answers={answers} /> },
    { id: "keep", short: "Keep", title: "What would you like to explore further?", content: <PartKeep lesson={lesson} answers={answers} /> },
  ];
  return <PartFlow lessonCode={lesson.code} parts={parts} storageVersion={2} />;
}
