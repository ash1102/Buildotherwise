import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

const VALUES = [
  ["Individual autonomy", "People deserve the time and space to discover what they want. They choose what to try, what to share and what counts as progress."],
  ["Dignity and belonging", "A person’s worth is independent of their background, credentials, employment or productivity. Community can support individuality through reciprocity and respect."],
  ["Curiosity and experience", "We make room for questioning learned expectations and discovering interests through meaningful experiences."],
  ["Harmonious passion", "We explore how motivation can support a life people want to sustain, while leaving space for family, health, creativity and rest."],
  ["Ethical entrepreneurship", "We teach entrepreneurial thinking and skills as a practical way to create value, solve problems and explore possibilities. People decide how to use them."],
  ["Evidence and accountability", "We invite people to shape the program and help define useful outcomes. We distinguish our hypotheses from what the pilot actually teaches us."],
];

export default function Mission() {
  return (
    <article className="space-y-10 sm:space-y-14">
      <header className="rounded-[1.75rem] bg-[#352344] px-6 py-10 text-[#F5F1EA] sm:px-10 sm:py-14">
        <p className="text-sm font-semibold tracking-wide text-[#E9A23B]">Mission &amp; vision</p>
        <h1 className="mt-4 max-w-[22ch] text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.05] text-[#F5F1EA]">Everyone deserves the opportunity to discover their own direction.</h1>
        <p className="mt-4 max-w-[65ch] text-[18px] leading-relaxed text-[#F5F1EA]/90">Build Otherwise exists to make self-discovery, practical education and meaningful community connection more accessible to adults exploring change.</p>
      </header>
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl bg-primary-wash p-6 sm:p-8"><p className="workbook-label">Our mission</p><h2 className="mt-2">Create room to discover.</h2><p className="mt-3 text-[17px] text-muted-foreground">Help people explore the interests, strengths and values that matter to them, learn through experience, and make informed choices about their lives and work.</p></div>
        <div className="rounded-2xl bg-accent p-6 sm:p-8"><p className="workbook-label">Our vision</p><h2 className="mt-2">Build communities around people.</h2><p className="mt-3 text-[17px] text-muted-foreground">A world where people have the relationships, resources, practical skills and freedom to pursue a meaningful life on their own terms.</p></div>
      </section>
      <section className="grid gap-6 md:grid-cols-[.85fr_1.15fr]">
        <div><p className="workbook-label">The problem we're exploring</p><h2 className="mt-2 text-3xl">What shapes the choices we make?</h2></div>
        <div className="space-y-4 text-[17px] leading-relaxed text-muted-foreground"><p>Expectations, stigma, limited resources, and everyday responsibilities can shape how we see ourselves and which possibilities we believe are available. It can be hard to recognize our own interests when so much of life is spent trying to meet external demands.</p><p>We want to explore what happens when people have more opportunities to learn about themselves through experience, develop practical skills, and connect with others who value their individuality.</p></div>
      </section>
      <section><p className="workbook-label">The principles behind our work</p><h2 className="mt-2 text-3xl">What we believe</h2><div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{VALUES.map(([title,body])=><div key={title} className="rounded-2xl border border-border bg-card p-5"><h3 className="text-xl">{title}</h3><p className="mt-2 text-[16px] text-muted-foreground">{body}</p></div>)}</div></section>
      <section className="rounded-2xl border border-border bg-card p-6 sm:p-8"><p className="workbook-label">Our starting point</p><h2 className="mt-2">Scars to Strategy</h2><p className="mt-3 max-w-[75ch] text-muted-foreground">This framework grew from the idea that experiences people may be taught to hide can also contain meaningful strengths. It is an invitation to explore, never a demand to make suffering worthwhile. The connection between interest, sustainable motivation and community is a research question we hope to investigate through Entrepalooza.</p></section>
      <section className="border-t border-border pt-6"><h2>Help us put these principles into practice.</h2><p className="mt-2 max-w-[70ch] text-muted-foreground">We’re preparing our first participant pilot. Build Otherwise has not obtained nonprofit status and has no participant outcomes to report. Researchers, educators, local organizations and potential participants can help shape what happens next.</p><div className="mt-5 flex flex-wrap gap-3"><Link to="/get-involved" className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-primary-soft px-5 py-3 font-semibold text-[#352344]">Get involved <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link><Link to="/programs" className="inline-flex min-h-[48px] items-center rounded-lg border border-input bg-card px-4 py-2 font-semibold">Explore Entrepalooza</Link></div></section>
    </article>
  );
}
