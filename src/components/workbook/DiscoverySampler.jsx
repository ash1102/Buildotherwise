import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { createDiscoveryConfirmed } from "@/lib/discoveries";
import { CuriosityScene } from "./CuriosityScene";
import { useAnswers, answerKey, setAnswer } from "@/lib/workbook";
import { useStore } from "@/lib/store";
import { ASK_QUESTIONS, NEEDS, NEED_LABEL, NO_CONTACTS, WAY_KINDS, missingNeeds, waysFor } from "@/lib/discoveryWays";

export const OPTIONS = [
  {
    "id": "repair",
    "title": "Investigate a problem",
    "field": "Figuring out why things break",
    "fact": "A drawer keeps sticking even after someone has emptied it. The owner is ready to replace it.",
    "task": "Observe a small everyday object that sticks or wobbles. Compare where it moves freely and where it catches; no disassembly needed.",
    "theme": "Figuring out why things break",
    "scene": "A drawer keeps sticking even after someone has emptied it. The owner is ready to replace it.",
    "instincts": [
      "Check where it catches",
      "Look at how the runners fit together",
      "Ask the owner when it started"
    ],
    "reflectionNote": "Notice which part of figuring it out appeals to you."
  },
  {
    "id": "design",
    "title": "Make information easier to understand",
    "field": "Making information clear",
    "fact": "A notice for a neighborhood event is full of useful information, but people keep missing the date. You can change one thing.",
    "task": "Look at a notice or label nearby. Imagine a single change that makes its main message easier to spot.",
    "theme": "Making information clear",
    "scene": "A notice for a neighborhood event is full of useful information, but people keep missing the date. You can change one thing.",
    "instincts": [
      "Make the date stand out",
      "Watch someone read it first",
      "Ask what the organizer most wants people to know"
    ],
    "reflectionNote": "You might be drawn to clarity, how people respond, or understanding the purpose."
  },
  {
    "id": "services",
    "title": "Help people find practical support",
    "field": "Making support easier to find",
    "fact": "A neighbor has found three pages about a service but cannot tell which one applies. You have time to help them make sense of it.",
    "task": "Look at a public service description and see whether the first step is easy to find.",
    "theme": "Making support easier to find",
    "scene": "A neighbor has found three pages about a service but cannot tell which one applies. You have time to help them make sense of it.",
    "instincts": [
      "Check the eligibility details",
      "Make a clear comparison",
      "Ask what they actually need"
    ],
    "reflectionNote": "You might enjoy finding information, making it useful, or understanding another person."
  },
  {
    "id": "making",
    "title": "Make or sketch something",
    "field": "Making something",
    "fact": "A friend needs something to hold a phone upright and has several ordinary objects nearby. There is no need to buy anything.",
    "task": "Look at an everyday object and imagine a second use for it; sketch it if you like.",
    "materials": "Paper and pencil, or an existing drawing tool.",
    "access": "No purchase or specialist equipment needed. Watching shows you someone else’s process; drawing gives you information about your own experience.",
    "theme": "Making something",
    "scene": "A friend needs something to hold a phone upright and has several ordinary objects nearby. There is no need to buy anything.",
    "instincts": [
      "Try combining two objects",
      "Sketch a few possibilities",
      "Look for an existing object that already works"
    ],
    "reflectionNote": "Which approach is most interesting to you?"
  },
  {
    "id": "music",
    "title": "Explore rhythm or sound",
    "field": "Listening for patterns",
    "fact": "A familiar sound changes when you move across a room. You have a chance to find out what changed.",
    "task": "Listen to sounds around you and notice a pattern or a change in sound from one spot to another.",
    "materials": "A recording you can already access, or your voice and a surface you can tap.",
    "access": "No instrument or public performance required. Choose a volume and setting that work for you and others.",
    "theme": "Listening for patterns",
    "scene": "A familiar sound changes when you move across a room. You have a chance to find out what changed.",
    "instincts": [
      "Listen from different spots",
      "Look for what reflects or absorbs sound",
      "Ask someone else what they hear"
    ],
    "reflectionNote": "Your attention might be on patterns, the environment, or another perspective."
  },
  {
    "id": "nature",
    "title": "Look closely at something living",
    "field": "Looking closely at nature",
    "fact": "You notice two plants growing beside each other, but one looks very different. You have a moment to look closer.",
    "task": "Compare two leaves or two details in a nature image. See what stands out.",
    "materials": "A view of a plant, a real image or recording, and optional paper or notes.",
    "access": "No travel or collecting required. A photograph offers different information from observing something directly.",
    "theme": "Looking closely at nature",
    "scene": "You notice two plants growing beside each other, but one looks very different. You have a moment to look closer.",
    "instincts": [
      "Compare their leaves",
      "Look for differences in light or water",
      "Find out what species they are"
    ],
    "reflectionNote": "Which part of the mystery would you enjoy following?"
  },
  {
    "id": "organizing",
    "title": "Make a small space easier to use",
    "field": "Making things easier to find",
    "fact": "A small kitchen counter is crowded every morning: the coffee mugs are hard to reach, and the keys keep getting lost. You have five minutes to make the space easier to use without buying anything.",
    "task": "Find two objects or files you use together. See if a different arrangement would make them easier to find.",
    "materials": "A small collection of your own objects or files.",
    "access": "No storage products needed. You can sketch a possible arrangement rather than move anything.",
    "theme": "Making things easier to find",
    "scene": "A small kitchen counter is crowded every morning: the coffee mugs are hard to reach, and the keys keep getting lost. You have five minutes to make the space easier to use without buying anything.",
    "instincts": [
      "Watch how someone uses the counter",
      "Move the everyday items within easy reach",
      "Ask what keeps getting in the way"
    ],
    "reflectionNote": "Notice whether the process, the clarity, or helping someone is the interesting part."
  },
  {
    "id": "community",
    "title": "Explore something happening around you",
    "field": "Connecting people",
    "fact": "A shared noticeboard has requests for help, offers, and events tangled together. Someone wants to make it more useful.",
    "task": "Look at a community notice and see who might benefit or what is missing.",
    "materials": "A public notice or information page, or a conversation with someone involved.",
    "access": "Check availability, cost, timing, and access before planning a visit. Reading about a group does not establish that you attended it.",
    "theme": "Connecting people",
    "scene": "A shared noticeboard has requests for help, offers, and events tangled together. Someone wants to make it more useful.",
    "instincts": [
      "Connect two people with matching needs",
      "Rearrange the board",
      "Ask what people wish it included"
    ],
    "reflectionNote": "There are different ways to contribute to the same community."
  },
  {
    "id": "investigating",
    "title": "Investigate an everyday question",
    "field": "Following a mystery",
    "fact": "Two explanations are offered for why a familiar object stopped working. Neither has been checked yet.",
    "task": "Pick a safe everyday mystery and look for one clue that could distinguish two explanations.",
    "materials": "An everyday object or process, and an available guide or person if needed.",
    "access": "No disassembly or repair required. You can investigate through observation, reading, or conversation.",
    "theme": "Following a mystery",
    "scene": "Two explanations are offered for why a familiar object stopped working. Neither has been checked yet.",
    "instincts": [
      "Look for a detail that distinguishes them",
      "Find a reliable explanation",
      "Ask someone what they would check first"
    ],
    "reflectionNote": "What kind of investigation would you want to continue?"
  },
  {
    "id": "own",
    "title": "Something of my own",
    "field": "Following your own curiosity",
    "fact": "Imagine a moment involving something you've wondered about. You have a chance to see a little more of how it works.",
    "task": "Try a tiny part of what interests you, observe it, or ask a question when you feel like it.",
    "theme": "Following your own curiosity",
    "scene": "Imagine a moment involving something you've wondered about. You have a chance to see a little more of how it works.",
    "instincts": [
      "Try a small part myself",
      "Watch how someone else approaches it",
      "Ask a question about what interests me"
    ],
    "reflectionNote": "Your choice is a starting point you can change."
  }
];

