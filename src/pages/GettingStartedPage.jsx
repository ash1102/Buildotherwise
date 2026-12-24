import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight } from "lucide-react";
import useCurriculum from "@/hooks/useCurriculum";
import { useAuth } from "@/lib/AuthContext";
import LoginRedirect from "@/components/LoginRedirect";
import {
  firstOpenGettingStartedStep,
  gettingStartedFinished,
} from "@/lib/gettingStarted";
import { useWorkbook } from "@/lib/workbook";

/**
 * Getting Started is now a brief welcome (O.1) before Module 1.
 * The Life Map is an optional companion in its own tab.
 * Earlier Getting Started steps stay readable for anyone who answered them.
 */
export default function GettingStartedPage() {
  const { lessons, loading } = useCurriculum();
  const advanceStory = (event) => {
    const story = event.currentTarget.closest(".gs-story");
    if (!story) return;
    const start = window.scrollY + story.getBoundingClientRect().top;
    const distance = Math.max(1, story.offsetHeight - window.innerHeight);
    const last = story.querySelectorAll(".gs-frame").length - 1;
    const position = Math.max(0, Math.min(last, (window.scrollY - start) / distance * last));
    if (position >= last - 0.05) {
      document.getElementById("gs-continue")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const next = Math.min(last, Math.floor(position + 0.05) + 1);
    window.scrollTo({ top: start + distance * next / last, behavior: "smooth" });
  };
  useEffect(() => {
    if (loading) return;
    const story = document.querySelector(".gs-story");
    if (!story) return;
    const scenes = Array.from(story.querySelectorAll(".gs-frame"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { story.classList.add("gs-reduced"); return; }
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = story.getBoundingClientRect();
      const distance = Math.max(1, story.offsetHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, -rect.top / distance));
      const position = progress * (scenes.length - 1);
      scenes.forEach((node, index) => {
        const difference = Math.abs(position - index);
        // Keep adjacent passages from being readable simultaneously.
        const opacity = Math.max(0, Math.min(1, (0.52 - difference) / 0.22));
        node.style.opacity = String(opacity);
        node.style.transform = `translateY(${(index - position) * 12}px)`;
        node.style.visibility = opacity < 0.02 ? "hidden" : "visible";
        node.style.pointerEvents = opacity > .9 ? "auto" : "none";
        node.setAttribute("aria-hidden", opacity < .5 ? "true" : "false");
      });
      story.style.setProperty("--gs-progress", String(progress));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); if (frame) cancelAnimationFrame(frame); };
  }, [loading]);
  const { answers, states } = useWorkbook();
  const { isAuthenticated, isLoadingAuth } = useAuth();
  const stepsDone = gettingStartedFinished(lessons, answers, states);
  const open = firstOpenGettingStartedStep(lessons, answers, states);

  if (isLoadingAuth || loading) {
    return <p className="py-10 text-[16px] text-muted-faint">Opening Getting Started…</p>;
  }

  // Finished people can still come back here (the Back link on every step points here).
  // They see a way forward instead of being bounced to the Life Map.
  if (stepsDone && !isAuthenticated) return <LoginRedirect />;

  return (
    <div className="space-y-8">
      <section aria-label="What shaped you" className="gs-story relative -mx-4 sm:-mx-8" style={{ height: "1450svh" }}>
        <style>{`
          .gs-story { --gs-progress: 0; }
          .gs-story .gs-stage { position: sticky; top: 0; height: 100svh; min-height: 500px; overflow: hidden; display: grid; place-items: center; isolation: isolate; background: #3c3048; }
          .gs-story .gs-stage:before { content: ""; position: absolute; inset: -20%; z-index: -1; background: radial-gradient(ellipse at 65% 35%, rgba(176,115,201,.32), transparent 45%), radial-gradient(ellipse at 12% 85%, rgba(203,153,226,.19), transparent 50%); transform: translateY(calc(var(--gs-progress) * -12%)); }
          .gs-story .gs-stage:after { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(145deg, transparent 35%, rgba(224,187,232,.07)); opacity: var(--gs-progress); }
          .gs-story .gs-frame { position: absolute; inset: 0; padding: clamp(1.5rem, 6vw, 5rem); display: flex; flex-direction: column; justify-content: center; align-items: flex-start; opacity: 0; will-change: opacity, transform; color: #f5edf7; }

          .gs-story .gs-frame:nth-of-type(3n) { align-items: flex-end; text-align: right; }
          .gs-story .gs-frame:nth-of-type(4n) { align-items: center; text-align: center; }
          .gs-story .gs-frame p { max-width: min(24ch, 100%); text-wrap: balance; overflow-wrap: break-word; }
          .gs-story .gs-frame.gs-welcome { align-items: center; text-align: center; }
          .gs-story .gs-welcome .gs-rule { background: #e9a23b; margin: 0 0 1.5rem; }
          .gs-story .gs-welcome-label { font-size: clamp(1rem, 2.5vw, 1.35rem); font-weight: 500; color: #f0b45a; margin-top: 1rem; letter-spacing: .01em; }
          .gs-story .gs-hero { font-size: clamp(2rem, 7vw, 5.1rem); font-weight: 650; line-height: 1.08; letter-spacing: -.055em; }
          .gs-story .gs-statement { font-size: clamp(1.7rem, 5vw, 3.6rem); line-height: 1.2; letter-spacing: -.035em; }
          .gs-story .gs-body { font-size: clamp(1.25rem, 3vw, 2.15rem); line-height: 1.5; max-width: min(36ch, 100%) !important; }
          .gs-story .gs-rule { height: 3px; width: 64px; background: #d3a9e8; margin-bottom: 2rem; border-radius: 3px; }
          .gs-story .gs-progress { position: absolute; bottom: 5.35rem; left: 8%; right: 8%; height: 2px; background: rgba(255,255,255,.18); }
          .gs-story .gs-progress span { display: block; height: 100%; width: calc(var(--gs-progress) * 100%); background: #d3a9e8; }
          @media (max-width: 640px) { .gs-story .gs-frame { padding: 1.5rem 1.75rem 8rem; } .gs-story .gs-frame p { max-width: 100%; } .gs-story .gs-body { line-height: 1.42; } }
          .gs-story .gs-cue { position: absolute; z-index: 2; bottom: 6rem; left: 50%; transform: translateX(-50%); display: inline-flex; align-items: center; justify-content: center; gap: .65rem; min-height: 48px; padding: .75rem 1.35rem; border: 1px solid #f0b45a; border-radius: 999px; background: #e9a23b; color: #352344; font-size: clamp(1rem, 2.2vw, 1.125rem); font-weight: 700; line-height: 1.25; white-space: nowrap; cursor: pointer; box-shadow: 0 5px 22px #0005; }
          .gs-story .gs-cue:hover { background: #f0b45a; }
          .gs-story .gs-cue:focus-visible { outline: 3px solid #f5edf7; outline-offset: 4px; }
          @media (prefers-reduced-motion: reduce) {
            .gs-story { height: auto !important; }
            .gs-story .gs-stage { height: auto; min-height: 0; display: block; padding: 3rem 0; }
            .gs-story .gs-frame { position: relative; opacity: 1 !important; transform: none !important; min-height: 40vh; }
            .gs-story .gs-progress, .gs-story .gs-cue { display: none; }
          }
        `}</style>
        <div className="gs-stage">
          <button type="button" className="gs-cue" onClick={advanceStory}>Scroll to explore <ArrowDown size={22} aria-hidden="true" /></button>
          <div className="gs-progress" aria-hidden="true"><span /></div>
          <div className="gs-frame gs-welcome" aria-hidden="false"><div className="gs-rule" aria-hidden="true" /><p className="gs-hero">You made it! 🎉</p><p className="gs-welcome-label">Welcome to Entrepalooza.</p></div>
          <div className="gs-frame" aria-hidden="true"><div className="gs-rule" aria-hidden="true" /><p className="gs-hero">What shaped you doesn't have to define you.</p></div>
          <div className="gs-frame" aria-hidden="true"><div className="gs-rule" aria-hidden="true" /><p className="gs-statement">Some experiences change us.</p></div>
          <div className="gs-frame" aria-hidden="true"><div className="gs-rule" aria-hidden="true" /><p className="gs-body">Sometimes we learn to stay quiet to avoid conflict. Sometimes we become fiercely independent because depending on someone wasn't an option. Sometimes we learn to read a room before we've even said a word.</p></div>
          <div className="gs-frame" aria-hidden="true"><div className="gs-rule" aria-hidden="true" /><p className="gs-statement">We might become guarded, stubborn, sensitive, restless, or determined.</p></div>
          <div className="gs-frame" aria-hidden="true"><div className="gs-rule" aria-hidden="true" /><p className="gs-body">And somewhere along the way, those ways of responding can become part of how we describe ourselves—or how other people describe us.</p></div>
          <div className="gs-frame" aria-hidden="true"><div className="gs-rule" aria-hidden="true" /><p className="gs-hero">But there's a difference between who you are and what you've learned to do.</p></div>
          <div className="gs-frame" aria-hidden="true"><div className="gs-rule" aria-hidden="true" /><p className="gs-statement">Maybe something that once protected you now holds you back.</p></div>
          <div className="gs-frame" aria-hidden="true"><div className="gs-rule" aria-hidden="true" /><p className="gs-statement">Maybe something you've always considered a shortcoming has another side you haven't explored.</p></div>
          <div className="gs-frame" aria-hidden="true"><div className="gs-rule" aria-hidden="true" /><p className="gs-statement">Maybe an ability you developed during a difficult time could serve a completely different purpose today.</p></div>
          <div className="gs-frame" aria-hidden="true"><div className="gs-rule" aria-hidden="true" /><p className="gs-statement">And maybe there are things you simply want to leave behind.</p></div>
          <div className="gs-frame" aria-hidden="true"><div className="gs-rule" aria-hidden="true" /><p className="gs-body">You don't have to be grateful for what happened. You don't have to call it a blessing or find a lesson in it.</p></div>
          <div className="gs-frame" aria-hidden="true"><div className="gs-rule" aria-hidden="true" /><p className="gs-hero">You also don't have to let it write the rest of your story.</p></div>
          <div className="gs-frame" aria-hidden="true"><div className="gs-rule" aria-hidden="true" /><p className="gs-statement">You get to explore what stays, what changes, and what you want to do differently.</p></div>
          <div className="gs-frame" aria-hidden="true"><div className="gs-rule" aria-hidden="true" /><p className="gs-hero">That's where we begin.</p></div>
        </div>
      </section>

      <section id="gs-continue" aria-label="Continue" className="flex min-h-[34svh] flex-col items-center justify-center px-4 py-16 text-center">
        <Link
          to={stepsDone ? "/account?setup=1" : open ? `/lesson/${open.code}` : "/"}
          className="inline-flex items-center gap-3 rounded-full bg-primary px-8 py-4 text-[18px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          Continue
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Link>
        <Link to="/lesson/O.1" className="mt-5 text-[15px] text-muted-foreground underline underline-offset-4">
          What this is &amp; what stays private
        </Link>
      </section>
    </div>
  );
}
