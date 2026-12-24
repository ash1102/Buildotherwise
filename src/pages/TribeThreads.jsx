import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import useCurriculum from "@/hooks/useCurriculum";
import { groupBy, loadTribeReplies, loadTribeThreads, moduleTitle, subscribeTribeReplies } from "@/lib/library";
import { supabase } from "@/api/supabaseCompat";
import { CommunityProfileCard } from "@/pages/Account";
import ThreadCard from "@/components/tribe/ThreadCard";

export default function TribeThreads() {
  const [searchParams] = useSearchParams();
  const linkedLesson = searchParams.get("lesson");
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
  const laterThreads = threads.filter((thread) => thread.status === "coming_later");
  const openOrders = [...new Set(openThreads.map((thread) => thread.module_order))].sort((a, b) => a - b);
  const busy = loading || curriculumLoading;

  useEffect(() => {
    if (busy || !linkedLesson) return;
    const target = document.getElementById("lesson-thread");
    if (target) target.scrollIntoView({ block: "start" });
  }, [busy, linkedLesson]);

  return (
    <div className="space-y-8">
      <header className="border-b border-border pb-5">
        <p className="workbook-label">Peer conversation</p>
        <h1 className="mt-2">Tribe Threads</h1>
        <p className="mt-3 max-w-[68ch] text-[17px] leading-relaxed text-muted-foreground">
          A thread is one peer practice from the curriculum, opened up for the group. Each one shows the practice, the
          prompt, and what others noticed. Answer in your own words, or just read. Taking part is optional, and a short
          reply counts as much as a long one.
        </p>
        <p className="mt-3 max-w-[68ch] text-[16px] leading-relaxed text-muted-faint">
          Everyone in your group can read replies, and they are posted with your name. Your Conversation Journal is
          separate and stays private. Nothing from it is posted here. A reply only exists if you write one on this page.
        </p>
        <p className="mt-3 max-w-[68ch] text-[16px] leading-relaxed text-muted-foreground">
          Before replying to someone, you may want to read{" "}
          <Link to="/lesson/O.3" className="font-medium text-accent-ink underline underline-offset-2">
            How we give feedback
          </Link>
          . It’s optional.
        </p>
      </header>

      <nav className="flex flex-wrap gap-3" aria-label="Community navigation"><Link to="/tribe-threads" className="text-accent-ink underline">Discussions</Link><Link to="/tribe-threads?view=people" className="text-accent-ink underline">People</Link><Link to="/account" className="text-accent-ink underline">My profile</Link></nav>
      {nudge ? <aside role="status" className="rounded-lg border border-border bg-card p-3 flex flex-wrap gap-3 items-center"><p className="flex-1 text-sm">Want other people to get to know you? Add an optional community introduction, what you’re looking for and what you can share.</p><Link to="/account" className="font-medium text-accent-ink underline">Set up my profile</Link><button type="button" className="text-sm underline" onClick={dismissNudge}>Dismiss</button></aside> : null}
      {ping && !showPeople ? <p className="rounded-lg border border-border bg-card p-3 text-sm">Choose a discussion to say hello to {ping}. Nothing is sent until you post.</p> : null}
      {showPeople ? <section className="space-y-3"><h2 className="text-xl">{memberId ? "Community profile" : "Meet people"}</h2>{peopleLoading ? <p>Loading profiles…</p> : peopleError ? <p role="alert">{peopleError}</p> : people.length ? people.map(profile=><CommunityProfileCard key={profile.user_id} profile={profile}/>) : <p>{memberId?"This participant hasn’t shared a community profile.":"No community profiles have been shared yet."}</p>}</section> : busy ? (
        <p className="py-8 text-[16px] text-muted-faint">Opening the threads…</p>
      ) : threads.length === 0 ? (
        <p className="rounded-xl border border-dashed border-input bg-card p-5 text-[16px] leading-relaxed text-muted-foreground">
          No threads yet. When the peer practices are published, each one appears here with its prompt and the group's
          replies.
        </p>
      ) : (
        <div className="space-y-10">
          {openOrders.map((order) => (
            <section key={order}>
              <h2 className="text-[20px]">{moduleTitle(modules, order)}</h2>
              <div className="mt-3 space-y-5">
                {openThreads
                  .filter((thread) => thread.module_order === order)
                  .map((thread) => (
                    <div key={thread.id} id={thread.lesson_code === linkedLesson ? "lesson-thread" : undefined} className="scroll-mt-28">
                      <ThreadCard
                        thread={thread}
                        moduleLabel={thread.lesson_code ? `${thread.lesson_code}, peer practice` : "Peer practice"}
                        replies={repliesByThread.get(thread.id) || []}
                        user={user}
                        onChanged={refreshReplies} onPosted={posted} ping={ping}
                      />
                    </div>
                  ))}
              </div>
            </section>
          ))}

          {laterThreads.length ? (
            <section>
              <h2 className="text-[20px]">Not open yet</h2>
              <p className="mt-2 max-w-[68ch] text-[16px] leading-relaxed text-muted-foreground">
                The part of the program that brings the group together is still being written. These threads will open
                when those steps are published.
              </p>
              <div className="mt-3 space-y-5">
                {laterThreads.map((thread) => (
                  <ThreadCard
                    key={thread.id}
                    thread={thread}
                    moduleLabel={moduleTitle(modules, thread.module_order)}
                    replies={repliesByThread.get(thread.id) || []}
                    user={user}
                    onChanged={refreshReplies} onPosted={posted} ping={ping}
                  />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}