/** Saved answer slots for this activity. */
export const CARD_SLOT = 20;
export const WAY_SLOT = 21;
/** What someone doesn't have this week stays on this device only. */
const UNAVAILABLE_KEY = "module2Unavailable";

function readable(value) {
  try { const parsed = JSON.parse(value); return typeof parsed === "string" ? parsed : String(value || ""); }
  catch { return String(value || ""); }
}

/** The questions and places to find someone, for the Ask way. */
export function AskHelp() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-md bg-secondary p-3">
        <p className="text-[14px] font-medium text-foreground">Questions that work for almost anything</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-[14px] text-foreground">
          {ASK_QUESTIONS.map((question) => <li key={question}>{question}</li>)}
        </ul>
      </div>
      <div className="rounded-md bg-secondary p-3">
        <p className="text-[14px] font-medium text-foreground">If you don’t know anyone to ask</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-[14px] text-foreground">
          {NO_CONTACTS.map((place) => <li key={place}>{place}</li>)}
        </ul>
        <p className="mt-2 text-[13px] text-muted-foreground">Share only what you want to. You don’t have to explain why you’re asking.</p>
      </div>
    </div>
  );
}

/** One way in: what to do, what it needs, and whether that fits this week. */
function WayButton({ kind, way, active, missing, onChoose }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onChoose}
      className={`flex h-full flex-col rounded-lg border p-3 text-left transition ${
        active ? "border-accent-ink bg-secondary" : "border-border bg-card hover:bg-secondary"
      } ${missing.length && !active ? "opacity-70" : ""}`}
    >
      <span className="text-[15px] font-semibold text-foreground">{kind.label}</span>
      <span className="mt-1 text-[14.5px] leading-relaxed text-foreground">{way.text}</span>
      {way.note ? <span className="mt-1 text-[13px] text-muted-foreground">{way.note}</span> : null}
      <span className="mt-2 flex flex-wrap gap-1.5 text-[12px]">
        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-foreground">Free</span>
        {way.needs.length ? (
          way.needs.map((need) => (
            <span
              key={need}
              className={`rounded-full px-2 py-0.5 ${missing.includes(need) ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"}`}
            >
              Needs {NEED_LABEL[need].toLowerCase()}
            </span>
          ))
        ) : (
          <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">Nothing extra needed</span>
        )}
      </span>
      {missing.length ? (
        <span className="mt-1 text-[12.5px] text-muted-foreground">You said you don’t have this right now. Another way may fit better, or pick it anyway.</span>
      ) : null}
    </button>
  );
}

