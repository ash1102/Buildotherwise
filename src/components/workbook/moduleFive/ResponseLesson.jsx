import React, { useState } from "react";
import { Link } from "react-router-dom";
import PromptField from "../PromptField";
import useCurriculum from "@/hooks/useCurriculum";
import { useAnswers } from "@/lib/workbook";
import { FinishControl, MultiChoice, P, Panel, PartFlow, SingleChoice } from "../moduleOne/parts";
import {
  ADJUST_FIELDS,
  JOURNAL_PROMPTS,
  OTHER_PATHS,
  STANCES,
  patternTitle,
  readM5,
  recordM5,
  savePatternChoice,
  selectedStances,
  stanceValue,
} from "@/lib/moduleFive";
import { EarlierM5, JournalStage, LongerReading, PatternPicker, SavedPattern } from "./common";

function PartReturn({ answers }) {
  const { lessonsByCode } = useCurriculum();
  const patternLessonTitle = lessonsByCode["M5-L1"]?.title || "";
  const [open, setOpen] = useState(!patternTitle(answers));
  return (
    <div className="space-y-5">
      <P>This is the pattern and the notes you saved in the last lesson. You don't have to write them again.</P>
      <SavedPattern answers={answers} />
      <p>
        <Link to="/lesson/M5-L1" className="text-[15px] font-medium text-accent-ink underline underline-offset-2">
          Edit the map in the previous lesson
        </Link>
      </p>
      <div className="space-y-3">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="text-[15px] font-medium text-accent-ink underline underline-offset-2"
        >
          {open ? "Hide the pattern list" : "Change the pattern"}
        </button>
        {open ? (
          <PatternPicker
            answers={answers}
            lessonTitle={patternLessonTitle}
            onChange={(id) => savePatternChoice(id, patternLessonTitle)}
          />
        ) : null}
      </div>
    </div>
  );
}


function PartStance({ lesson, answers, readings }) {
  const selected = selectedStances(answers);
  const labels = STANCES.map((item) => item.label);
  return (
    <div className="space-y-5">
      <Panel tone="note">
        <P>Some patterns serve a real purpose, and keeping what works and trying one small adjustment both count. Safety comes first: if a pattern puts you or anyone else at risk, explore what it was doing for you with support rather than repeating risky behavior.</P>
      </Panel>
      <LongerReading readings={readings} />
      <Link to="/program-library?lesson=M5-L2" className="text-[14px] text-accent-ink underline underline-offset-2">Explore the background reading</Link>
      <MultiChoice
        legend="What feels true about this pattern right now?"
        hint="More than one is fine. You can clear a choice by tapping it again."
        options={labels}
        values={labels.filter((label) => STANCES.some((item) => item.label === label && selected.includes(item.id)))}
        onChange={(next) => recordM5(lesson.code, lesson.title, "stance", stanceValue(STANCES.filter((item) => next.includes(item.label)).map((item) => item.id)), "What I might keep, adjust, protect, or understand")}
      />
      <SingleChoice
        legend="How does this pattern affect your freedom to choose? (optional)"
        options={["I feel free to step away from it when other things matter", "I enjoy the intensity, though it's sometimes hard to put down", "It feels like it's running me rather than me choosing it", "Not applicable / Still figuring that out"]}
        value={readM5(answers, lesson.code, "ownership")}
        onChange={(next) => recordM5(lesson.code, lesson.title, "ownership", next, "How does this pattern affect your freedom to choose? (optional)")}
      />
      <PromptField
        lessonCode={lesson.code}
        lessonTitle={lesson.title}
        index="stance-note"
        label="Anything you want to add about that? (optional)"
        variant="inline"
      />
    </div>
  );
}

function PartResponse({ lesson, answers }) {
  const selected = selectedStances(answers);
  const adjust = selected.includes("adjust");
  const others = OTHER_PATHS.filter((path) => selected.includes(path.id));
  if (!selected.length) {
    return (
      <p className="rounded-lg border border-dashed border-input p-3 text-[15px] text-muted-foreground">
        You haven't chosen keep, adjust, protect, or not sure yet. You can go back and choose, or leave this for now.
        You don't have to plan a change.
      </p>
    );
  }
  return (
    <div className="space-y-6">
      <P>Each choice you made has its own place. You can fill in one, skip one, or leave all of them.</P>
      {others.map((path) => (
        <div key={path.id} className="space-y-2">
          <p className="workbook-label">{path.title}</p>
          <p className="text-[15px] leading-relaxed text-muted-foreground">{path.hint}</p>
          <PromptField lessonCode={lesson.code} lessonTitle={lesson.title} index={path.key} label={path.label} variant="inline" />
        </div>
      ))}
      {adjust ? (
        <div className="space-y-4">
          <div>
            <p className="workbook-label">Adjust</p>
            <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">
              A plan is enough. You don't have to carry it out. All four lines are optional.
            </p>
          </div>
          {ADJUST_FIELDS.map((field) => (
            <PromptField
              key={field.key}
              lessonCode={lesson.code}
              lessonTitle={lesson.title}
              index={field.key}
              label={field.label}
              variant="inline"
              compact
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function PartJournal({ lesson, answers }) {
  const journal = JOURNAL_PROMPTS[lesson.code];
  return (
    <div className="space-y-6">
      <JournalStage lesson={lesson} kicker={journal.kicker} prompt={journal.prompt} followUps={journal.followUps} />
      <EarlierM5 code={lesson.code} answers={answers} />
      <FinishControl code={lesson.code} answers={answers} />
    </div>
  );
}

/** M5-L2. The lesson title comes from the Lesson record. */
export default function ResponseLesson({ lesson, readings = [] }) {
  const answers = useAnswers();
  const parts = [
    { id: "return", short: "Pattern", title: "Return to the pattern", content: <PartReturn answers={answers} /> },
    { id: "stance", short: "Choose", title: "Keep, adjust, protect, or not sure", content: <PartStance lesson={lesson} answers={answers} readings={readings} /> },
    { id: "response", short: "Response", title: "One manageable response", content: <PartResponse lesson={lesson} answers={answers} /> },
    { id: "journal", short: "Journal", title: "Go deeper", content: <PartJournal lesson={lesson} answers={answers} /> },
  ];
  return <PartFlow lessonCode={lesson.code} parts={parts} storageVersion={2} />;
}
