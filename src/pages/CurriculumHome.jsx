import React, { useMemo, useEffect } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Archive, ArrowRight, ArrowUpRight, BookOpen, Compass, Layers, Map, Users } from "lucide-react";
import useCurriculum from "@/hooks/useCurriculum";
import { useLifeMap, useWorkbook } from "@/lib/workbook";
import { MAP_PICK_KEY, lifeMapHasEntries } from "@/lib/lifeMap";
import { useStore } from "@/lib/store";
import { useAuth } from "@/lib/AuthContext";
import PrivacyNote from "@/components/workbook/PrivacyNote";
import { isWorkbookLesson } from "@/lib/curriculum";
import WorkbookGate from "@/components/WorkbookGate";
import DiscoveryStart from "@/components/discovery/DiscoveryStart";
import { stepComplete } from "@/lib/progress";
import { usePacedProgress } from "@/lib/pacing";
import { moduleProgressDescription, moduleProgressLabel } from "@/lib/progressLabel";

const INTEREST_FORM = "https://link.jotform.com/EhQXbmRwbk";

const publicPrimary = "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-primary-soft px-5 py-3 text-[15px] font-semibold text-[hsl(277_34%_16%)] transition hover:brightness-95 focus-visible:ring-2 focus-visible:ring-offset-2";
const publicSecondary = "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-input bg-card px-5 py-3 text-[15px] font-semibold text-foreground transition hover:bg-secondary focus-visible:ring-2 focus-visible:ring-offset-2";

const PATHS = [
  ["01", "Discover", "Explore what interests you, what matters to you, and the strengths you may have overlooked."],
  ["02", "Experience", "Learn through guided lessons and small, meaningful experiments. Notice what happens when you try something."],
  ["03", "Reflect", "Make sense of what you learn through reflection, a journal, and your Life Map."],
  ["04", "Build", "Choose a next step that fits your life. Learn entrepreneurial skills, explore work or education, create something, or contribute to your community."],
];

