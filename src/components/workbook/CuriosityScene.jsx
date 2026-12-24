import React, { useState } from "react";
import { MessageCircle } from "lucide-react";

export const SCENES = {
  "repair": {
    "scene": "A drawer keeps sticking even after someone has emptied it. The owner is ready to replace it.",
    "instincts": [
      "Check where it catches",
      "Look at how the runners fit together",
      "Ask the owner when it started"
    ],
    "reflectionNote": "Notice which part of figuring it out appeals to you.",
    "reflectionNotes": [
      "You chose to inspect the symptom.",
      "You chose to understand how parts fit together.",
      "You chose to ask about the history."
    ]
  },
  "design": {
    "scene": "A notice for a neighborhood event is full of useful information, but people keep missing the date. You can change one thing.",
    "instincts": [
      "Make the date stand out",
      "Watch someone read it first",
      "Ask what the organizer most wants people to know"
    ],
    "reflectionNote": "You might be drawn to clarity, how people respond, or understanding the purpose.",
    "reflectionNotes": [
      "You focused on making a detail easier to find.",
      "You focused on how another person interacts with information.",
      "You focused on understanding the purpose of the message."
    ]
  },
  "community": {
    "scene": "A shared noticeboard has requests for help, offers, and events tangled together. Someone wants to make it more useful.",
    "instincts": [
      "Connect two people with matching needs",
      "Rearrange the board",
      "Ask what people wish it included"
    ],
    "reflectionNote": "There are different ways to contribute to the same community.",
    "reflectionNotes": [
      "You looked for a connection between people.",
      "You looked for a clearer arrangement.",
      "You looked for what people need."
    ]
  },
  "nature": {
    "scene": "You notice two plants growing beside each other, but one looks very different. You have a moment to look closer.",
    "instincts": [
      "Compare their leaves",
      "Look for differences in light or water",
      "Find out what species they are"
    ],
    "reflectionNote": "Which part of the mystery would you enjoy following?",
    "reflectionNotes": [
      "You chose to compare details.",
      "You chose to explore the conditions around the plants.",
      "You chose to investigate what the plants are."
    ]
  },
  "sound": {
    "scene": "A familiar sound changes when you move across a room. You have a chance to find out what changed.",
    "instincts": [
      "Listen from different spots",
      "Look for what reflects or absorbs sound",
      "Ask someone else what they hear"
    ],
    "reflectionNote": "Your attention might be on patterns, the environment, or another perspective.",
    "reflectionNotes": [
      "You chose to compare how the sound changes.",
      "You chose to investigate its surroundings.",
      "You chose to compare another person's experience."
    ]
  },
  "making": {
    "scene": "A friend needs something to hold a phone upright and has several ordinary objects nearby. There is no need to buy anything.",
    "instincts": [
      "Try combining two objects",
      "Sketch a few possibilities",
      "Look for an existing object that already works"
    ],
    "reflectionNote": "Which approach is most interesting to you?",
    "reflectionNotes": [
      "You chose to experiment with materials.",
      "You chose to imagine different designs.",
      "You chose to look for a resource that already exists."
    ]
  },
  "behavior": {
    "scene": "Two people get the same feedback; one feels encouraged and the other dismissed. You overhear both reactions.",
    "instincts": [
      "Compare the wording and context",
      "Imagine each person's perspective",
      "Ask what each expected to hear"
    ],
    "reflectionNote": "Different explanations are possible; what would make you curious enough to investigate?",
    "reflectionNotes": [
      "You chose to investigate context.",
      "You chose to consider different perspectives.",
      "You chose to learn about expectations."
    ]
  },
  "food": {
    "scene": "Two people use the same ingredients but get different results. You have a chance to find out why.",
    "instincts": [
      "Compare the method",
      "Ask what each person changed",
      "Look for the effect of one ingredient"
    ],
    "reflectionNote": "You might enjoy the process, the variations, or understanding the result.",
    "reflectionNotes": [
      "You chose to compare processes.",
      "You chose to learn from the people involved.",
      "You chose to isolate one variable."
    ]
  },
  "tech": {
    "scene": "A calendar app keeps showing an event at the wrong local time. Someone wants to understand what happened.",
    "instincts": [
      "Compare the settings",
      "Trace the information through the app",
      "Ask what the person was trying to do"
    ],
    "reflectionNote": "Your reaction gives you something to explore about the way you approach problems.",
    "reflectionNotes": [
      "You chose to check how it is configured.",
      "You chose to trace how information moves.",
      "You chose to understand what the person needs."
    ]
  },
  "stories": {
    "scene": "Two people describe the same strange incident in completely different ways. You could turn it into a short account.",
    "instincts": [
      "Find what both accounts agree on",
      "Imagine how the two viewpoints change the story",
      "Choose the detail that makes it compelling"
    ],
    "reflectionNote": "Notice what attracts you: evidence, perspective, or expression.",
    "reflectionNotes": [
      "You chose to compare evidence.",
      "You chose to explore differing perspectives.",
      "You chose to consider how to communicate the story."
    ]
  },
  "systems": {
    "scene": "A group keeps missing deliveries even though everyone is working hard. The same mix-up happens twice.",
    "instincts": [
      "Trace where information gets lost",
      "Ask each person how the process works",
      "Sketch a simpler sequence"
    ],
    "reflectionNote": "Which aspect of the system makes you want to keep looking?",
    "reflectionNotes": [
      "You chose to trace the flow of information.",
      "You chose to learn from people in the system.",
      "You chose to explore a different structure."
    ]
  },
  "movement": {
    "scene": "You see a simple movement demonstrated three different ways. Each version has a different rhythm and purpose.",
    "instincts": [
      "Notice the differences in timing",
      "Imagine how the movement feels",
      "Explore how changing one element affects the result"
    ],
    "reflectionNote": "You can explore with your eyes, imagination, or comfortable movement.",
    "reflectionNotes": [
      "You chose to compare timing.",
      "You chose to imagine the experience.",
      "You chose to explore variation."
    ]
  },
  "services": {
    "scene": "A neighbor has found three pages about a service but cannot tell which one applies. You have time to help them make sense of it.",
    "instincts": [
      "Check the eligibility details",
      "Make a clear comparison",
      "Ask what they actually need"
    ],
    "reflectionNote": "You might enjoy finding information, making it useful, or understanding another person.",
    "reflectionNotes": [
      "You chose to verify facts.",
      "You chose to clarify information.",
      "You chose to understand someone's needs."
    ]
  },
  "organizing": {
    "scene": "Several people share a folder and keep looking for the same missing document. You can choose one thing to investigate.",
    "instincts": [
      "Follow where the document goes",
      "Try a clearer naming pattern",
      "Ask people how they search"
    ],
    "reflectionNote": "Notice whether the process, the clarity, or helping someone is the interesting part.",
    "reflectionNotes": [
      "You chose to trace a process.",
      "You chose to explore a clearer system.",
      "You chose to learn how people actually use it."
    ]
  },
  "investigating": {
    "scene": "Two explanations are offered for why a familiar object stopped working. Neither has been checked yet.",
    "instincts": [
      "Look for a detail that distinguishes them",
      "Find a reliable explanation",
      "Ask someone what they would check first"
    ],
    "reflectionNote": "What kind of investigation would you want to continue?",
    "reflectionNotes": [
      "You chose to distinguish explanations.",
      "You chose to look for reliable information.",
      "You chose to learn from another person's approach."
    ]
  },
  "own": {
    "scene": "Imagine a moment involving something you've wondered about. You have a chance to see a little more of how it works.",
    "instincts": [
      "Try a small part myself",
      "Watch how someone else approaches it",
      "Ask a question about what interests me"
    ],
    "reflectionNote": "Your choice is a starting point you can change.",
    "reflectionNotes": [
      "You chose to start by doing.",
      "You chose to start by watching.",
      "You chose to start by asking."
    ]
  }
};