export default function DiscoverySampler({ route = "" }) {
  const answers = useAnswers();
  const saved = (answers || {})[answerKey("M2-L1", CARD_SLOT)];
  const savedWay = (answers || {})[answerKey("M2-L1", WAY_SLOT)] || "";
  const [selected, setSelected] = useState(() => saved || null);
  const [unavailable, setUnavailable] = useStore(UNAVAILABLE_KEY, []);
  const following = /already curious/i.test(String(route || ""));
  const shownId = selected || (following ? "own" : null);
  const current = OPTIONS.find((option) => option.id === shownId);
  const ways = current ? waysFor(current.id) : null;
  const ownWords = readable((answers || {})[answerKey("M2-L1", 0)]).trim() || readable((answers || {})[answerKey("BRIDGE-1-2", 0)]).trim();

  const choose = (id) => {
    setSelected(id);
    if (saved && saved !== id) setAnswer("M2-L1", WAY_SLOT, "");
    setAnswer("M2-L1", CARD_SLOT, id);
  };
  const chooseWay = (id) => {
    if (current && current.id !== saved) choose(current.id);
    setAnswer("M2-L1", WAY_SLOT, saved === current?.id && savedWay === id ? "" : id);
  };
  const toggleNeed = (id) => setUnavailable((list) => {
    const current = Array.isArray(list) ? list : [];
    return current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
  });

  const ordered = [OPTIONS.find((option) => option.id === "own"), ...OPTIONS.filter((option) => option.id !== "own")];

  return (
    <section aria-label="Explore real possibilities" className="space-y-5 rounded-xl border border-border bg-card p-4 sm:p-6">
      <div>
        <h3 className="text-[20px] font-semibold text-foreground">What catches your curiosity?</h3>
        <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">
          Step into a little moment or follow a curiosity of your own. See what you naturally want to do.
        </p>
      </div>

      <details className="rounded-lg border border-border p-3" open={Array.isArray(unavailable) && unavailable.length > 0}>
        <summary className="cursor-pointer text-[15px] font-medium text-foreground">
          Anything you don’t have this week? (optional)
        </summary>
        <p className="mt-2 text-[14px] text-muted-foreground">
          Tick anything that isn’t available to you right now. Ways that need it get marked, so you can pick one that fits.
          This stays on this device and isn’t shared.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {NEEDS.map((need) => {
            const off = Array.isArray(unavailable) && unavailable.includes(need.id);
            return (
              <button
                key={need.id}
                type="button"
                aria-pressed={off}
                onClick={() => toggleNeed(need.id)}
                className={`rounded-md border px-3 py-1.5 text-[14px] transition ${off ? "border-accent-ink bg-accent-ink text-primary-foreground" : "border-input bg-card text-foreground hover:bg-secondary"}`}
              >
                {off ? `No ${need.label.charAt(0).toLowerCase()}${need.label.slice(1)}` : need.label}
              </button>
            );
          })}
        </div>
      </details>

      <div className="grid gap-2 sm:grid-cols-3" role="group" aria-label="Pick a possibility">
        {ordered.map((option) => (
          <button key={option.id} type="button" aria-pressed={shownId === option.id}
            onClick={() => choose(option.id)}
            className={`rounded-lg border p-3 text-left text-[15px] font-medium transition ${shownId === option.id ? "border-accent-ink bg-secondary text-foreground" : "border-border bg-card text-foreground hover:bg-secondary"}`}>
            {option.title}
          </button>
        ))}
      </div>

      {current ? (
        <div className="space-y-4 rounded-lg border border-border p-4">
          <div>
            <p className="text-[13px] font-medium uppercase tracking-wide text-muted-foreground">{current.theme}</p>
            {current.id === "own" ? (
              ownWords ? (
                <p className="mt-2 text-[16px] leading-relaxed text-foreground">You wrote: <strong>{ownWords}</strong></p>
              ) : (
                <p className="mt-2 text-[16px] leading-relaxed text-foreground">Use what you noticed in Module 1, or anything you’re curious about. Write it in the first box below.</p>
              )
            ) : (
              null
            )}
          </div>
          <CuriosityScene source="sampler" key={current.id} id={current.id === "music" ? "sound" : current.id} title={current.title} scene={current.scene} instincts={current.instincts} reflectionNote={current.reflectionNote} />

          <div>
            <p className="text-[16px] font-medium text-foreground">How will you get close to it?</p>
            <p className="mt-1 text-[14px] text-muted-foreground">Pick the one that fits your week. You can change it later. Each gives you real information.</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2" role="group" aria-label="Ways in">
              {WAY_KINDS.map((kind) => (
                <WayButton
                  key={kind.id}
                  kind={kind}
                  way={ways[kind.id]}
                  active={savedWay === kind.id && saved === current.id}
                  missing={missingNeeds(ways[kind.id], unavailable)}
                  onChoose={() => chooseWay(kind.id)}
                />
              ))}
            </div>
          </div>

          {savedWay === "ask" && saved === current.id ? <AskHelp /> : null}
          {savedWay === "notYet" && saved === current.id ? (
            <p className="rounded-md bg-secondary p-3 text-[15px] leading-relaxed text-foreground">
              Not being able to get to something yet is a real result. It tells you about conditions, not about you. In the next
              step you’ll note what’s in the way and the smallest version that doesn’t need it.
            </p>
          ) : null}

        </div>
      ) : (
        <p className="text-[15px] text-muted-foreground">Pick a starting point, or write your own possibility in the boxes below.</p>
      )}
      <p className="text-[15px] text-muted-foreground">You don’t have to finish this, be good at it, or turn it into a career. Just notice what catches your attention.</p>
    </section>
  );
}

