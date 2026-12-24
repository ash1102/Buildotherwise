import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { supabase, USE_SUPABASE } from "@/api/supabaseCompat";
import { Button } from "@/components/ui/button";
import { createSpeechSession } from "@/lib/speechSession";
import { useRef } from "react";
import { useWorkbookGate } from "@/components/WorkbookGate";
import { useStore } from "@/lib/store";
import { createDiscoveryConfirmed } from "@/lib/discoveries";

const TOUR = [
{title:"Workbook modules",path:"/workbook",detail:"Explore activities at your own pace. Modules 1–5 are open."},
{title:"Journal",path:"/journal",detail:"Your notes and reflections."},
{title:"Life Map",path:"/map",detail:"An optional way to notice connections."},
{title:"Discovery Record",path:"/record",detail:"Discoveries you choose to keep."},
{title:"Resources",path:"/program-library",detail:"Explore program materials."},
{title:"Tribe Threads",path:"/tribe-threads",detail:"Meet other participants, ask a question or share an idea."},
{title:"My profile",path:"/account",detail:"Choose what you want to share with the community."}
];
const SECTION_INTROS = {
  "/": "This is Discovery, a place to explore ideas and interests in conversation.",
  "/workbook": "Here are your workbook modules. Choose a topic, continue a lesson, or revisit something you learned.",
  "/journal": "This is your Journal. It's a private space to write down thoughts or observations as you go. You can use it however you like; nothing needs to become a formal discovery.",
  "/map": "This is your Life Map. It's an optional way to see connections among experiences, interests, and possibilities. It isn't a test or a fixed picture of who you are.",
  "/record": "Welcome to your Discovery Record. Workbook answers stay in the steps where you wrote them. This page is different: it holds only the discoveries you choose to carry forward. You can add one here or save one from Discovery on your dashboard, revisit it, change it, or try something related. Nothing is added automatically. Since you're looking around, you don't need to fill anything out. Ask me about any part of this page, or we can keep exploring.",
  "/program-library": "This is the Program Library, where you can browse supporting materials and resources. You can explore them when they are useful; you don't have to read everything before moving on."
};
const wantsTour = text => /show me around|give me a tour|tour of|where (do|should|can) i start|completely new|new here|how (do|does) (i|this) (start|work)/i.test(text);
const firstWelcome = "Welcome to Entrepalooza! 🎉\nI’m your AI Discovery Companion. This is a place to reconnect with your curiosity, discover what matters to you through experience, and explore possibilities for a life that feels like your own.\nI can help you understand a lesson, explore an idea, think through something you noticed, or find your way around. You choose what to explore, and what to keep. \nWould you like me to show you around, or would you rather start exploring?";
const returningWelcome = "Welcome back! What would you like to explore today? We can pick up where you left off or start with something new.";
const pageName = (path) => {
  if (path === "/") return "Discovery";
  if (path === "/workbook") return "Workbook";
  if (path.includes("getting-started")) return "Getting Started";
  if (path.startsWith("/lesson/")) return "Lesson " + decodeURIComponent(path.split("/").pop());
  if (path.startsWith("/module/")) return "Module " + decodeURIComponent(path.split("/").pop());
  if (path.startsWith("/record")) return "Discovery Record";
  if (path.startsWith("/journal")) return "Conversation Journal";
  if (path.startsWith("/map")) return "Life Map";
  if (path.startsWith("/program-library")) return "Resource Library";
  return path.replace(/^\//, "").replace(/-/g, " ") || "Entrepalooza";
};

export default function GlobalDiscoveryCompanion() {
  const { isAuthenticated, user } = useAuth();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const dedicated = pathname === "/companion";
  const gate = useWorkbookGate();
  const [open, setOpen] = useState(false);
  const [inlineHost, setInlineHost] = useState(null);
  const panelHeading = useRef(null);
  const [starter, setStarter] = useState("");
  const speech = useRef(null);
  const [listening, setListening] = useState(false);
  const [speechError, setSpeechError] = useState("");
  const [turns, setTurns] = useState([]);
  const [loadedHistoryKey, setLoadedHistoryKey] = useState(null);
  const storageKey = user?.id ? "entrepalooza_companion_history_" + user.id : null;
  useEffect(() => { if (!storageKey) return; try { const saved = JSON.parse(localStorage.getItem(storageKey) || "[]"); setTurns(Array.isArray(saved) ? saved.filter(t => (t.role === "user" || t.role === "model") && typeof t.text === "string").slice(-60) : []); } catch { setTurns([]); } setLoadedHistoryKey(storageKey); }, [storageKey]);
  useEffect(() => { if (!storageKey || loadedHistoryKey !== storageKey) return; try { localStorage.setItem(storageKey, JSON.stringify(turns.slice(-60))); } catch { /* Storage may be disabled. */ } }, [turns, storageKey, loadedHistoryKey]);
  useEffect(() => () => speech.current?.dispose(), []);
  const wasDedicated = useRef(dedicated);
  useEffect(() => { if (dedicated) setOpen(true); else if (pathname === "/" || wasDedicated.current) setOpen(false); wasDedicated.current = dedicated; }, [pathname, dedicated]);
  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => {
      if (dedicated && !inlineHost) return;
      panelHeading.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(id);
  }, [pathname, open, inlineHost, dedicated]);
  const toggleDictation = () => {
    if (listening) { speech.current?.stop(); return; }
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { setSpeechError("Speech recognition is not available in this browser. Try your keyboard microphone."); return; }
    setSpeechError("");
    speech.current?.dispose();
    speech.current = createSpeechSession({ Recognition, onText: words => setDraft(prev => (prev.trim() ? prev.trimEnd() + " " : "") + words), onState: active => setListening(active), onError: setSpeechError });
    speech.current.start();
  };
  const [draft, setDraft] = useState("");
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const messagesEnd = useRef(null);
  const [busy, setBusy] = useState(false);
  const [aiAcknowledged,setAiAcknowledged]=useState(false);
  useEffect(()=>{try{setAiAcknowledged(Boolean(storageKey && localStorage.getItem("entrepalooza-ai-notice-v1:"+user.id)==="yes"));}catch{setAiAcknowledged(false);}},[storageKey]);
  useEffect(()=>{const refresh=()=>{try{setAiAcknowledged(Boolean(user?.id&&localStorage.getItem("entrepalooza-ai-notice-v1:"+user.id)==="yes"));}catch{}};window.addEventListener("entrepalooza:ai-consent",refresh);return()=>window.removeEventListener("entrepalooza:ai-consent",refresh);},[storageKey]);
  const acknowledgeAI=checked=>{setAiAcknowledged(checked);try{if(user?.id){if(checked)localStorage.setItem("entrepalooza-ai-notice-v1:"+user.id,"yes");else localStorage.removeItem("entrepalooza-ai-notice-v1:"+user.id);}}catch{}window.dispatchEvent(new Event("entrepalooza:ai-consent"));};
  const [error, setError] = useState("");
  const [showTour, setShowTour] = useState(false);
  const [introComplete, setIntroComplete] = useStore("companionIntroComplete", false);
  const firstVisit = !introComplete && turns.length === 0;
  const welcome = firstVisit ? firstWelcome : returningWelcome;
  const startTour = () => { setIntroComplete(true); setShowTour(true); };
  const startExploring = () => { setIntroComplete(true); setShowTour(false); };
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const [insight, setInsight] = useState(null);
  const [keeping, setKeeping] = useState(false);
  const [keepStatus, setKeepStatus] = useState("");
  useEffect(() => { if (open && turns.length) { const container = messagesEnd.current?.parentElement; if (container) container.scrollTop = container.scrollHeight; } }, [turns, open, busy]);
  const saveInsight = async () => {
    if (!insight?.text.trim() || keeping) return;
    setKeeping(true); setKeepStatus("");
    try {
      const saved = await createDiscoveryConfirmed({ title: "An insight I want to keep", body: insight.text.trim(), source: { kind: "companion_insight", lesson_code: insight.lessonCode || "", lesson_title: insight.lessonCode ? "Lesson " + insight.lessonCode : "" } });
      if (!saved?.id) throw new Error("No confirmation");
      setInsight(null); setKeepStatus("Saved to your Discovery Record. Open your Life Map when you want to add it there.");
    } catch { setKeepStatus("That did not save. Your insight is still here; try again."); }
    finally { setKeeping(false); }
  };
  const copyText = async (text, successMessage) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus(successMessage);
    } catch {
      setCopyStatus("Could not copy automatically. You can still select and copy the conversation text.");
    }
  };
  const copyConversation = () => copyText([{ role: "model", text: welcome }, ...turns].map(t => (t.role === "user" ? "You: " : "Companion: ") + t.text + (t.suggestedLesson?.title ? "\nRelated lesson: " + t.suggestedLesson.title : "")).join("\n\n"), "Conversation copied.");
  useEffect(() => {
    const sync = () => setInlineHost(dedicated ? document.querySelector("[data-discovery-companion-host]") : null);
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [pathname, gate.finished, dedicated]);
  useEffect(() => {
    if (!isAuthenticated || gate.pending || !gate.finished) return;
    const openForLesson = (event) => {
      const intent = event.detail?.intent;
      const prompts = {
        learn: "Explain the idea in this lesson and show me a concrete example.",
        try: "Help me choose a small practical activity to explore this lesson.",
        reflect: "Help me make sense of what I discovered and consider a next step.",
        curiosity: "Let’s explore a fascinating idea together. Offer a few surprising directions I could choose, explain one when I choose it, and build on what catches my attention.",
        assumptions: "Teach me how to distinguish an observation from an assumption. Give me a small example I can try right now.",
        passion: "Show me the difference between harmonious and obsessive passion with a concrete example. Help me explore an activity that could fit my life.",
        shame: "Teach me how a shame script can turn an ordinary setback into a judgment about identity. Walk me through a fictional example, then help me practice separating what happened, the story, and one possible next step.",
        ethics: "Help me explore my own ethics and ethical reasoning. Start with a concrete everyday dilemma where two important values conflict. Help me compare the choices and explain what each would mean, without telling me the right answer.",
        opportunity: "Help me turn something I enjoy or a problem I notice into a small project that could create value for someone else. Start with an example.",
      };
      if (intent === "close") { setOpen(false); setConfirmDelete(false); return; }
      if (intent === "open") { if (pathname === "/") navigate("/companion"); setOpen(true); return; }
      if (!Object.hasOwn(prompts, intent)) return;
      if (pathname === "/") navigate("/companion");
      setOpen(true);
      const provided = typeof event.detail?.draft === "string" ? event.detail.draft.replace(/\r?\n/g, " ").replace(/ {2,}/g, " ").slice(0, 4000) : "";
      const nextDraft = provided || prompts[intent];
      if (draftRef.current.trim()) setStarter(nextDraft); else setDraft(nextDraft);
    };
    window.addEventListener("entrepalooza:companion", openForLesson);
    return () => window.removeEventListener("entrepalooza:companion", openForLesson);
  }, [isAuthenticated, gate.pending, gate.finished, pathname, navigate]);
  useEffect(() => {
    if (!isAuthenticated || gate.pending || !gate.finished) {
      setConfirmDelete(false);
      setInsight(null);
      setKeepStatus("");
      setOpen(false);
      setShowTour(false);
    }
  }, [isAuthenticated, gate.pending, gate.finished]);
  if (!USE_SUPABASE || !isAuthenticated || gate.pending || !gate.finished || pathname.startsWith("/preview") || pathname.startsWith("/getting-started") || (pathname === "/account" && new URLSearchParams(search).get("setup") === "1")) return null;

  const visitSection = (item) => {
    setIntroComplete(true);
    setShowTour(true);
    setOpen(true);
    setTurns(prev => [...prev, { role: "model", complete: true, text: SECTION_INTROS[item.path] || "We’re here. Ask me about what you see, or we can continue the tour." }]);
  };

  const send = async (message) => {
    const text = String(message || "").trim();
    if (!text || busy || !aiAcknowledged) return;
    setConfirmDelete(false);
    setCopyStatus("");
    if (wantsTour(text)) { setShowTour(true); setIntroComplete(true); }
    const next = [...turns, { role: "user", text }];
    speech.current?.stop();
    setTurns(next);
    setDraft("");
    setStarter("");
    setBusy(true);
    setError("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Please sign in again.");
      const response = await fetch("/api/discoveryCompanion", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({ mode: "chat", module: pathname, messages: next.slice(-24), sampleConsent:true }),
      });
      const raw = await response.text();
      let data;
      try { data = JSON.parse(raw); } catch { throw new Error("Companion server returned an error (HTTP " + response.status + "). Please try again after the server issue is fixed."); }
      if (!response.ok || !data.ok || data.finish_reason !== "STOP" || typeof data.reply !== "string" || !data.reply.trim()) throw new Error(data.error || "The response was incomplete. Please try again.");
      setIntroComplete(true);
      setTurns([...next, { role: "model", text: data.reply, complete: true, suggestedLesson: data.suggested_lesson || null, lessonCode: pathname.startsWith("/lesson/") ? pathname.slice(8) : "" }]);
    } catch (e) {
      setTurns(turns);
      setDraft(text);
      setError((e.message || "The companion isn’t available.") + " Your message is ready to retry.");
    } finally { setBusy(false); }
  };

  const panel = <aside className={dedicated ? "mx-auto w-full max-w-4xl text-foreground" : open ? "fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-3 z-50 xl:bottom-6 sm:right-6" : "no-print mx-auto flex w-full max-w-6xl justify-end px-4 pb-[calc(5rem+env(safe-area-inset-bottom))] xl:pb-4 sm:px-6"} aria-label="Discovery Companion">
    {!open && !dedicated ? (pathname === "/" && inlineHost ? null : <button type="button" onClick={() => setOpen(true)} className="rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-foreground shadow-sm hover:bg-secondary">{inlineHost ? "Open Discovery Companion" : "Need a hand?"}</button>) :
      <section className={dedicated ? "companion-workspace flex h-[max(440px,calc(100dvh-12rem))] min-w-0 w-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm" : "companion-workspace flex h-[min(72dvh,620px)] w-[min(calc(100vw-1.5rem),440px)] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"} aria-label="Discovery Companion conversation">
        <header className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-border bg-primary-wash px-4 py-3 sm:px-5">
          <div className="flex items-center gap-3 min-w-0"><span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#4A2D5C] text-lg text-[#F0B45A]">✦</span><div className="min-w-0"><h2 ref={panelHeading} tabIndex={-1} className="text-lg font-semibold text-foreground outline-none sm:whitespace-nowrap">Discovery Companion</h2><p className="text-xs text-muted-foreground">Explore, learn, connect</p></div></div>
          <div className="flex flex-wrap items-center justify-end gap-1">
            <button type="button" onClick={copyConversation} className="rounded-md border border-border bg-card px-3 py-2 text-xs font-medium hover:bg-secondary">Copy conversation</button>
            <button type="button" onClick={() => { setOpen(false); setConfirmDelete(false); if (dedicated) navigate("/"); }} className="min-h-[40px] rounded-md px-3 py-2 text-xs font-medium text-accent-ink underline" aria-label={dedicated ? "Back to Discovery" : "Minimize Discovery Companion"}>{dedicated ? "Back to Discovery" : "Minimize"}</button>
          </div>
        </header>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain bg-card p-4 sm:p-6 text-[15px]" aria-live="polite">
          <div className="max-w-[68ch] space-y-2 leading-relaxed"><p className="text-xs font-semibold text-accent-ink">✦ Companion</p><p className="whitespace-pre-line break-words">{welcome}</p>
          {firstVisit ? <div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={startTour} className="inline-flex min-h-[44px] items-center rounded-lg bg-primary-soft px-4 py-2 font-semibold text-[#352344]">Show me around</button><button type="button" onClick={startExploring} className="min-h-[44px] rounded-lg border border-input bg-card px-4 py-2 font-medium text-foreground hover:bg-secondary">Let’s explore</button></div> : <button type="button" onClick={startTour} className="mt-2 text-xs font-medium text-accent-ink underline">Show me around</button>}
          <button type="button" className="mt-2 ml-3 text-xs text-muted-foreground underline" aria-label="Copy welcome message" onClick={() => copyText(welcome, "Message copied.")}>Copy</button></div>
          {turns.map((t, i) => <div key={i} className={`min-w-0 space-y-2 leading-relaxed ${t.role === "user" ? "ml-auto w-fit max-w-[88%] rounded-2xl rounded-tr-sm bg-primary-wash px-4 py-3" : "mr-auto max-w-[68ch]"}`}><p className={`text-xs font-semibold ${t.role === "user" ? "text-muted-foreground" : "text-accent-ink"}`}>{t.role === "user" ? "You" : "✦ Companion"}</p><p className="whitespace-pre-wrap break-words">{t.text}</p>{t.role === "model" && /^M[1-5]-L[1-3]$/.test(t.suggestedLesson?.code || "") && typeof t.suggestedLesson?.title === "string" && <Link to={"/lesson/" + t.suggestedLesson.code} className="my-2 block rounded-lg border border-border bg-secondary/50 p-3 text-sm hover:bg-secondary"><span className="block text-xs font-semibold text-muted-foreground">Related workbook lesson</span><span className="block font-semibold">{t.suggestedLesson.title} →</span><span className="block text-xs text-muted-foreground">This conversation will still be here when you return.</span></Link>}<button type="button" className="mt-1 text-xs text-muted-foreground underline" aria-label={`Copy ${t.role === "user" ? "your" : "companion"} message ${i + 1}`} onClick={() => copyText(t.text, "Message copied.")}>Copy</button>{t.role === "model" && t.complete === true && <button type="button" className="ml-3 mt-1 text-xs text-muted-foreground underline" onClick={() => { const candidate = t.text.match(/possible insight to keep[\s*]*:[\s*]*(.+)/i)?.[1]?.trim() || ""; setInsight({ text: (candidate || "").slice(0, 2000), lessonCode: t.lessonCode || "", suggestion: t.text }); setKeepStatus(""); }}>Keep an insight</button>}</div>)}
          {showTour && <section className="rounded-xl border border-border bg-primary-wash p-3 text-sm"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-base font-semibold">Here’s what you can explore</h3><button type="button" className="min-h-[36px] text-xs font-medium underline" onClick={() => setShowTour(false)}>Close tour</button></div><p className="mt-1 text-muted-foreground">Choose any place to visit. I can help you along the way.</p><nav aria-label="Program links" className="mt-3 space-y-2">{TOUR.map(item => <Link key={item.path} to={item.path} onClick={() => visitSection(item)} className="block rounded border p-2 hover:bg-secondary"><strong className="block">{item.title}</strong><span className="block text-muted-foreground">{item.detail}</span></Link>)}</nav></section>}
          {insight && <div className="rounded-xl border border-border bg-background p-3">
            <p className="font-semibold">Keep only what fits you</p>
            <p className="mt-1 text-xs text-muted-foreground">Edit the wording so it reflects your experience. It will be saved to your account, not sent to Gemini.</p>
            <button type="button" className="mt-2 text-xs underline" onClick={() => setInsight(c => c ? { ...c, text: c.suggestion.slice(0, 2000) } : c)}>Use reply as a draft</button>
            <textarea aria-label="Insight to keep" rows={3} maxLength={2000} className="mt-2 w-full rounded-lg border bg-card p-2 text-sm" value={insight.text} onChange={e => setInsight(c => c ? { ...c, text: e.target.value } : c)} placeholder="Something I noticed or want to remember…" />
            <div className="mt-2 flex gap-2"><Button type="button" disabled={keeping || !insight.text.trim()} onClick={saveInsight}>{keeping ? "Saving…" : "Keep in Discovery"}</Button><button type="button" className="text-xs underline" onClick={() => setInsight(null)} disabled={keeping}>Cancel</button></div>
          </div>}
          {keepStatus && <p role="status" className="text-xs">{keepStatus} <Link to="/record" className="underline">Discovery Record</Link> · <Link to="/map" className="underline">Life Map</Link></p>}
          {busy && <p role="status">Thinking…</p>}
          <div ref={messagesEnd} />
          {error && <p role="alert" className="text-destructive">{error}</p>}
        </div>
        <div className="max-h-[55%] shrink-0 overflow-y-auto border-t border-border bg-card px-4 py-3 sm:px-5">
          {turns.length === 0 && !firstVisit && !showTour && <div className="mb-3">
            <p className="mb-2 text-xs font-medium text-muted-foreground">Start anywhere</p>
            <div className="flex flex-wrap gap-2">
              {[
                ["Surprise me", "Give me three intriguing ideas from different fields to explore in conversation. Explain why each is interesting."],
                ["Understand myself", "Let's explore how experiences and expectations shape who we think we are. Start by teaching me something concrete."],
                ["Explore passion", "Let's explore what makes something genuinely enjoyable and sustainable. Start with a thoughtful example of harmonious and obsessive passion."],
                ["Find my people", "Help me explore how interests can lead to meaningful connections and a community where I can be myself."],
                ["Build something", "Let's talk about how a curiosity or problem might lead to an entrepreneurial opportunity."],
                ["Show me around", "Can you show me around Entrepalooza?"]
              ].map(([label, prompt]) => <button key={label} type="button" disabled={busy} onClick={() => { if (draft.trim()) setStarter(prompt); else setDraft(prompt); }} className="rounded-full border px-3 py-2 text-xs hover:bg-secondary">{label}</button>)}
            </div>
          </div>}
          {starter && <div className="mb-2 rounded-lg border p-2 text-xs bg-background">
            <p>{starter}</p>
            <div className="mt-2 flex gap-3"><button type="button" className="underline font-semibold" onClick={() => {setDraft(current => (current.trim() ? current + "\n\n" + starter : starter).slice(0, 4000)); setStarter("");}}>Use this conversation starter</button><button type="button" className="underline" onClick={() => setStarter("")}>Dismiss</button></div>
          </div>}
          {!aiAcknowledged && <label className="mb-2 flex items-start gap-2 text-xs"><input type="checkbox" checked={aiAcknowledged} onChange={e=>acknowledgeAI(e.target.checked)} /><span>I’m 18 or older. I’ll use non-personal, non-confidential examples. Google Gemini receives what I send and may use it to improve its services. <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer" className="underline">Data terms</a></span></label>}
          <form onSubmit={e => { e.preventDefault(); send(draft); }} className="flex items-end gap-2 rounded-xl border border-input bg-background p-2 focus-within:ring-2 focus-within:ring-ring">
            <label className="sr-only" htmlFor="global-companion-reply">Message the companion</label>
            <textarea id="global-companion-reply" rows={2} className="min-w-0 flex-1 resize-none bg-transparent px-2 py-2 text-[16px] outline-none" placeholder="What are you curious about?" maxLength={4000} value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send(draft); } }} />
            <button type="button" onClick={toggleDictation} aria-label={listening ? "Stop dictation" : "Dictate message"} aria-pressed={listening} className="rounded-lg border px-3 py-2 text-sm">{listening ? "Stop" : "🎤"}</button>
            <Button type="submit" className="bg-primary-soft text-[#352344] hover:bg-primary-soft/90" disabled={busy || !draft.trim() || !aiAcknowledged}>Send</Button>
          </form>
          {speechError && <p role="alert" className="mt-2 text-xs text-destructive">{speechError}</p>}
          <p role="status" className="text-xs text-muted-foreground" aria-live="polite">{copyStatus}</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-xs">
            <button type="button" className="underline disabled:opacity-50" disabled={!draft || listening} onClick={() => setDraft("")}>Clear typed message</button>
            <button type="button" className="underline text-destructive disabled:opacity-50" disabled={busy || !turns.length} aria-expanded={confirmDelete} onClick={() => setConfirmDelete(true)}>Delete conversation history…</button>
          </div>
          {confirmDelete && <div className="mt-2 rounded-lg border border-destructive/40 p-3 text-xs" role="group" aria-label="Confirm conversation history deletion">
            <p className="font-semibold">Delete this entire conversation?</p>
            <p className="mt-1 text-muted-foreground">All previous messages will be removed from this browser. Your typed message and workbook notes will stay. This cannot be undone.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className="rounded-md border px-3 py-2" onClick={() => setConfirmDelete(false)}>Cancel</button>
              <button type="button" className="rounded-md border border-destructive px-3 py-2 text-destructive disabled:opacity-50" disabled={busy || !turns.length} onClick={() => { setTurns([]); try { if (storageKey) localStorage.removeItem(storageKey); } catch { /* Storage may be disabled. */ } setShowTour(false); setError(""); setCopyStatus(""); setConfirmDelete(false); setInsight(null); setKeepStatus(""); setStarter(""); }}>Delete history</button>
            </div>
          </div>}
          <details className="mt-2 text-[11px] text-muted-foreground"><summary className="cursor-pointer">About this AI conversation</summary><p className="mt-1">Powered by Gemini · <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer" className="underline">AI data terms</a>. Workbook notes are not sent automatically. History stays in this browser. Delete conversation history removes it here. Copying is optional and does not send anything to Gemini.</p></details>
        </div>
      </section>}
  </aside>;
  if (pathname === "/") return null;
  if (dedicated) return inlineHost && document.contains(inlineHost) ? createPortal(panel, inlineHost) : null;
  return panel;
}
