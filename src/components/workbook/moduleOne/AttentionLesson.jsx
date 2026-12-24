import React from "react";
import { Link } from "react-router-dom";
import PromptField from "../PromptField";
import PrivacyNote from "../PrivacyNote";
import { useAnswers } from "@/lib/workbook";
import {
  COMPARE_OPTIONS,
  chosenNotice,
  LENS_OPTIONS,
  REASON_OPTIONS,
  joinMulti,
  readAnswer,
  recordAnswer,
  splitMulti,
} from "@/lib/moduleOne";
import { EarlierAnswers, FinishControl, MultiChoice, P, Panel, PartFlow, Quote, SingleChoice } from "./parts";

const NOT_SURE = "I'm not sure.";

const PERSPECTIVES = [
  "They both invest a lot of time in the work.",
  "Jordan seems freer to step away; Casey has responsibilities.",
  "I wonder how much each person enjoys it and how much choice they have.",
];
const CONTRAST_NOTES = [
  "Time is something they share. What keeps them there may be very different.",
  "Choice and responsibility can change the experience, even when both people enjoy the same work.",
  "Enjoyment and obligation can overlap. We would need to hear from both people to understand more.",
];

function PartCompare({ lesson, answers }) {
  const choice = readAnswer(answers, lesson.code, "compare");
  const selectedIndex = PERSPECTIVES.indexOf(choice);
  const legacyChoice = COMPARE_OPTIONS.find((item) => item.label === choice);
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <Panel tone="example" label="Fictional example" title="Jordan">
          <P>
            Jordan spends several hours each week learning to repair motorcycles. Jordan enjoys solving mechanical problems and
            usually feels comfortable stopping when something else needs attention.
          </P>
        </Panel>
        <Panel tone="example" label="Fictional example" title="Casey">
          <P>
            Casey repairs motorcycles to earn money and meet family responsibilities. Casey sometimes enjoys the work, but often
            continues because bills need paying.
          </P>
        </Panel>
      </div>
      <SingleChoice
        legend="What stands out to you about their different reasons for doing the same activity?"
        options={PERSPECTIVES}
        value={choice}
        onChange={(next) => recordAnswer(lesson, "compare", next, "Jordan and Casey: what stood out?")}
      />
      <div aria-live="polite">
        {selectedIndex >= 0 ? <Panel tone="note"><P>{CONTRAST_NOTES[selectedIndex]}</P></Panel> : legacyChoice ? <Panel tone="yours" label="Your earlier response"><P>{legacyChoice.label}</P></Panel> : null}
      </div>
      <Panel tone="note"><P>Time and intensity alone don’t tell you whether something fits your life. What matters is whether you still have a choice, why you return to it, and what it costs you.</P><Link to="/program-library?lesson=M1-L2" className="text-[14px] text-accent-ink underline">Explore the background reading</Link></Panel>
    </div>
  );
}

function PartYours({ lesson, answers }) {
  const lens = readAnswer(answers, lesson.code, "lens");
  const kept = chosenNotice(answers);
  const reasons = splitMulti(readAnswer(answers, lesson.code, "reasons"));
  const fictional =
    lens === LENS_OPTIONS[1] || lens === "I'll use Alex or Sam instead" || lens === "I'll use Jordan or Riley instead";
  return (
    <div className="space-y-6">
      <P>
        Think of an activity that takes up your attention: something you do often, or think about a lot.
      </P>
      {kept && !fictional ? <Panel tone="yours" label="You chose to explore this"><Quote>{kept}</Quote><P>You can use this if it fits, or think of something else.</P></Panel> : null}
      <SingleChoice
        legend="Which would you like to use?"
        hint="Both work the same way. Using Jordan or Casey is a complete way to do this part."
        options={LENS_OPTIONS}
        value={fictional ? LENS_OPTIONS[1] : lens}
        onChange={(next) => recordAnswer(lesson, "lens", next, "Which example I used")}
      />
      {!fictional ? <PromptField lessonCode={lesson.code} lessonTitle={lesson.title} index="activity-name" label="What activity are you thinking of? (optional)" variant="inline" compact /> : null}
      <MultiChoice
        legend={fictional ? "What might keep Jordan or Casey involved?" : "What might keep you involved?"}
        hint="Choose any that fit. More than one is fine."
        options={REASON_OPTIONS}
        values={reasons}
        only={NOT_SURE}
        onChange={(next) =>
          recordAnswer(lesson, "reasons", joinMulti(next), fictional ? "What might keep Jordan or Casey involved?" : "What might keep me involved?")
        }
      />
      {fictional ? null : (
        <SingleChoice
          legend="Does this feel like something you freely chose, or something you learned you 'should' do? (optional)"
          options={["Something I genuinely enjoy or feel curious about", "Something I got good at because it was expected or necessary", "A mix of both", "Not sure yet"]}
          value={readAnswer(answers, lesson.code, "conditioning-check")}
          onChange={(next) => recordAnswer(lesson, "conditioning-check", next, "Does this feel like something you freely chose, or something you learned you 'should' do? (optional)")}
        />
      )}
      <PromptField
        lessonCode={lesson.code}
        lessonTitle={lesson.title}
        index="surprise"
        label="Did anything about those reasons surprise you? (optional)"
        variant="inline"
      />
      <PrivacyNote>Saved to your account and your private journal. Your choices aren’t a score or a label.</PrivacyNote>
    </div>
  );
}

function PartClose({ lesson, answers }) {
  return (
    <div className="space-y-6">
      <Panel tone="note">
        <P>Attention tells part of a story, not the whole thing. The same intensity can serve different purposes in different circumstances.</P>
        <P>
          You can learn more by noticing your reasons, trying different conditions, and paying attention to what changes.
        </P>
      </Panel>
      <EarlierAnswers code={lesson.code} answers={answers} />
      <FinishControl code={lesson.code} answers={answers} />
    </div>
  );
}

/** M1-L2 · Attention is not a passion. */
export default function AttentionLesson({ lesson }) {
  const answers = useAnswers();
  const parts = [
    { id: "compare", short: "Compare", title: "Same activity. Different reasons.", content: <PartCompare lesson={lesson} answers={answers} /> },
    { id: "yours", short: "Your turn", title: "What takes up your attention?", content: <PartYours lesson={lesson} answers={answers} /> },
    { id: "close", short: "Takeaway", title: "Before you go", content: <PartClose lesson={lesson} answers={answers} /> },
  ];
  return <PartFlow lessonCode={lesson.code} parts={parts} storageVersion={2} />;
}
