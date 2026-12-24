import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { USE_SUPABASE } from "@/api/supabaseCompat";
import { ArrowRight, Info } from "lucide-react";
import { STARTING_POINTS } from "@/lib/dashboardDiscovery";
import { createDiscoveryConfirmed } from "@/lib/discoveries";

const primaryButton =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-primary-soft px-5 py-3 text-[15px] font-semibold text-[#352344] transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const quietButton =
  "inline-flex min-h-[44px] items-center justify-center rounded-lg border border-border bg-card px-5 py-3 text-[15px] font-medium text-foreground transition hover:bg-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const textButton =
  "inline-flex min-h-[44px] items-center rounded-md px-1 text-[15px] font-medium text-accent-ink underline underline-offset-2 transition hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const choiceButton =
  "flex min-h-[52px] w-full items-center rounded-xl border border-border bg-card px-4 py-3 text-left text-[16px] leading-snug text-foreground transition hover:bg-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";


const ROUTES = {
  different: {
    title: "I want something different, but I don’t know what.",
    idea: "Wanting change does not mean you have to name your next direction. Sometimes the activity is fine but the conditions around it aren't. Sometimes you need a new experience before you can tell what you enjoy.",
    heading: "Explore three different kinds of change",
    cards: [
      { title: "Same activity, different conditions", story: "Sam enjoys cooking for friends but dreads cooking under a deadline. A relaxed afternoon and a busy shift involve the same skill, yet feel very different.", point: "Changing the conditions can change the experience. You might want more freedom, less pressure, or a different pace.", lesson:"M3-L1", lessonTitle:"Understand the setup around a task" },
      { title: "A new source of curiosity", story: "Jo never considered repair work until watching someone fix a bicycle. Learning why the brakes worked was more interesting than expected.", point: "Interests can develop through exposure. You do not need to identify one before trying something unfamiliar.", lesson:"M1-L1", lessonTitle:"Notice what draws your attention" },
      { title: "Different people, different possibilities", story: "Alex thought they disliked creative work. In a small group where unfinished ideas were taken seriously, they found themselves wanting to contribute.", point: "Access, encouragement and respectful relationships can affect what you are willing to explore. A different environment can open a new possibility without defining who you are.", lesson:"M3-L1", lessonTitle:"Understand the setup around a task" },
    ],
  },
  attention: {
    title: "Something keeps catching my attention.",
    idea: "Attention is a clue, but it can come from curiosity, a responsibility, a frustrating problem or enjoyment. Comparing the reason you return to something is more useful than immediately calling it a passion.",
    heading: "What can attention tell us?",
    cards: [
      {title:"The process",story:"Maya watches people restore old radios because she wants to understand how the circuits work.",point:"Enjoying the process of figuring something out may point to curiosity about a skill or subject.",lesson:"M1-L2",lessonTitle:"Attention is not a passion"},
      {title:"The problem",story:"Lee keeps researching ways to make public spaces easier to navigate after seeing someone struggle.",point:"An interest may begin with concern about a real need. Understanding the need is useful even before you choose how to help.",lesson:"M2-L1",lessonTitle:"Learn Through One Small Try"},
      {title:"The conditions",story:"Taylor enjoys drawing when there is room to experiment, but not when someone is grading the result.",point:"What makes an interest enjoyable may be the autonomy, environment or pace. That is worth distinguishing from the activity.",lesson:"M3-L1",lessonTitle:"Understand the setup around a task"}
    ],
  },
  looking: {
    title: "I’m just looking around.",
    idea: "Sometimes curiosity starts with encountering a surprising idea. Explore something new simply because it catches your attention.",
    heading: "Choose an idea to explore",
    cards: [
      {title:"Why do some activities make time disappear?",story:"Two people work on puzzles for an hour. One is pleasantly absorbed; the other feels unable to stop until it is perfect.",point:"Absorption alone does not prove harmonious passion. How freely we choose an activity, and how it fits into the rest of life, matter too.",lesson:"M5-L1",lessonTitle:"Listen before you tune"},
      {title:"Can one experience change an assumption?",story:"A person who thinks they are bad at explaining things helps a neighbor understand a tricky instruction.",point:"A specific experience is evidence worth considering against a broad identity judgment. It may complicate a label without defining you.",lesson:"M4-L1",lessonTitle:"Separate what happened from what it means"},
      {title:"How do ideas become useful?",story:"Someone notices a confusing sign, sketches a clearer version, and asks another person if it makes the directions easier.",point:"Entrepreneurial thinking can start with a simple observation and a test of whether an idea helps somebody.",lesson:"M2-L1",lessonTitle:"Learn Through One Small Try"}
    ],
  },
};

export default function DiscoveryStart({ onSkip, headingLevel = "h2" }) {
  const location=useLocation();
  const navigate=useNavigate();
  const selectedRoute=new URLSearchParams(location.search).get("explore");
  const routeId=location.pathname==="/" && Object.hasOwn(ROUTES,selectedRoute) ? selectedRoute : null;
  const [chosen,setChosen] = useState(null);
  const [note,setNote] = useState("");
  const [saving,setSaving] = useState(false);
  const [status,setStatus] = useState("");
  const [saved,setSaved] = useState(false);
  const {isAuthenticated}=useAuth();
  const canUseCompanion=USE_SUPABASE && isAuthenticated;
  const headingRef=useRef(null);
  const Heading=headingLevel;
  const state={stage: routeId ? "independent" : "welcome"};
  const route=ROUTES[routeId];
  useEffect(()=>{setChosen(null);setNote("");setStatus("");setSaved(false);if(routeId){window.dispatchEvent(new CustomEvent("entrepalooza:companion",{detail:{intent:"close"}}));headingRef.current?.focus();window.scrollTo({top:0,behavior:"instant"});}},[routeId]);
  const openRoute=id=>navigate("/?explore="+encodeURIComponent(id));
  const back=()=>navigate("/");
  const save=async()=>{
    if(!note.trim()||saving||saved)return;
    setSaving(true);setStatus("");
    try{
      const result=await createDiscoveryConfirmed({ title:"Independent discovery",body:note.trim(),source:{kind:"independent_discovery",label:route.title,lesson_code:chosen?.lesson||"",lesson_title:chosen?.lessonTitle||""}});
      if(!result?.id)throw Error("No confirmation");
      setSaved(true);setStatus("Saved to your Discovery Record.");
    }catch{setStatus("That did not save. Your note is still here.");}
    finally{setSaving(false);}
  };
  return (
    <section
      aria-labelledby="discovery-heading"
      className="discovery-surface relative min-w-0 overflow-hidden rounded-2xl border border-border px-5 py-7 text-foreground sm:px-8 sm:py-9"
    >

      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-primary-soft" />
      {state.stage === "welcome" ? (
        <>
          <div className="discovery-heading-panel">
          <p className="discovery-eyebrow text-sm font-semibold tracking-wide text-accent-ink">Discovery · Entrepalooza</p>
          <Heading
            id="discovery-heading"
            ref={headingRef}
            tabIndex={-1}
            className="mt-3 max-w-[26ch] text-[clamp(1.9rem,1.35rem+2.4vw,2.9rem)] leading-[1.1] text-foreground outline-none"
          >
            Let’s discover something together.
          </Heading>
          <p className="mt-3 max-w-[62ch] text-[17px] leading-relaxed text-muted-foreground">
            Discover what matters to you, what you enjoy, and what you want to build. Your interests, experiences, and abilities are starting points for a life that feels more like yours.
          </p>
          <p className="mt-2 max-w-[62ch] text-[15px] leading-relaxed text-muted-foreground">You can start with curiosity, learn through experience, and find your own direction. You don’t have to know what that direction is today.</p>
          </div>
          <div className="discovery-options mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-card p-4 text-foreground space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">Talk it through</p>
              <h3 className="text-lg font-semibold">Explore an idea</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">Bring a question, an interest, or a thought you can’t quite put into words. Discover new perspectives in conversation.</p>
              {canUseCompanion ? <button type="button" className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-primary-soft px-4 py-2 text-sm font-semibold text-[#352344]" onClick={() => window.dispatchEvent(new CustomEvent("entrepalooza:companion", { detail: { intent: "open" } }))}>Open Discovery Companion <ArrowRight className="h-4 w-4" /></button> : <p className="text-sm font-medium">AI conversation is currently unavailable.</p>}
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

          <div className="mt-3 flex min-w-0 w-full flex-col gap-3 rounded-xl border border-border bg-card p-4 text-foreground sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-accent-ink">Inspectable Clues</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Not sure where to start? Spend 60 seconds poking at a real-world puzzle—no lesson required.</p>
            </div>
            <Link to="/curiosity" className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 self-start rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-secondary sm:self-center">Inspect a clue <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </div>

          <details className="mt-5 rounded-xl border border-border p-4">
            <summary className="cursor-pointer text-[15px] font-semibold">Prefer to explore independently?</summary>
            <ul className="mt-3 grid gap-3">
              {STARTING_POINTS.map((point) => (
                <li key={point.id}>
                  <button type="button" className={choiceButton} onClick={() => openRoute(point.id)}>
                    {point.label}
                  </button>
                </li>
              ))}
            </ul>
          </details>
        </>
      ) : null}


      {route && <div className="space-y-5">
        <button type="button" onClick={back} className={textButton} disabled={saving}>← Back to Discovery</button>
        <Heading id="discovery-heading" ref={headingRef} tabIndex={-1} className="text-[clamp(1.5rem,1.2rem+1.4vw,2.1rem)] outline-none">{route.title}</Heading>
        <p className="max-w-[65ch] text-[17px] leading-relaxed">{route.idea}</p>
        <section aria-label={route.heading} className="space-y-3">
          <h3 className="text-xl font-semibold">{route.heading}</h3>
          <p className="text-sm text-muted-foreground">Choose any example to see what it illustrates. No personal answer required.</p>
          {route.cards.map(card=><details key={card.title} className="rounded-xl bg-card text-foreground p-4" onToggle={e=>{if(e.currentTarget.open && !saving && !saved)setChosen(card);}}>
            <summary className="cursor-pointer font-semibold text-[16px]">{card.title}</summary>
            <div className="mt-3 space-y-3 text-[15px] leading-relaxed">
              <p><strong>Example:</strong> {card.story}</p>
              <p><strong>What this shows:</strong> {card.point}</p>
              <Link to={"/lesson/"+card.lesson} className="inline-block text-sm font-medium underline">Explore the related lesson: {card.lessonTitle} →</Link>
            </div>
          </details>)}
        </section>
        <details className="rounded-xl border border-border p-4">
          <summary className="cursor-pointer font-semibold">Keep something I learned (optional)</summary>
          <p className="mt-2 text-sm">A thought, a connection, or an idea you want to revisit.</p>
          <textarea aria-label="Your optional discovery note" className="mt-2 w-full rounded-lg bg-card p-3 text-foreground" rows={3} maxLength={1500} value={note} disabled={saving||saved} onChange={e=>setNote(e.target.value)} />
          <button type="button" className={primaryButton+" mt-3 disabled:opacity-50"} disabled={!note.trim()||saving||saved} onClick={save}>{saving?"Saving…":saved?"Saved":"Keep in Discovery Record"}</button>
          {status&&<p role="status" className="mt-2 text-sm">{status} {saved&&<Link to="/record" className="underline">Open record</Link>}</p>}
        </details>
        <div className="flex flex-wrap gap-3">
          <Link to="/workbook" className={quietButton}>Browse workbook</Link>
          <button type="button" onClick={back} disabled={saving} className={quietButton}>Explore another direction</button>
        </div>
      </div>}
      {state.stage === "welcome" && (<>
      <section className="mt-7 space-y-3 border-t border-border pt-5" aria-label="Explore your beliefs and identity">
        <h3 className="text-[21px] font-semibold">Explore a topic</h3>
        <p className="max-w-[60ch] text-[16px] leading-relaxed">Start with an idea, see an example, or bring it into a conversation.</p>
        {[
          {
            title: "Who am I beneath the expectations?",
            concept: "The roles and labels we inherit can influence what we believe we're capable of. Identity can also develop through new experiences and the choices we make.",
            example: "A person who was always called quiet discovers they love explaining complex ideas to someone who genuinely wants to listen. Their interests and abilities may depend on the environment as much as on a label.",
            draft: "Teach me how expectations, roles and experiences shape self-concept. Give me a concrete example and help me explore how to distinguish a label from evidence about myself.",
            code: "M4-L1", lesson: "Separate what happened from what it means"
          },
          {
            title: "When passion feels like freedom",
            concept: "Harmonious passion is engagement you freely choose and can sustain alongside other parts of life. Obsessive passion can involve pressure, conflict, or difficulty stepping away. The same interest can be experienced differently.",
            example: "Two people love restoring cars. One enjoys the work and can stop for dinner with family; the other feels compelled to finish even when exhausted. The activity alone doesn't tell us which relationship to it is healthier.",
            draft: "Show me what distinguishes harmonious and obsessive passion using an example, and help me explore what makes an interest sustainable.",
            code: "M5-L1", lesson: "Listen before you tune"
          },
          {
            title: "Finding people who get it",
            concept: "Shared curiosity can open a relationship. Belonging also depends on trust, fair treatment, respect and the freedom to disagree; it doesn't require everyone to think alike.",
            example: "Two people join a repair group because they enjoy fixing things. One cares about reducing waste; the other loves the technical challenge. Different interests and perspectives can strengthen their connection.",
            draft: "Teach me how shared interests can lead to meaningful connections and how to recognize a community that respects individuality. Explore a concrete example with me.",
            code: "", lesson: ""
          },
          {
            title: "Turning curiosity into opportunity",
            concept: "Entrepreneurship starts with noticing a need, understanding who experiences it, and finding a way to create value. The skills transfer to work, education, projects and everyday life.",
            example: "Someone notices neighbors struggling to repair broken appliances. Before building a business, they could learn what people need, test a simple repair guide and see whether it helps.",
            draft: "Teach me how a curiosity or observed problem can become an ethical entrepreneurial opportunity. Show me a concrete example and help me explore what could make a difference.",
            code: "M2-L1", lesson: "Learn Through One Small Try"
          }
        ].map(topic => <details key={topic.title} className="rounded-xl border border-border bg-card p-4">
          <summary className="cursor-pointer font-semibold text-[17px]">{topic.title}</summary>
          <div className="mt-3 space-y-3 text-[15px] leading-relaxed">
            <p>{topic.concept}</p>
            <p><strong>See it:</strong> {topic.example}</p>
            <div className="flex flex-wrap items-center gap-3">
              {canUseCompanion && <button type="button" className={quietButton} onClick={() => window.dispatchEvent(new CustomEvent("entrepalooza:companion", { detail: { intent: "curiosity", draft: topic.draft } }))}>Explore with the Companion</button>}
              {topic.code && <Link className={textButton} to={"/lesson/" + topic.code}>Related lesson: {topic.lesson}</Link>}
            </div>
          </div>
        </details>)}
        <details className="rounded-xl border border-border bg-card p-4">
          <summary className="cursor-pointer font-semibold text-[17px]">When a setback becomes a shame script</summary>
          <div className="mt-3 space-y-3 text-[15px] leading-relaxed">
            <p>A shame script is a story that turns something that happened into a judgment about who you are. A setback can suddenly feel like proof that you should stop trying.</p>
            <p><strong>See it:</strong> Imagine you miss a deadline. “I missed the deadline” describes an event. “I never follow through; why even bother?” turns that event into an identity. You can take responsibility for the missed deadline without accepting the larger verdict.</p>
            <p><strong>Try it:</strong> Use the example or another ordinary situation. Separate four things: what actually happened; what the story says about the person; what other explanations fit the evidence; and one thing the person could choose to do next. You can think it through privately.</p>
            <p><strong>Notice:</strong> Does a more precise description change what seems possible? What responsibility remains, even when the identity judgment is removed?</p>
            {canUseCompanion && <button type="button" className={quietButton} onClick={() => window.dispatchEvent(new CustomEvent("entrepalooza:companion", { detail: { intent: "shame" } }))}>Explore with the Companion</button>}
          </div>
        </details>
        <details className="rounded-xl border border-border bg-card p-4">
          <summary className="cursor-pointer font-semibold text-[17px]">What do I actually believe?</summary>
          <div className="mt-3 space-y-3 text-[15px] leading-relaxed">
            <p>Ethics often describe our beliefs about right and wrong. Ethical reasoning asks how we put those beliefs into practice, particularly when important principles pull us in different directions.</p>
            <p><strong>See it:</strong> A friend asks for your honest opinion on a project they are proud of. You see a serious flaw. Honesty, kindness and loyalty all matter, but how you act on them may differ.</p>
            <p><strong>Try it:</strong> Think of two possible responses. What would each protect? What might each cost? Where did your own view come from, and would you apply that same principle if the roles were reversed?</p>
            <p><strong>Notice:</strong> Someone else may give a different answer for a thoughtful reason. Listen for the principle behind it, and consider what would change your mind. You can disagree and still belong.</p>
            {canUseCompanion && <button type="button" className={quietButton} onClick={() => window.dispatchEvent(new CustomEvent("entrepalooza:companion", { detail: { intent: "ethics" } }))}>Explore with the Companion</button>}
          </div>
        </details>
      </section>


      <div className="mt-6 space-y-3 border-t border-border pt-4">
        <p className="flex items-start gap-2 text-[14px] leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Independent notes stay private unless you choose to share them. The Companion keeps its chat history in this browser; you choose what to keep in your Discovery Record.</span>
        </p>
      </div></>)}
    </section>
  );
}
