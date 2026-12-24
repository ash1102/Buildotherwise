import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { supabase } from "@/api/supabaseCompat";

const EMPTY = { display_name: "", introduction: "", interests: "", looking_for: "", can_offer: "", published: false, open_to_replies: false };
const FIELDS = [
  ["introduction", "A little about me", "Whatever you would like people to know about you."],
  ["interests", "Things I'm interested in", "Topics, hobbies, questions or activities you enjoy."],
  ["looking_for", "What I'm looking for", "People, knowledge, opportunities, support or experiences."],
  ["can_offer", "What I'd be happy to share", "Something you know, enjoy teaching, or can contribute."],
];
export function CommunityProfileCard({ profile }) {
  return <article className="rounded-xl border border-border bg-card p-4 space-y-3">
    <h3 className="text-lg font-semibold break-words">{profile.display_name}</h3>
    {profile.open_to_replies ? <Link to={`/tribe-threads?ping=${encodeURIComponent(profile.display_name)}`} className="inline-flex min-h-[44px] items-center text-accent-ink underline">Say hello in Tribe Threads</Link> : null}
    {FIELDS.map(([key,label]) => profile[key] ? <div key={key}><p className="text-sm font-medium text-accent-ink">{label}</p><p className="whitespace-pre-wrap break-words text-[15px]">{profile[key]}</p></div> : null)}
  </article>;
}