export function CuriosityScene({ id, title, scene, instincts, reflectionNote, savedReaction, onReaction }) {
  const example = SCENES[id] || SCENES.own;
  const moment = scene || example.scene;
  const choices = instincts || example.instincts;
  const [localReaction, setLocalReaction] = useState("");
  const reaction = savedReaction ?? localReaction;
  const setReaction = (next) => { if (onReaction) onReaction(next); else setLocalReaction(next); };
  const chat = () => window.dispatchEvent(new CustomEvent("entrepalooza:companion", { detail: {
    intent: "curiosity",
    draft: "Let's explore " + title + " together. Here is the fictional moment: " + moment + (reaction ? "\n\nMy initial reaction: " + reaction : "") + "\n\nHelp me investigate what catches my attention, with a small optional twist if useful."
  }}));
  return (
    <div className="mt-3 space-y-3 rounded-xl bg-secondary/60 p-4">
      <p className="text-[14px] font-semibold text-accent-ink">Imagine this</p>
      <p className="text-[16px] leading-relaxed text-foreground">{moment}</p>
      <p className="text-[15px] font-medium">What would you be drawn to first?</p>
      <div role="group" aria-label="Possible reactions" className="grid gap-2">
        {[...choices, "Something else / still curious"].map(choice => (
          <button key={choice} type="button" aria-pressed={reaction === choice} onClick={() => setReaction(reaction === choice ? "" : choice)}
            className={`min-h-[44px] rounded-lg border p-3 text-left text-[15px] ${reaction === choice ? "border-accent-ink bg-accent-ink text-primary-foreground" : "border-input bg-card hover:bg-muted"}`}>
            {choice}
          </button>
        ))}
      </div>
      {reaction ? <p role="status" className="text-[15px] leading-relaxed">{example.reflectionNotes[choices.indexOf(reaction)] || "Something else caught your attention."} {reflectionNote || example.reflectionNote}</p> : null}
      <button type="button" onClick={chat} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-input bg-card px-4 text-[15px] font-medium hover:bg-muted">
        <MessageCircle className="h-4 w-4" aria-hidden="true" /> Explore in chat
      </button>
    </div>
  );
}
