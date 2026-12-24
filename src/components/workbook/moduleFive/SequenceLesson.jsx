import React, { useState } from "react";
import { Link } from "react-router-dom";
import PromptField from "../PromptField";
import { BridgeIn } from "../ModuleBridge";
import { useAnswers } from "@/lib/workbook";
import { bridgeIn } from "@/lib/moduleBridges";
import { FinishControl, P, Panel, PartFlow } from "../moduleOne/parts";
import { JOURNAL_PROMPTS, MAP_SECTIONS, readM5, savePatternChoice } from "@/lib/moduleFive";
import { EarlierM5, JournalStage, LongerReading, PatternPicker, SavedPattern } from "./common";


function PartChoose({ lesson, answers, readings }) {
  const incoming = bridgeIn(5);
  const [startingThought,setStartingThought] = useState("");
  const earlier = [["M4-L3","4","What you came to believe after checking the evidence"],["M3-L3","5","What you chose to carry forward"],["M2-L3","9","What you discovered while exploring"]].map(([code,key,label])=>({key:code+"#"+key,label,value:readM5(answers,code,key)})).filter(row=>row.value);
  return (
    <div className="space-y-4">
      {earlier.length ? <Panel tone="yours" label="From your earlier discoveries"><P>Choose a thought to keep beside you while you map a pattern, if it is useful.</P>{earlier.map(row=><button key={row.key} type="button" className="w-full rounded-lg border border-input bg-card p-3 text-left break-words" aria-pressed={startingThought===row.value} onClick={()=>setStartingThought(row.value)}><span className="block text-xs text-muted-foreground">{row.label}</span>{row.value}</button>)}</Panel>:null}
      {startingThought ? <Panel tone="note"><P>Think of a repeated situation connected to this: what tends to happen before, during and after?</P><P>{startingThought}</P></Panel> : null}
      {incoming ? <details className="rounded-lg border border-border p-3"><summary className="cursor-pointer text-sm">See more of what you recorded</summary><BridgeIn bridge={incoming} lesson={lesson}/></details> : null}
      <P>A pattern is just a sequence: what happens before, during, and after. You don’t have to judge it or explain why it started; an ordinary everyday pattern is enough.</P>
      <P>Choose a pattern you already recognize. You can use one of the examples, or write your own.</P>
      <PatternPicker
        answers={answers}
        lessonTitle={lesson.title}
        onChange={(id) => savePatternChoice(id, lesson.title)}
      />
      <LongerReading readings={readings} />
      <Link to="/program-library?lesson=M5-L1" className="text-[14px] text-accent-ink underline underline-offset-2">Explore the background reading</Link>
    </div>
  );
}

function PartMap({ lesson }) {
  return (
    <div className="space-y-6">
      <P>
        One box for each part of the sequence. The cues under each question are reminders, not extra questions. You can
        leave any box blank and come back to it.
      </P>
      {MAP_SECTIONS.map((section) => (
        <div key={section.key} className="space-y-2">
          <p className="text-[15px] leading-relaxed text-muted-foreground">You might notice: {section.cues}</p>
          <PromptField
            lessonCode={lesson.code}
            lessonTitle={lesson.title}
            index={section.key}
            label={section.label}
            variant="inline"
          />
        </div>
      ))}
    </div>
  );
}

function PartWhole({ lesson, answers }) {
  return (
    <div className="space-y-5">
      <P>Here's the sequence as you wrote it. The lesson won't explain it for you.</P>
      <SavedPattern answers={answers} />
      <PromptField
        lessonCode={lesson.code}
        lessonTitle={lesson.title}
        index="stands-out"
        label="What stands out when you look at the sequence?"
        variant="inline"
      />
      <p className="text-[14px] text-muted-faint">Optional. A few words are enough, and you can leave it blank.</p>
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

/** M5-L1. The lesson title comes from the Lesson record. */
export default function SequenceLesson({ lesson, readings = [] }) {
  const answers = useAnswers();
  const parts = [
    { id: "choose", short: "Choose", title: "Choose a pattern", content: <PartChoose lesson={lesson} answers={answers} readings={readings} /> },
    { id: "map", short: "Map", title: "Map what happens", content: <PartMap lesson={lesson} /> },
    { id: "whole", short: "Whole", title: "Look at the whole pattern", content: <PartWhole lesson={lesson} answers={answers} /> },
    { id: "journal", short: "Journal", title: "Go deeper", content: <PartJournal lesson={lesson} answers={answers} /> },
  ];
  return <PartFlow lessonCode={lesson.code} parts={parts} storageVersion={2} />;
}