function PublicHome() {
  const { hash } = useLocation();
  useEffect(() => {
    if (hash === "#entrepalooza") document.getElementById("entrepalooza")?.scrollIntoView({ block: "start" });
  }, [hash]);
  return (
    <div className="space-y-12 sm:space-y-16">
      <section className="relative isolate overflow-hidden rounded-[1.75rem] bg-[#352344] px-6 py-12 text-[#F5F1EA] sm:px-10 md:px-14 md:py-16">
        <div aria-hidden="true" className="pointer-events-none absolute -right-28 -top-20 h-80 w-80 rounded-full border border-[#E9A23B]/35" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-6 h-56 w-56 rounded-full border border-[#C9A6DE]/35" />
        <div className="relative grid items-end gap-9 md:grid-cols-[1.25fr_.75fr]">
          <div>
            <p className="text-sm font-semibold tracking-wide text-[#E9A23B]">Build Otherwise · Houston, Texas</p>
            <h1 className="mt-5 max-w-[16ch] text-[clamp(2.5rem,6vw,4.5rem)] leading-[1.02] tracking-tight text-[#F5F1EA]">Build a life that feels like your own.</h1>
            <p className="mt-5 max-w-[58ch] text-[18px] leading-relaxed text-[#F5F1EA]/90">
              Build Otherwise is an emerging educational initiative helping adults discover their interests and strengths, cultivate sustainable motivation, and explore meaningful directions through experience and community.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#entrepalooza" className={publicPrimary}>Explore Entrepalooza <ArrowRight className="h-4 w-4" aria-hidden="true" /></a>
              <a href="#collaborate" className="inline-flex min-h-[48px] items-center justify-center rounded-lg border border-[#F5F1EA]/60 px-5 py-3 text-[15px] font-semibold text-[#F5F1EA] hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#E9A23B]">Work with us</a>
            </div>
          </div>
          <aside className="relative rounded-2xl border border-[#F5F1EA]/25 bg-white/5 p-5 sm:p-6" aria-label="Current development stage">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#E9A23B]">Where we are now</p>
            <p className="mt-3 text-xl font-semibold leading-snug text-[#F5F1EA]">Preparing our first participant pilot.</p>
            <p className="mt-2 text-[15px] leading-relaxed text-[#F5F1EA]/85">A digital learning platform and curriculum are in development. We welcome researchers, educators, community partners and people who want to shape what comes next.</p>
          </aside>
        </div>
      </section>

      <section id="purpose" className="grid gap-5 md:grid-cols-[.85fr_1.15fr] md:gap-12">
        <div>
          <p className="workbook-label">Why Build Otherwise exists</p>
          <h2 className="mt-2 text-[clamp(1.8rem,3vw,2.75rem)] leading-tight">What if we had room to discover who we are?</h2>
        </div>
        <div className="space-y-4 text-[17px] leading-relaxed text-muted-foreground">
          <p>Life can teach us to define ourselves by expectations, responsibilities, judgments and the things we have had to do to get by. Over time, it can become difficult to distinguish what we genuinely enjoy from what we have learned to do out of necessity.</p>
          <p>We believe education can create room for curiosity, independent thinking and meaningful participation. Our aim is to help people recognize possibilities, experience them firsthand, and make choices that reflect their own values.</p>
          <Link className="inline-flex min-h-[44px] items-center gap-2 font-semibold text-accent-ink underline underline-offset-4" to="/about">Our story and principles <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
        </div>
      </section>

      <section id="entrepalooza" className="scroll-mt-24 space-y-6">
        <div className="border-t border-border pt-8">
          <p className="workbook-label">Our first program</p>
          <h2 className="mt-2 text-[clamp(2rem,4vw,3.25rem)]">Entrepalooza</h2>
          <p className="mt-3 max-w-[75ch] text-[18px] leading-relaxed text-muted-foreground">A guided, self-paced learning experience for people who want something different, even if they don't yet know what that is. It brings together self-discovery, experiential learning, entrepreneurial thinking and reflection.</p>
        </div>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PATHS.map(([number, title, description]) => (
            <li key={number} className="flex flex-col rounded-2xl border border-border bg-card p-5">
              <span className="text-sm font-bold text-accent-ink">{number}</span>
              <h3 className="mt-4 text-xl">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{description}</p>
            </li>
          ))}
        </ol>
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
          <p className="workbook-label">A small example</p>
          <h3 className="mt-2 text-xl">You like solving problems, but what kind?</h3>
          <p className="mt-3 max-w-[70ch] text-muted-foreground">Imagine choosing how to make a community event more welcoming: talking with newcomers, designing signs, organizing materials, or finding a better way to set up the space. Try something, then reflect on what drew you to it and what felt like obligation. What would you choose to explore next?</p>
          <p className="mt-3 text-sm text-muted-foreground">This illustrative activity shows the kind of experience we are exploring, rather than an assessment or a prediction of your personality.</p>
        </div>
        <div className="rounded-2xl bg-primary-wash p-6 sm:p-8">
          <h3 className="text-xl">Who it's for</h3>
          <p className="mt-2 max-w-[75ch] text-muted-foreground">Adults exploring a different direction, including people changing careers, pursuing education, in recovery or reentry, parents, caregivers, homemakers, and anyone who wants to discover what matters to them.</p>
          <h3 className="mt-5 text-xl">Inside the workbook</h3>
          <p className="mt-2 max-w-[75ch] text-muted-foreground">Guided lessons, a journal and Life Map, and practical entrepreneurial thinking help you explore possibilities and keep track of what you learn. There are no grades or personality scores; you can pause, skip, and return.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/getting-started" className={publicPrimary}>Open the workbook <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
        </div>
        <p className="text-sm text-muted-foreground">An account is needed to save your learning progress. The educational workbook is not therapy or crisis support, and it does not promise employment, income or business outcomes. Avoid sharing confidential information with AI tools.</p>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl bg-primary-wash p-6 sm:p-8">
          <p className="workbook-label">Scars to Strategy</p>
          <h2 className="mt-2">Your experience has value.</h2>
          <p className="mt-3 text-muted-foreground">Our underlying framework makes room for unconventional strengths and skills developed through lived experience. Hardship is never a requirement, and no one owes us their story.</p>
        </div>
        <div className="rounded-2xl bg-accent p-6 sm:p-8">
          <p className="workbook-label">Harmonious passion</p>
          <h2 className="mt-2">Make space for what matters.</h2>
          <p className="mt-3 text-muted-foreground">We are interested in motivation that fits alongside the rest of life. Entrepreneurship is a valuable path, and so are employment, education, creativity, caregiving, rest and community contribution.</p>
        </div>
      </section>

      <section id="collaborate" className="rounded-2xl border border-border bg-card p-6 sm:p-10">
        <div className="grid gap-8 md:grid-cols-[1.1fr_.9fr]">
          <div>
            <p className="workbook-label">Build with us</p>
            <h2 className="mt-2 text-[clamp(1.8rem,3vw,2.75rem)]">We’re looking for people who care about this work.</h2>
            <p className="mt-4 text-muted-foreground">I'm Ashley Zeck, the founder of Build Otherwise. I've been independently researching identity, motivation and experiential learning while developing Entrepalooza. I want to build this with people who bring different experiences, questions and expertise to the table.</p>
            <p className="mt-3 text-muted-foreground">Our first pilot will test whether the learning experience is useful, accessible and supportive of participants' own decisions. We have not yet established outcomes or demonstrated program effectiveness.</p>
          </div>
          <div className="space-y-4">
            {[
              ["Researchers & educators", "Help refine the learning design and establish meaningful evaluation."],
              ["Community organizations", "Explore how this could complement your work and respond to local priorities."],
              ["Potential participants & collaborators", "Share your perspective, try the workbook, or help shape the next iteration."],
            ].map(([title,description]) => (
              <div key={title} className="border-l-2 border-primary pl-4">
                <h3 className="text-base">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
              </div>
            ))}
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/get-involved" className={publicPrimary}>Let's connect <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            </div>
          </div>
        </div>
      </section>
      <section className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
        <div><p className="font-semibold text-foreground">Curious about what’s next?</p><p className="text-sm text-muted-foreground">Follow the development of Build Otherwise and Entrepalooza.</p></div>
        <a href={INTEREST_FORM} target="_blank" rel="noopener noreferrer" className={publicSecondary}>Join the interest list <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a>
      </section>
    </div>
  );
}

