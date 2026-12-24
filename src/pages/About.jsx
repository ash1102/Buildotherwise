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

export default function About() {
  return (
    <article className="space-y-10 sm:space-y-14">
      <header className="rounded-[1.75rem] bg-[#352344] px-6 py-10 text-[#F5F1EA] sm:px-10 sm:py-14">
        <p className="text-sm font-semibold tracking-wide text-[#E9A23B]">About Build Otherwise</p>
        <h1 className="mt-4 max-w-[19ch] text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.05] text-[#F5F1EA]">A different way to begin.</h1>
        <p className="mt-4 max-w-[65ch] text-[18px] leading-relaxed text-[#F5F1EA]/90">An educational initiative in Houston exploring how adults can build meaningful lives through self-discovery, practical learning, and relationships that respect who they are becoming.</p>
      </header>
      <section className="grid gap-6 md:grid-cols-[.8fr_1.2fr] md:gap-10">
        <div><p className="workbook-label">Meet the founder</p><h2 className="mt-2 text-3xl">Ashley Zeck</h2></div>
        <div className="space-y-4 text-[17px] leading-relaxed text-muted-foreground">
          <p>I started Build Otherwise because I wanted to create the kind of space I had been looking for: somewhere people could explore their own direction without being reduced to their circumstances or expected to fit an existing path.</p>
          <p>I've been independently researching identity development, motivation, and experiential learning while designing Entrepalooza and its digital learning platform. I’m studying business administration and organizational leadership, and I want to bring people with different expertise and experiences into this work.</p>
          <p>Build Otherwise is still an emerging initiative. I welcome honest questions, challenges, and ideas that can make it more useful to the people it hopes to serve.</p>
          <Link to="/get-involved" className="inline-flex min-h-[44px] items-center gap-2 font-semibold text-accent-ink underline underline-offset-4">Let's connect <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
        </div>
      </section>
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl bg-primary-wash p-6 sm:p-8"><p className="workbook-label">Our mission</p><h2 className="mt-2">Create room to discover.</h2><p className="mt-3 text-[17px] text-muted-foreground">Help people explore the interests, strengths and values that matter to them, learn through experience, and make informed choices about their lives and work.</p></div>
        <div className="rounded-2xl bg-accent p-6 sm:p-8"><p className="workbook-label">Our vision</p><h2 className="mt-2">Build communities around people.</h2><p className="mt-3 text-[17px] text-muted-foreground">A world where people have the relationships, resources, practical skills and freedom to pursue a meaningful life on their own terms.</p></div>
      </section>
      <section><p className="workbook-label">The principles behind our work</p><h2 className="mt-2 text-3xl">What we believe</h2><div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{VALUES.map(([title,body])=><div key={title} className="rounded-2xl border border-border bg-card p-5"><h3 className="text-xl">{title}</h3><p className="mt-2 text-[16px] text-muted-foreground">{body}</p></div>)}</div></section>
      <section id="entrepalooza" className="rounded-2xl border border-border bg-card p-6 sm:p-8">
        <p className="workbook-label">Our first program</p><h2 className="mt-2 text-2xl">Entrepalooza</h2>
        <p className="mt-3 max-w-[75ch] text-muted-foreground">Our first program puts these principles into practice through experiential learning, self-discovery and entrepreneurial thinking.</p>
        <Link to="/programs" className="mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-primary-soft px-5 py-3 text-[15px] font-semibold text-[#352344] hover:brightness-95">Explore Entrepalooza <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
      </section>
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl bg-primary-wash p-6"><p className="workbook-label">How we work</p><h2 className="mt-2">Scars to Strategy</h2><p className="mt-3 text-muted-foreground">Difficult experiences and unconventional strengths can hold useful insights. This framework creates space to recognize them without requiring anyone to disclose their past or make hardship productive.</p></div>
        <div className="rounded-2xl bg-accent p-6"><p className="workbook-label">Where we're going</p><h2 className="mt-2">Community and connection</h2><p className="mt-3 text-muted-foreground">We want people to find relationships grounded in shared interests, mutual respect and individual autonomy. Our first pilot is in preparation; we haven't measured outcomes yet.</p></div>
      </section>
      <section className="border-t border-border pt-6"><h2>Help us put these principles into practice.</h2><p className="mt-2 max-w-[70ch] text-muted-foreground">We’re preparing our first participant pilot. Build Otherwise has not obtained nonprofit status, and participant outcomes have not yet been established. We welcome people who want to shape what happens next.</p><Link to="/get-involved" className="mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-primary-soft px-5 py-3 font-semibold text-[#352344]">Get involved <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></section>
    </article>
  );
}
