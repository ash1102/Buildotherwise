import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import useCurriculum from "@/hooks/useCurriculum";
import { groupBy, loadTribeReplies, loadTribeThreads, moduleTitle, subscribeTribeReplies } from "@/lib/library";
import { supabase } from "@/api/supabaseCompat";
import { CommunityProfileCard } from "@/pages/Account";
import { ArrowLeft, ArrowRight, MessageCircle, Search, Users, UserRound } from "lucide-react";
import ThreadCard from "@/components/tribe/ThreadCard";

const SAMPLE_REPLIES={
  "M1-L1":[["Renee","I watched my neighbor repair a lamp instead of replacing it. I ended up asking about everything inside it."],["Devon","My sister showed me how she lays out a garden. I thought plants were the interesting part, but I kept asking about the layout."]],
  "M1-L2":[["Sam","I spend a lot of time fixing things at work, but I realized I mostly want the problem to be over. At home I'm much more curious." ]],
  "M2-L2":[["Renee","I tried a short woodworking video. I stopped after the first step and still found out something useful."]],
  "M3-L2":[["Devon","Turning off the notifications made a huge difference when I was drawing. I want to see if it happens again on another day."]],
  "M4-L2":[["Sam","I thought I couldn't explain things clearly. I tried explaining a familiar repair to a friend with a sketch, and it went better than I expected."]],
  "M5-L3":[["Renee","I want to check whether I like helping people learn, or whether I just like knowing the answer myself. Maybe both."]]
};
const isPreview=typeof window!=="undefined" && /(^buildotherwise-(?:workbook|soft-plum)|^se-workbook-preview).*\.vercel\.app$/.test(window.location.hostname);

