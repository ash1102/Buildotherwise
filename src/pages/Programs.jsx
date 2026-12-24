import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

const PATH = [
  ["01", "Discover", "Notice what draws your attention. Explore what you enjoy, value, and want to understand."],
  ["02", "Experience", "Try an activity, learn a practical skill, or explore an unfamiliar possibility through a small step."],
  ["03", "Reflect", "Consider what you observed, how the experience fit your life, and what you want to keep learning."],
  ["04", "Build", "Make your own next decision. Develop an idea, explore work or education, contribute to your community, or keep exploring."],
];
const FEATURES = [
  ["Guided workbook", "Self-paced lessons with explanations, examples and reflection. Getting Started and Modules 1–5 are available; later modules are in development."],
  ["Journal & Life Map", "Keep track of your observations, connect experiences and interests, and revisit the insights that are meaningful to you."],
  ["Entrepreneurial thinking", "Practice recognizing opportunities, testing ideas, understanding value, and weighing costs and tradeoffs."],
  ["Community connection", "Optional group discussions and opportunities to share ideas. Future community-based experiences will be shaped with partners and participants."],
];
export default function Programs() {
  return (
    <article className="space-y-10 sm:space-y-14">
      <header className="rounded-[1.75rem] bg-[#352344] px-6 py-10 text-[#F5F1EA] sm:px-10 sm:py-14">
        <p className="text-sm font-semibold tracking-wide text-[#E9A23B]">Our first program · Entrepalooza</p>
        <h1 className="mt-4 max-w-[20ch] text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.05] text-[#F5F1EA]">Explore what could be possible.</h1>
        <p className="mt-4 max-w-[65ch] text-[18px] leading-relaxed text-[#F5F1EA]/90">An interactive educational experience built around curiosity, self-discovery and practical entrepreneurship. Begin wherever you are, learn through experience and choose what fits your life.</p>
        <Link to="/getting-started" className="mt-6 inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-primary-soft px-5 py-3 font-semibold text-[#352344]">Open the workbook <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
        <p className="mt-3 text-sm text-[#F5F1EA]/80">An account is required to access lessons and save your progress.</p>
      </header>
      <section><p className="workbook-label">The learning experience</p><h2 className="mt-2 text-3xl">Discover, experience, reflect, build.</h2><p className="mt-2 max-w-[70ch] text-muted-foreground">Across the lessons, notice, try, reflect and decide. You can revisit an idea or change direction whenever you learn something new.</p><ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{PATH.map(([number,title,body])=><li key={number} className="rounded-2xl border border-border bg-card p-5"><p className="text-sm font-bold text-accent-ink">{number}</p><h3 className="mt-3 text-xl">{title}</h3><p className="mt-2 text-[15px] text-muted-foreground">{body}</p></li>)}</ol></section>
      <section><p className="workbook-label">What's inside</p><h2 className="mt-2 text-3xl">Tools for learning about yourself.</h2><div className="mt-5 grid gap-4 md:grid-cols-2">{FEATURES.map(([title,body])=><div key={title} className="rounded-2xl border border-border bg-card p-6"><h3 className="text-xl">{title}</h3><p className="mt-2 text-muted-foreground">{body}</p></div>)}</div><p className="mt-4 text-[15px] text-muted-foreground">There are no grades or personality scores. You can skip, pause, and return. Other participants cannot see your saved writing unless you choose to share it. The service stores your entries; avoid including material you don't want stored or submitting confidential information to AI tools.</p></section>
      <section className="rounded-2xl bg-primary-wash p-6 sm:p-8"><p className="workbook-label">Who it's for</p><h2 className="mt-2">Anyone exploring a different direction.</h2><p className="mt-3 max-w-[75ch] text-muted-foreground">Entrepalooza is designed for adults at different points in life: career transitions, education, recovery or reentry, parenting, homemaking, creative exploration, or simply wondering what else is possible. Entrepreneurship is one valuable direction, alongside employment, education, creativity, caregiving, community contribution, and more.</p></section>
      <section className="grid gap-4 md:grid-cols-2"><div className="rounded-2xl border border-border bg-card p-6"><p className="workbook-label">In development</p><h2 className="mt-2">Our first participant pilot</h2><p className="mt-3 text-muted-foreground">The digital workbook is available for exploration while we prepare a structured pilot. We want to understand whether activities are accessible, engaging, meaningful, and supportive of people's choices. No outcomes have been established.</p></div><div className="rounded-2xl border border-border bg-card p-6"><p className="workbook-label">Community partnerships</p><h2 className="mt-2">Shape the next iteration.</h2><p className="mt-3 text-muted-foreground">We welcome educators, researchers, community organizations, and potential participants who want to help us develop the first pilot and its evaluation.</p><Link to="/get-involved" className="mt-4 inline-flex min-h-[44px] items-center gap-2 font-semibold text-accent-ink underline underline-offset-4">Talk with us <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></div></section>
      <section id="where-we-draw-the-line" className="border-t border-border pt-6"><h2>Scope and expectations</h2><p className="mt-2 max-w-[75ch] text-muted-foreground">Entrepalooza is education. It does not provide therapy, diagnosis, crisis services, or guaranteed employment, income or business outcomes. The pilot evaluates the educational experience rather than judging participants.</p></section>
    </article>
  );
}