/** Dedicated workbook page: module progress and resources. */
function MemberWorkbook() {
  const { modules, lessonsByOrder, orderedLessons, loading } = useCurriculum();
  const { answers, states } = useWorkbook();
  const map = useLifeMap();
  const [pick] = useStore(MAP_PICK_KEY, {});
  const mapPlaced = lifeMapHasEntries(map, pick);

  const progress = usePacedProgress({ modules, lessonsByOrder, answers, states });

  /** The welcome is done. Module 1 comes next. The Life Map is optional and never holds anything shut. */
  const next = useMemo(() => {
    return orderedLessons.find((lesson) => isWorkbookLesson(lesson) && !stepComplete(lesson, answers, states)) || null;
  }, [orderedLessons, answers, states]);

  const started = orderedLessons.some((lesson) => isWorkbookLesson(lesson) && stepComplete(lesson, answers, states));
  const liveModules = modules.filter((module) => module.status === "live" && module.kind !== "orientation");
  const nextModule = next ? modules.find((module) => module.order === next.module_order) : null;


  const toolLink = "flex min-h-[44px] items-start gap-3 rounded-xl border border-border bg-card p-4 text-left transition hover:bg-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

  return (
    <div className="dashboard-plum space-y-10">
      <header><p className="workbook-label">Learn and explore</p><h1 className="mt-1">Your Workbook</h1><p className="mt-2 text-muted-foreground">Choose a lesson, return to a previous idea, or continue where you left off.</p></header>
      {loading && <p role="status">Loading your workbook…</p>}
      {!loading && next && <section aria-label="Recommended learning path" className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <p className="workbook-label">Recommended learning path</p>
        <h2 className="mt-2 text-xl">{next.title}</h2>
        <p className="mt-2 max-w-[65ch] text-sm text-muted-foreground">The sequence builds from noticing interests to learning through experience, understanding your conditions, checking your assumptions, and finding what fits. You can open any available lesson whenever it is useful.</p>
        <Link to={`/lesson/${next.code}`} className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground">{started ? "Continue the suggested path" : "Start the suggested path"} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
      </section>}
      <section aria-labelledby="workbook">
        <p className="workbook-label">Your progress</p>
        <h2 id="workbook" tabIndex={-1} className="mt-1 text-[22px] outline-none">
          Explore the Workbook
        </h2>
        <ol className="mt-3 grid gap-2">
          {liveModules.map((module) => {
            const row = progress.byOrder[module.order];
            if (!row) return null;
            const pct = row.stepCount ? Math.round((row.writtenCount / row.stepCount) * 100) : 0;
            const status = moduleProgressLabel(row);
            const isCurrentModule = started && next && nextModule?.order === module.order;
            const content = (
              <span className="block">
                <span className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <span className="min-w-0">
                    <span className="block text-[13px] font-semibold text-accent-ink">{row.label}</span>
                    <span className="block text-[16px] leading-snug text-foreground">{module.title}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span aria-hidden="true" className={`text-[13px] font-medium ${status.muted ? "text-muted-faint" : "text-foreground"}`}>
                      {status.text}
                    </span>
                    <span className="sr-only">{moduleProgressDescription(row)}</span>
                    <span aria-hidden="true" className="h-2 w-20 overflow-hidden rounded-full bg-secondary sm:w-28">
                      <span className="block h-full rounded-full bg-accent-ink" style={{ width: `${pct}%` }} />
                    </span>
                  </span>
                </span>
                {isCurrentModule && (
                  <span className="mt-2 flex justify-end">
                    <span className="inline-flex rounded-md bg-primary-soft px-2.5 py-1.5 text-[12px] font-semibold leading-tight text-[hsl(277_34%_16%)]">
                      Continue →
                    </span>
                  </span>
                )}
              </span>
            );
            return (
              <li key={module.id || module.slug}>
                <Link
                  to={isCurrentModule ? `/lesson/${next.code}` : `/module/${module.slug}`}
                  className="block rounded-xl border border-border bg-card px-4 py-3 transition hover:bg-secondary"
                >
                  {content}
                </Link>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-[14px] leading-relaxed text-muted-faint">
          Move between activities, revisit earlier discoveries, or pick up where you left off.{" "}
          <Link to="/aspects" className="font-medium text-accent-ink underline underline-offset-2">
            How the workbook works
          </Link>
        </p>
      </section>


          <nav aria-label="Your tools">
            <ul className="grid gap-3 sm:grid-cols-2">
              <li>
                <Link to="/journal" className={toolLink}>
                  <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-accent-ink" aria-hidden="true" />
                  <span>
                    <span className="block font-semibold">Your Journal</span>
                    <span className="block text-[15px] text-muted-foreground">Notes you have saved.</span>
                  </span>
                </Link>
              </li>
              <li>
                <Link to="/map" className={toolLink}>
                  <Map className="mt-0.5 h-5 w-5 shrink-0 text-accent-ink" aria-hidden="true" />
                  <span>
                    <span className="block font-semibold">Your Life Map</span>
                    <span className="block text-[15px] text-muted-foreground">
                      {mapPlaced
                        ? "Recent places, activities, people, observations, and possible threads."
                        : "Look for connections among experiences, interests, and possibilities."}
                    </span>
                  </span>
                </Link>
              </li>
              <li>
                <Link to="/record" className={toolLink}>
                  <Compass className="mt-0.5 h-5 w-5 shrink-0 text-accent-ink" aria-hidden="true" />
                  <span>
                    <span className="block font-semibold">Discovery Record</span>
                    <span className="block text-[15px] text-muted-foreground">What you chose to keep.</span>
                  </span>
                </Link>
              </li>
              <li>
                <Link to="/tribe-threads" className={toolLink}>
                  <Users className="mt-0.5 h-5 w-5 shrink-0 text-accent-ink" aria-hidden="true" />
                  <span>
                    <span className="block font-semibold">Tribe Threads</span>
                    <span className="block text-[15px] text-muted-foreground">Share a discovery, ask a question, or offer a clue to peers—always optional.</span>
                  </span>
                </Link>
              </li>
            </ul>
          </nav>
      <PrivacyNote />
    </div>
  );
}

export default function CurriculumHome() {
  const { isAuthenticated, isLoadingAuth } = useAuth();
  /** Wait for the login check so a signed-in person never sees the front door flash first. */
  if (isLoadingAuth) return <div aria-busy="true" className="min-h-[60vh]" />;
  if (!isAuthenticated) return <PublicHome />;
  return <WorkbookGate><DiscoveryHome /></WorkbookGate>;
}

function DiscoveryHome() {
  const navigate = useNavigate();
  const location = useLocation();
  if (location.pathname === "/" && location.hash === "#workbook") return <Navigate to="/workbook" replace />;
  return <div className="dashboard-plum mx-auto max-w-4xl space-y-4">
    <DiscoveryStart onSkip={() => navigate("/workbook")} headingLevel="h1" />
  </div>;
}

export function WorkbookHome() {
  return <WorkbookGate><MemberWorkbook /></WorkbookGate>;
}