export default function TribeThreads() {
  const [searchParams] = useSearchParams();
  const linkedLesson = searchParams.get("lesson");
  const threadId = searchParams.get("thread");
  const [query,setQuery] = useState("");
  const [threadError,setThreadError] = useState("");
  const memberId = searchParams.get("member");
  const ping = searchParams.get("ping") || "";
  const [nudge,setNudge]=useState(false);
  const dismissNudge=()=>{setNudge(false);if(user?.id){try{localStorage.setItem("entrepalooza.profile-nudge."+user.id,"seen");}catch{}}};
  const showPeople = searchParams.get("view") === "people" || Boolean(memberId);
  const [people, setPeople] = useState([]);
  const [peopleError,setPeopleError] = useState("");
  const [peopleLoading,setPeopleLoading] = useState(false);
  useEffect(() => { if (!showPeople || !supabase) return; let active = true; setPeopleLoading(true); setPeopleError(""); let query = supabase.from("community_profile").select("user_id,display_name,introduction,interests,looking_for,can_offer,published,open_to_replies").eq("published",true).order("display_name"); if(memberId) query=query.eq("user_id",memberId); query.then(({data,error})=>{if(!active)return;setPeople(data||[]);setPeopleError(error?"Couldn’t load community profiles.":"");setPeopleLoading(false);});return()=>{active=false;}; },[showPeople,memberId]);
  const { modules, loading: curriculumLoading } = useCurriculum();
  const [threads, setThreads] = useState([]);
  const [replies, setReplies] = useState([]);
  const [user, setUser] = useState(null);
  const [testAccount,setTestAccount]=useState(false);
  useEffect(()=>{if(!isPreview||!supabase||!user?.id)return;let active=true;supabase.from("pilot_account_tag").select("is_test_account").eq("user_id",user.id).maybeSingle().then(({data})=>{if(active)setTestAccount(Boolean(data?.is_test_account));});return()=>{active=false;};},[user?.id]);
  const [loading, setLoading] = useState(true);

  const refreshReplies = useCallback(() => {
    loadTribeReplies().then(setReplies);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([loadTribeThreads(), loadTribeReplies()])
      .then(([threadRows, replyRows]) => {
        if (!active) return;
        setThreads(threadRows);
        setReplies(replyRows);
      })
      .catch(() => {if(active)setThreadError("Couldn't load the conversations. Refresh to try again.");})
      .finally(() => {
        if (active) setLoading(false);
      });
    const unsubscribe = subscribeTribeReplies(() => {
      if (active) refreshReplies();
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [refreshReplies]);

  useEffect(() => {
    base44.auth.isAuthenticated().then((authed) => {
      if (!authed) {
        setUser(null);
        return;
      }
      base44.auth
        .me()
        .then(async account => {
          if (supabase && account?.id) {
            const {data} = await supabase.from("community_profile").select("display_name,published").eq("user_id",account.id).maybeSingle();
            account = {...account, community_published:Boolean(data?.published)};
            if (data?.published && data.display_name) account = {...account, full_name:data.display_name};
          }
          setUser(account);
        })
        .catch(() => setUser(null));
    });
  }, []);

  const posted = () => { refreshReplies(); if(user?.id && !user.community_published){let seen=false;try{seen=localStorage.getItem("entrepalooza.profile-nudge."+user.id)==="seen";if(!seen)localStorage.setItem("entrepalooza.profile-nudge."+user.id,"seen");}catch{}if(!seen)setNudge(true);} };
  const repliesByThread = useMemo(() => groupBy(replies, "thread_id"), [replies]);
  const openThreads = threads.filter((thread) => thread.status !== "coming_later");
  const selectedThread = openThreads.find(t=>t.id===threadId) || (linkedLesson ? openThreads.find(t=>t.lesson_code===linkedLesson) : null);
  const search = query.trim().toLowerCase();
  const matches = values => !search || values.filter(Boolean).join(" ").toLowerCase().includes(search);
  const recent = thread => (repliesByThread.get(thread.id)||[]).reduce((latest,r)=>r.created_date>latest?r.created_date:latest,"");
  const visibleThreads = openThreads.filter(t=>matches([t.title,t.prompt,t.description,moduleTitle(modules,t.module_order)])).sort((a,b)=>recent(b).localeCompare(recent(a)) || a.order-b.order);
  const visiblePeople = people.filter(p=>matches([p.display_name,p.introduction,p.interests,p.looking_for,p.can_offer]));
  const busy = loading || curriculumLoading;

  useEffect(() => {
    if (busy || !selectedThread) return;
    const target = document.getElementById("lesson-thread");
    if (target) target.scrollIntoView({ block: "start" });
  }, [busy, selectedThread?.id]);


  const navClass = active => "inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium " + (active ? "bg-primary text-primary-foreground" : "border border-border bg-card text-foreground hover:bg-secondary");
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <p className="workbook-label">Community</p>
        <h1 className="mt-2">Tribe Threads</h1>
        <p className="mt-2 max-w-[58ch] text-[16px] leading-relaxed text-muted-foreground">Find people who share your curiosity, ask a question, or offer something you've learned. Come as you are.</p>
        <nav className="mt-4 flex flex-wrap gap-2" aria-label="Community navigation">
          <Link to="/tribe-threads" className={navClass(!showPeople)} onClick={()=>setQuery("")}><MessageCircle className="h-4 w-4" aria-hidden="true"/>Conversations</Link>
          <Link to="/tribe-threads?view=people" className={navClass(showPeople)} onClick={()=>setQuery("")}><Users className="h-4 w-4" aria-hidden="true"/>People</Link>
          <Link to="/account" className={navClass(false)}><UserRound className="h-4 w-4" aria-hidden="true"/>My profile</Link>
        </nav>
      </header>
      {nudge ? <aside role="status" className="rounded-xl border border-border bg-card p-4 space-y-2"><p>Want other participants to get to know you?</p><div className="flex flex-wrap gap-3 text-sm"><Link to="/account" className="font-medium text-accent-ink underline">Set up my profile</Link><button type="button" className="underline" onClick={dismissNudge}>Not now</button></div></aside> : null}
      {ping && !showPeople ? <p className="rounded-lg border border-border bg-card p-3 text-sm">Choose a conversation to say hello to {ping}. Nothing is sent until you post.</p> : null}
      {showPeople ? (
        <section className="space-y-4">
          {memberId ? <Link to="/tribe-threads?view=people" className="inline-flex min-h-[44px] items-center gap-2 text-accent-ink"><ArrowLeft className="h-4 w-4" aria-hidden="true"/>All people</Link> : null}
          <h2 className="text-xl">{memberId ? "Community profile" : "Find your people"}</h2>
          {!memberId ? <label className="flex items-center gap-2 rounded-xl border border-input bg-card px-3 py-2"><Search className="h-4 w-4 shrink-0" aria-hidden="true"/><input value={query} onChange={e=>setQuery(e.target.value)} className="w-full min-w-0 bg-transparent py-2 text-[16px] outline-none" placeholder="Search interests, needs, or names" aria-label="Search people"/></label> : null}
          {peopleLoading ? <p>Loading profiles…</p> : peopleError ? <p role="alert">{peopleError}</p> : visiblePeople.length ? <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">{visiblePeople.map(profile=><CommunityProfileCard key={profile.user_id} profile={profile}/>)}</div> :
            <div className="rounded-xl border border-dashed border-border p-4 space-y-2"><p>{memberId?"This participant hasn’t shared a community profile.":search?"No people match that search.":"The community is just getting started."}</p>{!memberId && !search ? <Link to="/account" className="text-accent-ink underline">Introduce yourself if you’d like</Link> : null}</div>}
        </section>
      ) : busy ? <p role="status" className="py-8 text-muted-foreground">Opening conversations…</p> : threadError ? <p role="alert">{threadError}</p> : selectedThread ? (
        <section id="lesson-thread" className="space-y-3 scroll-mt-28">
          <Link to={ping?"/tribe-threads?ping="+encodeURIComponent(ping):"/tribe-threads"} className="inline-flex min-h-[44px] items-center gap-2 text-accent-ink"><ArrowLeft className="h-4 w-4" aria-hidden="true"/>All conversations</Link>
          <ThreadCard examples={isPreview&&testAccount?SAMPLE_REPLIES[selectedThread.lesson_code]||[]:[]} thread={selectedThread} moduleLabel={moduleTitle(modules,selectedThread.module_order)} replies={repliesByThread.get(selectedThread.id)||[]} user={user} onChanged={refreshReplies} onPosted={posted} ping={ping}/>
        </section>
      ) : <section className="space-y-4">
        <div><h2 className="text-xl">Join a conversation</h2><p className="text-sm text-muted-foreground mt-1">Open a topic that catches your attention. Read along or add your perspective.</p></div>
        <label className="flex items-center gap-2 rounded-xl border border-input bg-card px-3 py-2"><Search className="h-4 w-4 shrink-0" aria-hidden="true"/><input value={query} onChange={e=>setQuery(e.target.value)} className="w-full min-w-0 bg-transparent py-2 text-[16px] outline-none" placeholder="Find a topic" aria-label="Search conversations"/></label>
        {visibleThreads.length ? <ul className="grid gap-3 sm:grid-cols-2">{visibleThreads.map(thread=>{
          const count=(repliesByThread.get(thread.id)||[]).length;const samples=isPreview&&testAccount?(SAMPLE_REPLIES[thread.lesson_code]||[]).length:0;
          return <li key={thread.id}><Link to={"/tribe-threads?thread="+encodeURIComponent(thread.id)+(ping?"&ping="+encodeURIComponent(ping):"")} className="block h-full rounded-xl border border-border bg-card p-4 transition hover:bg-secondary">
            <p className="text-xs font-medium text-accent-ink">{moduleTitle(modules,thread.module_order)}</p>
            <h3 className="mt-2 text-lg font-semibold leading-snug">{thread.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground line-clamp-2">{thread.prompt}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground"><span className="inline-flex gap-1.5 items-center"><MessageCircle className="h-4 w-4" aria-hidden="true"/>{count?count+" "+(count===1?"reply":"replies"):samples?samples+" sample replies":"Start the conversation"}</span><ArrowRight className="h-4 w-4 text-accent-ink" aria-hidden="true"/></div>
          </Link></li>;
        })}</ul> : <p className="rounded-xl border border-dashed border-border p-4">{search?"No conversations match your search.":"No conversations yet."}</p>}
      </section>}
    </div>
  );
}