export default function Account() {
  const { user, checkUserAuth } = useAuth();
  const [name, setName] = useState(user?.full_name || "");
  const [profile, setProfile] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [participants, setParticipants] = useState([]);
  const [tags,setTags] = useState({});
  const [testAccount,setTestAccount] = useState(false);
  const [includeTests,setIncludeTests] = useState(false);
  const [tagError,setTagError] = useState("");
  const setTag = async (id, checked) => {
    const {error}=await supabase.from("pilot_account_tag").upsert({user_id:id,is_test_account:checked},{onConflict:"user_id"});
    if(error){setTagError("Could not update test flag. Try again.");return;}
    setTags(old=>({...old,[id]:checked}));if(id===user.id)setTestAccount(checked);setTagError("");
  };
  useEffect(() => {
    let active = true;
    if (!supabase || !user?.id) { setLoading(false); return; }
    setLoading(true);
    supabase.from("community_profile").select("*").eq("user_id", user.id).maybeSingle().then(({data,error}) => {
      if (!active) return;
      if (error) setStatus("Couldn't load your profile. Try refreshing.");
      else setProfile(data ? {...EMPTY, ...data} : {...EMPTY, display_name: user.full_name || ""});
      setName(user.full_name || "");
      setLoading(false);
    });
    supabase.from("pilot_account_tag").select("user_id,is_test_account").then(({data,error}) => {if(active && !error){setTags(Object.fromEntries((data||[]).map(row=>[row.user_id,row.is_test_account])));setTestAccount(Boolean(data?.find(row=>row.user_id===user.id)?.is_test_account));}});
    if (user.role === "admin") supabase.from("profiles").select("id,full_name,email,created_date,role").order("created_date",{ascending:false}).then(({data,error}) => { if (active && !error) setParticipants(data || []); });
    return () => { active = false; };
  }, [user?.id, user?.role]);
  const save = async e => {
    e.preventDefault(); if (!user?.id || !supabase || busy) return;
    setBusy(true); setStatus("");
    try {
      const cleanName = name.trim();
      if (!cleanName) throw new Error("Enter your name.");
      const record = Object.fromEntries(Object.keys(EMPTY).map(k => [k, typeof profile[k] === "string" ? profile[k].trim() : profile[k]]));
      if (record.published && !record.display_name) throw new Error("Choose a display name before sharing.");
      const {error: nameError} = await supabase.from("profiles").update({full_name:cleanName}).eq("id",user.id);
      if (nameError) throw nameError;
      const {error} = await supabase.from("community_profile").upsert({user_id:user.id,...record},{onConflict:"user_id"});
      if (error) throw error;
      setProfile({...EMPTY,...record});
      await checkUserAuth();
      setStatus("Your profile is saved.");
    } catch (error) { setStatus(error.message || "Couldn't save your profile."); }
    finally { setBusy(false); }
  };
  const field = (k,v) => setProfile(old=>({...old,[k]:v}));
  const input = "mt-1 block w-full rounded-lg border border-input bg-background p-3 text-[16px]";
  return <div className="space-y-6">
    <header><p className="workbook-label">Your account</p><h1 className="mt-1">Your profile</h1><p className="mt-2 text-muted-foreground">Tell people a little about yourself and find others who share your interests.</p></header>
    {loading ? <p>Opening your profile…</p> : <form onSubmit={save} className="space-y-5">
      <section className="rounded-xl border border-border bg-card p-4 space-y-3"><h2 className="text-xl">Account details</h2>
        <label className="block">Name<input className={input} value={name} onChange={e=>setName(e.target.value)} required maxLength={100} autoComplete="name" /></label>
        <p className="text-sm text-muted-foreground">Email: {user?.email}</p>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={testAccount} onChange={e=>setTag(user.id,e.target.checked)} /> This account is for a test or automated walkthrough</label>
        {tagError ? <p role="alert" className="text-sm">{tagError}</p> : null}
        <Link to="/settings" className="text-accent-ink underline">Password and data settings</Link>
      </section>
      <section className="rounded-xl border border-border bg-card p-4 space-y-4"><h2 className="text-xl">Community profile</h2>
        <p className="text-sm text-muted-foreground">Share only what you'd like other signed-in participants to see.</p>
        <label className="block">Display name<input className={input} value={profile.display_name} onChange={e=>field("display_name",e.target.value)} maxLength={100} /></label>
        {FIELDS.map(([key,label,hint]) => <label key={key} className="block font-medium">{label} <span className="text-sm font-normal text-muted-foreground">(optional)</span><span className="block text-sm font-normal text-muted-foreground">{hint}</span><textarea rows={3} className={input} value={profile[key]} onChange={e=>field(key,e.target.value)} maxLength={1000}/></label>)}
        <label className="flex items-start gap-2 text-sm"><input className="mt-1" type="checkbox" checked={profile.open_to_replies} onChange={e=>field("open_to_replies",e.target.checked)}/> I’m open to being mentioned in a Tribe Thread</label>
        <label className="flex items-start gap-2 text-sm"><input className="mt-1" type="checkbox" checked={profile.published} onChange={e=>field("published",e.target.checked)}/> Show my community profile to other signed-in participants</label>
        <button type="submit" disabled={busy} className="rounded-lg bg-primary px-4 py-3 font-medium text-primary-foreground disabled:opacity-50">{busy?"Saving…":"Save profile"}</button>
        <p role="status" className="text-sm">{status}</p>
      </section>
    </form>}
    {user?.role === "admin" ? <section className="rounded-xl border border-border bg-card p-4 space-y-3"><h2 className="text-xl">Participant accounts</h2><p className="text-sm text-muted-foreground">{participants.filter(p=>includeTests||!tags[p.id]).length} accounts · admin only</p><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={includeTests} onChange={e=>setIncludeTests(e.target.checked)}/> Include test accounts ({participants.filter(p=>tags[p.id]).length})</label>{participants.filter(p=>includeTests||!tags[p.id]).map(p=><div key={p.id} className="border-t border-border pt-3 break-words"><p className="font-medium">{p.full_name || "Name not set"}</p><p className="text-sm">{p.email}</p><p className="text-xs text-muted-foreground">{p.role} · Joined {p.created_date ? new Date(p.created_date).toLocaleDateString() : "Unknown"}</p><label className="flex items-center gap-2 text-sm mt-2"><input type="checkbox" checked={Boolean(tags[p.id])} onChange={e=>setTag(p.id,e.target.checked)}/> Test account</label></div>)}</section> : null}
    <Link to="/tribe-threads?view=people" className="inline-block text-accent-ink underline">Meet other participants</Link>
  </div>;
}