/** A repeatable micro-scene that never changes Module 1 or Module 2 answers. */
export function QuickCuriosityScene() {
  const {isAuthenticated}=useAuth();
  const scenes=OPTIONS.filter(x=>x.id!=="own");
  const [quick,setQuick]=useStore("curiosityQuickRound",{index:0,round:0});
  const index=Number.isInteger(quick?.index)&&quick.index>=0&&quick.index<scenes.length?quick.index:0;
  const round=Number(quick?.round)||0;
  const [shown,setShown]=useState(null);
  const [reaction,setReaction]=useState("");
  const [note,setNote]=useState("");
  const [status,setStatus]=useState("");
  const [busy,setBusy]=useState(false);
  const current=scenes[index];
  const changeScene=i=>{setQuick(old=>({index:i,round:(Number(old?.round)||0)+1}));setShown(null);setReaction("");setNote("");setStatus("");};
  async function save() {
    if(!shown||busy||status==="Saved to your Discovery Record."||(!reaction&&!note.trim()))return;
    setBusy(true);setStatus("");
    try{
      await createDiscoveryConfirmed({title:current.title,body:note.trim()||"In this imagined situation, I was drawn to: "+reaction,context:{happened:"Fictional curiosity scene: "+(shown?.scene||current.scene),meaning:"My selected reaction: "+(reaction||"Not selected")},source:{type:"curiosity_scene",label:"60-second curiosity scene",scene_id:current.id,scene_round:round}});
      setStatus("Saved to your Discovery Record.");
    }catch{setStatus("Couldn't save yet. Your words are still here; try again.");}
    finally{setBusy(false);}
  }
  return <section className="mx-auto max-w-xl min-w-0 space-y-4">
    <Link to="/" className="text-accent-ink underline text-sm">Back to Discovery</Link>
    <h1 className="font-heading text-3xl">60-second curiosity scene</h1>
    <p className="text-muted-foreground">Pick a moment, see what draws you in, and keep anything you want to explore. Try another whenever you like.</p>
    <label className="block text-sm font-medium">Choose a scene<select className="mt-1 block w-full min-w-0 rounded-lg border bg-card p-3 text-[16px]" value={index} disabled={busy} onChange={e=>changeScene(Number(e.target.value))}>{scenes.map((scene,i)=><option key={scene.id} value={i}>{scene.title}</option>)}</select></label>
    <CuriosityScene source="quick" round={round} onScene={value=>{setShown(value);if(typeof value?.reaction==="string")setReaction(value.reaction);}} key={current.id+":"+round} id={current.id==="music"?"sound":current.id} title={current.title} scene={current.scene} instincts={current.instincts} reflectionNote={current.reflectionNote} savedReaction={reaction} onReaction={value=>{setReaction(value);setStatus("");}} />
    <details className="rounded-lg border p-3"><summary className="cursor-pointer font-medium">+ Add an optional note</summary><textarea aria-label="What caught your attention?" className="mt-2 w-full rounded border bg-card p-3 text-[16px]" rows={3} value={note} onChange={e=>{setNote(e.target.value);setStatus("");}} placeholder="What would you like to explore?" /></details>
    <div className="flex flex-wrap gap-2">
      {isAuthenticated?<button type="button" onClick={save} disabled={!shown||busy||(!reaction&&!note.trim())||status==="Saved to your Discovery Record."} className="min-h-[44px] rounded-lg bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50">{busy?"Saving…":"Keep this discovery"}</button>:<Link to="/login?returnTo=%2Fcuriosity" className="min-h-[44px] rounded-lg bg-primary px-4 py-2 text-primary-foreground">Sign in to keep discoveries</Link>}
      <button type="button" disabled={busy} onClick={()=>changeScene((index+1)%scenes.length)} className="min-h-[44px] rounded-lg border px-4 py-2">Try another scene</button>
      <button type="button" disabled={busy} onClick={()=>changeScene(index)} className="min-h-[44px] rounded-lg border px-4 py-2">Another in this topic</button>
    </div>
    {status?<p role="status" className="text-sm">{status}</p>:null}
    {isAuthenticated?<Link to="/record" className="text-sm text-accent-ink underline">Open my Discovery Record</Link>:null}
  </section>;
}
