import React, { useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { useSyncStatus } from "@/lib/accountSync";
import { getProgressUserId } from "@/lib/progressScope";
import { useStore, readStore, writeStore } from "@/lib/store";
import { useAnswers } from "@/lib/workbook";
import { supabase, USE_SUPABASE } from "@/api/supabaseCompat";
import { MessageCircle } from "lucide-react";
import { createDiscoveryConfirmed, listAllDiscoveryRecords, updateDiscoveryConfirmed } from "@/lib/discoveries";

export const SCENES = {
  "repair": {
    "scene": "A drawer keeps sticking even after someone has emptied it. The owner is ready to replace it.",
    "instincts": [
      "Check where it catches",
      "Look at how the runners fit together",
      "Ask the owner when it started"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "A shiny scrape appears on only one side of the drawer, halfway back.",
      "One runner is slightly lower than the other, although both look intact.",
      "The owner remembers it started immediately after they moved the cabinet."
    ]
  },
  "design": {
    "scene": "A notice for a neighborhood event is full of useful information, but people keep missing the date. You can change one thing.",
    "instincts": [
      "Make the date stand out",
      "Watch someone read it first",
      "Ask what the organizer most wants people to know"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "People notice the date now, but two still mistake the event for a weekly meeting.",
      "A reader looks at the colorful photo first and never reaches the date.",
      "The organizer says the most important thing is that people know admission is free."
    ]
  },
  "community": {
    "scene": "On a normal errand, you pass a small unmarked building with a line of twenty people wrapped around the corner waiting for the doors to open.",
    "instincts": [
      "Ask someone near the back of the line what they're waiting for",
      "Scan the building, the crowd, and small details to guess what it is",
      "Look up the address on your phone once you're down the block"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "They laugh and say they're not totally sure either—a friend texted them the address ten minutes ago.",
      "Several people are carrying canvas totes, and there's a faint smell of warm bread coming from a side vent.",
      "The address still shows up online as a vacant print shop that closed two years ago."
    ]
  },
  "nature": {
    "scene": "You notice two plants growing beside each other, but one looks very different. You have a moment to look closer.",
    "instincts": [
      "Compare their leaves",
      "Look for differences in light or water",
      "Find out what species they are"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "One plant has small holes along its leaf edges; the other has none.",
      "The healthier plant is shaded by a wall during the hottest part of the day.",
      "Both plants have the same species on their nursery labels."
    ]
  },
  "sound": {
    "scene": "A song playing from a small speaker sounds crisp from the kitchen, but muddy and muffled two steps away on the couch.",
    "instincts": [
      "Walk around the room to find where it sounds clearest",
      "Look at what's sitting between the speaker and the couch",
      "Ask someone else in the room if they hear the same difference"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "The vocals snap back into focus the moment you step out from behind the tall armchair.",
      "The speaker is tucked inside a deep bookshelf facing the kitchen doorway instead of the couch.",
      "They hear the muffled vocals too, but notice the bass actually sounds louder on the couch."
    ]
  },
  "making": {
    "scene": "A friend needs something to hold a phone upright and has several ordinary objects nearby. There is no need to buy anything.",
    "instincts": [
      "Try combining two objects",
      "Sketch a few possibilities",
      "Look for an existing object that already works"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "A folded piece of cardboard holds the phone until you tap the screen.",
      "Your sketch reveals the charging cable needs room underneath.",
      "An upside-down mug holds the phone, but hides the speaker."
    ]
  },
  "behavior": {
    "scene": "Two people get the same feedback; one feels encouraged and the other dismissed. You overhear both reactions.",
    "instincts": [
      "Compare the wording and context",
      "Imagine each person's perspective",
      "Ask what each expected to hear"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "The same words were spoken privately to one person and in front of a group to the other.",
      "One person treats the feedback as a useful tip; the other thought their effort had gone unnoticed.",
      "One expected advice while the other expected acknowledgement of what was already working."
    ]
  },
  "food": {
    "scene": "Two people use the same ingredients but get different results. You have a chance to find out why.",
    "instincts": [
      "Compare the method",
      "Ask what each person changed",
      "Look for the effect of one ingredient"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "One person stirred constantly; the other let the mixture sit for several minutes.",
      "Neither changed the ingredients, but one used them straight from the refrigerator.",
      "The same amount of flour was measured differently: scooped versus gently spooned."
    ]
  },
  "tech": {
    "scene": "A friend's phone keeps draining from full to dead by lunchtime, even though they barely used it.",
    "instincts": [
      "Check the battery settings to see what's running in the background",
      "Trace what changed right before the problem started",
      "Ask how they usually charge and use it during the morning"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "A single weather widget has been polling GPS nonstop for six hours straight.",
      "It started right after they moved into a downstairs apartment with almost no cell signal.",
      "They keep it plugged into a loose car charger that disconnects every time they hit a bump."
    ]
  },
  "stories": {
    "scene": "Two friends tell you about the exact same ten-minute power outage at a crowded grocery store—one makes it sound hilarious, the other makes it sound tense.",
    "instincts": [
      "Find the specific details both versions agree on",
      "Notice what each person left out to make their version work",
      "Ask a third person who was there what they remember"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "Both agree the automatic doors stopped halfway and someone shouted, but disagree on whether people laughed or froze.",
      "One skipped the part where a cart knocked over a stack of cans; the other skipped a clerk handing out small flashlights and cracking jokes.",
      "The third person barely noticed the drama—they spent the ten minutes chatting in the checkout line."
    ]
  },
  "systems": {
    "scene": "A group keeps missing deliveries even though everyone is working hard. The same mix-up happens twice.",
    "instincts": [
      "Trace where information gets lost",
      "Ask each person how the process works",
      "Sketch a simpler sequence"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "The delivery note is marked complete before the recipient receives it.",
      "Each person follows a different version of the same checklist.",
      "Removing one handoff exposes a missing piece of information nobody had been collecting."
    ]
  },
  "movement": {
    "scene": "You watch someone effortlessly carry a heavy, awkward box up a narrow flight of stairs that you've always struggled with.",
    "instincts": [
      "Notice where they're placing their hands and weight",
      "Try the same grip with a lighter box to feel the difference",
      "Ask them what trick they're using to keep their balance"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "They tilt the box diagonally against their hip so they can still see the steps ahead.",
      "Shifting the weight closer to your torso immediately takes the strain off your forearms.",
      "They say the secret isn't strength—it's pausing for half a second at the landing to reset their footing."
    ]
  },
  "services": {
    "scene": "A neighbor is trying to sign up for a local utility-bill discount, but found three different websites with conflicting rules. You have ten minutes to help.",
    "instincts": [
      "Check which page is the official one and when it was updated",
      "List the two or three requirements side by side",
      "Ask what part of the form is actually holding them up"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "Two pages are outdated blog summaries from three years ago; the official utility page has simpler rules.",
      "Putting them side by side shows the income limit was raised this year, so they qualify.",
      "They say the rules aren't the issue—the portal asks for a PDF of a bill they only get on paper."
    ]
  },
  "organizing": {
    "scene": "A small kitchen counter is crowded every morning: the coffee mugs are hard to reach, and the keys keep getting lost. You have five minutes to make the space easier to use without buying anything.",
    "instincts": [
      "Watch how someone uses the counter",
      "Move the everyday items within easy reach",
      "Ask what keeps getting in the way"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "Someone sets the keys down while reaching for the coffee mug, so they land behind it.",
      "Moving the mugs closer frees space, but the kettle cord now crosses the busiest spot.",
      "The person who uses the counter most says the morning rush is the problem, not the number of objects."
    ]
  },
  "investigating": {
    "scene": "Two neighbors swear by completely different reasons why the streetlights on your block always flicker right after rain. Neither has actually checked.",
    "instincts": [
      "Watch the next time it rains to see which lights flicker first",
      "Look up how streetlights are wired on a city or utility map",
      "Ask someone who's lived on the block longer when it started"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "Only the three lights on the east side of the street flicker, always starting with the one by the storm drain.",
      "The utility map shows those poles share an older underground splice box.",
      "A neighbor down the street says it started right after a tree root was dug up two summers ago."
    ]
  },
  "own": {
    "scene": "Imagine a moment involving something you've wondered about. You have a chance to see a little more of how it works.",
    "instincts": [
      "Try a small part myself",
      "Watch how someone else approaches it",
      "Ask a question about what interests me"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "Trying the smallest piece reveals a step you had underestimated.",
      "Watching someone work reveals a little decision they make almost without pausing.",
      "The person you ask gives two plausible explanations, neither of which you had considered."
    ]
  }
};


const FALLBACK_TWISTS = {
  "repair": [
    "Compare the drawer with one that opens smoothly",
    "Check whether the scrape changes when the drawer is gently lifted"
  ],
  "design": [
    "Try showing the revised notice to someone new",
    "Compare what changes if the date and admission are placed together"
  ],
  "community": [
    "Stick around for two minutes to see what happens when the doors open",
    "Ask someone closer to the front how they heard about it"
  ],
  "nature": [
    "Look at a third plant nearby",
    "Watch how the conditions change later in the day"
  ],
  "sound": [
    "Pull the speaker two inches forward on the shelf",
    "Turn the speaker slightly toward the couch and compare"
  ],
  "making": [
    "Try using the phone with one hand",
    "Change just one part of the improvised stand"
  ],
  "behavior": [
    "Ask what each person wanted from the conversation",
    "Compare how the same feedback might land in private"
  ],
  "food": [
    "Repeat the method while changing only one variable",
    "Compare how each mixture looked before cooking"
  ],
  "tech": [
    "Turn off background refresh for that app and check an hour later",
    "Test whether switching to Wi-Fi calling stops the drain"
  ],
  "stories": [
    "Ask what happened right after the lights came back on",
    "Compare where each friend was standing in the store"
  ],
  "systems": [
    "Follow one order all the way through",
    "Try making the missing information visible at the handoff"
  ],
  "movement": [
    "Watch how they handle the tight turn at the top",
    "Notice how they set the box down without dropping it"
  ],
  "services": [
    "Check if the utility office accepts a phone photo of the paper bill",
    "Look for a phone number to complete the signup without uploading"
  ],
  "organizing": [
    "Try a designated place for keys",
    "Watch the morning routine before moving anything else"
  ],
  "investigating": [
    "Check if the same lights flicker on a windy dry night",
    "Look at the base of the first pole in daylight"
  ],
  "own": [
    "Try a tiny variation",
    "Look for a contrasting example"
  ]
};
const FALLBACK_OUTCOMES = {"repair":["The other drawer has evenly spaced runners.","The scrape stops when the front is lifted slightly."],"design":["They find the date but ask whether registration is required.","The two key details become visible at a glance."],"community":["Someone unlocks the door from inside and sets out a chalkboard sign with only three items written on it.","They point to a small flyer taped inside a nearby café window that you walked right past."],"nature":["A third plant in the shade has similar leaf markings.","By afternoon, one patch is much warmer than the other."],"sound":["The muddiness drops immediately. The shelf may have been affecting the sound.","The couch sounds clearer, though the kitchen loses a little volume."],"making":["The phone wobbles as soon as you touch the top corner.","A wider base solves the wobble without adding much material."],"behavior":["One wanted practical advice; the other wanted a chance to explain.","The public setting changes what each person thinks the feedback means."],"food":["Changing the resting time changes the texture.","The mixtures have noticeably different thickness before cooking."],"tech":["Battery drain drops from 20% an hour to 2%.","With Wi-Fi calling on, the phone stops hunting for a tower and stays cool."],"stories":["Everyone cheered when the lights returned, which may explain why one friend remembered it as fun.","The tense friend was near the stalled automatic doors; the other was in the checkout line beside the joking clerk."],"systems":["The order waits at a handoff nobody owns.","The next person spots the missing detail immediately."],"movement":["They pivot their feet first instead of twisting their back.","They bend their knees and let one corner touch down before releasing."],"services":["A clear photo of the paper bill works as long as the account number is visible.","The phone line lets them verify their account in three minutes with no upload."],"organizing":["The keys are easy to find until someone carries groceries in.","The busiest step is opening the door while holding a bag."],"investigating":["They stay completely steady in high wind, adding another clue that moisture might matter.","There's a small crack in the concrete collar right where rainwater pools."],"own":["A small variation changes the result more than expected.","The contrasting example makes a previously unnoticed detail visible."]};
const REPLAY_SCENES = {"repair":["A door squeaks only when it is nearly closed, even though its hinges were just cleaned.",["Listen near each hinge","Look for where the door rubs","Ask when the squeak began"],["The sound comes from the frame, not the hinges.","A thin line of paint has worn away at the bottom.","It began after a humid week."]],"design":["A café has a clear menu, but customers keep asking where to collect orders.",["Watch a new customer enter","Sketch a sign for pickup","Ask the barista what gets confused"],["Customers follow the first sign they notice.","A sign at eye level would be hidden by the queue.","The pickup spot changes at lunchtime."]],"services":["A local resource list offers three places to find help, but one is only open during working hours.",["Compare opening hours","Check how to make contact","Ask what would make it easier to visit"],["One location has evening appointments.","One number goes straight to a recorded menu.","A nearby bus stop has no service after dark."]],"making":["A small desk lamp tips over whenever its cord is moved.",["Look for a wider base","Sketch a cord guide","Try balancing it with an existing object"],["The base is heavier than it looks but unusually narrow.","The cord pulls against the very edge of the desk.","A small change in angle makes a large difference."]],"sound":["A speaker sounds clear in one room and muffled in another.",["Listen in the corners","Compare the room surfaces","Ask another person where it sounds best"],["The bass changes as you walk toward the wall.","One room has a thick rug and upholstered chairs.","Your listener notices speech clearly but misses the low notes."]],"nature":["A patch of flowers looks untouched except for a cluster of bent stems.",["Look for tracks","Compare where the stems bend","Watch the patch for a minute"],["Tiny marks lead away toward a hedge.","The stems bend at nearly the same height.","A bird lands nearby but avoids the cluster."]],"organizing":["A shared entryway has a pile of shoes and bags, but there is unused floor space beside the door.",["Watch where people put things","Try a different arrangement","Ask what people need on the way out"],["The unused space is behind the door when it opens.","A bag placed near the hooks blocks the walking route.","People need the keys before they put on their shoes."]],"community":["A free swap table has plenty of items but few visitors stop to browse.",["Ask a passerby what they think it is","Rearrange the items","Connect with another local group"],["A passerby thinks the items are for sale.","The most useful items are hidden at the back.","A nearby group is already planning a similar event."]],"investigating":["A clock loses time only on certain days.",["Compare when it happens","Look for a second explanation","Ask someone what they'd check"],["The clock never loses time on weekends.","One explanation fits the timing but not the amount lost.","Someone remembers the clock being moved each weekday."]],"own":["You find two different ways to approach something you are curious about, and one takes far less effort.",["Try the smallest version","Watch the two approaches","Ask why people choose each one"],["The smaller version reveals a detail you had missed.","Both approaches share one unexpected step.","The answer depends on what people want from the experience."]]};
const HISTORY = "curiositySceneHistory";
const SETTINGS = "curiositySceneSettings";
const inFlight = new Map();
const OTHER = "Something else / still curious";
const consentKey = id => "entrepalooza-ai-notice-v1:" + id;
const scoped = (key,userId) => key + "::user::" + userId;
const allHistory = userId => Object.values(readStore(scoped(HISTORY,userId),{}) || {});
function remember(userId,key,entry) {
  if (!userId || getProgressUserId() !== userId) return;
  const storeKey = scoped(HISTORY,userId);
  const old = readStore(storeKey,{}) || {};
  writeStore(HISTORY,{...old,[key]:{...entry,at:Date.now()}});
}
function legacyHistory(answers) {
  return Object.entries(SCENES).flatMap(([id,s])=>{
    const reaction=answers["M1-L1#scene-"+id];
    return reaction ? [{id,scene:s.scene,reaction,instincts:s.instincts}] : [];
  });
}
function priorScenes(userId,answers,sceneId) {
  const items=[...allHistory(userId).sort((a,b)=>b.at-a.at),...legacyHistory(answers)];
  // Recent scenes plus same-interest encounters first. Do not send journal or workbook free text.
  const ordered=[...items.filter(x=>x.id===sceneId),...items];
  const unique=new Map();
  for(const item of ordered) if(item.scene&&!unique.has(item.scene)) unique.set(item.scene,{scene:item.scene.slice(0,750),reaction:typeof item.reaction==="string"&&item.instincts?.includes(item.reaction)?item.reaction.slice(0,180):""});
  return [...unique.values()].slice(0,12);
}
async function generateScene(userId,key,title,id,topic,answers) {
  const requestKey=userId+":"+key;
  if (!inFlight.has(requestKey)) inFlight.set(requestKey,(async()=>{
    const {data:{session}}=await supabase.auth.getSession();
    if(!session?.access_token||session.user?.id!==userId) throw Error("Sign in again.");
    const prior=priorScenes(userId,answers,id);
    const response=await fetch("/api/discoveryCompanion",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify({mode:"curiosity_scene",title,topic,prior,sampleConsent:true})});
    const data=await response.json();
    if(!response.ok||!data.ok||!data.scene)throw Error("Couldn't prepare a fresh scene.");
    return data.scene;
  })().finally(()=>inFlight.delete(requestKey)));
  return inFlight.get(requestKey);
}
export function CuriosityScene({ id, title, scene, instincts, reflectionNote, savedReaction, onReaction, source="workbook", round=0, onScene, onNext }) {
  const {user,isAuthenticated}=useAuth();
  const userId=isAuthenticated&&user?.id?String(user.id):"";
  const sync=useSyncStatus();
  const answers=useAnswers();
  useStore(HISTORY,{});
  useStore(SETTINGS,{});
  const settings=userId?readStore(scoped(SETTINGS,userId),{}):{};
  const key=source+":"+id+":"+round;
  const example=SCENES[id]||SCENES.own;
  const alternate = id==="nature" && source==="quick" ? {scene:"On a walk, you find a patch of bare ground surrounded by tiny round holes. A few ants move in and out, but one hole is much larger than the others. What would you investigate?",instincts:["Watch which creatures enter each hole","Compare the soil around the holes","Look up what makes holes that size"],consequences:["You notice the ants avoid the largest hole.","The soil by the larger opening is piled in a different shape.","You find several possible explanations, but none is confirmed."],reflectionNote:"Which clue would you want to follow?"} : id==="nature" && source==="sampler" ? {scene:"After a rainstorm, a sidewalk is covered in earthworms, but the grass beside it is almost empty. You have a few minutes to look for clues.",instincts:["Compare the ground on both sides","Watch where the worms move","Look up why worms surface after rain"],consequences:["The edge of the grass is still soaked with water.","Some worms move toward shade rather than back into the soil.","You find several explanations involving moisture and movement."],reflectionNote:"What would help you distinguish those explanations?"} : null;
  const fallback=alternate||{scene:scene||example.scene,instincts:instincts||example.instincts,reflectionNote:"",consequences:example.reflectionNotes};
  // For a non-AI replay, deal an unused built-in encounter instead of repeating the same card.
  const alternative=REPLAY_SCENES[id];
  const previouslySeen=userId&&allHistory(userId).some(x=>x.scene===fallback.scene);
  const defaultScene=round>0&&previouslySeen&&alternative?{scene:alternative[0],instincts:alternative[1],consequences:alternative[2],reflectionNote:""}:fallback;
  const stored=userId&&getProgressUserId()===userId?readStore(scoped(HISTORY,userId),{})?.[key]:null;
  const obsoleteCommunity=Boolean(stored&&!stored.ai&&!stored.reaction&&["A neighborhood starts a free tool-sharing group. People are offering tools, but others keep buying the same ones because they don't know what's available. Someone wants to change that.","Two explanations are offered for why a familiar object stopped working. Neither has been checked yet.","You see a simple movement demonstrated three different ways. Each version has a different rhythm and purpose.","A familiar sound changes when you move across a room. You have a chance to find out what changed.","Two people describe the same strange incident in completely different ways. You could turn it into a short account.","A calendar app keeps showing an event at the wrong local time. Someone wants to understand what happened.","A neighbor has found three pages about a service but cannot tell which one applies. You have time to help them make sense of it.","A shared noticeboard has requests for help, offers, and events tangled together. Someone wants to make it more useful."].includes(stored.scene));
  const current=obsoleteCommunity?defaultScene:stored||defaultScene;
  const [localReaction,setLocalReaction]=useState("");
  const [own,setOwn]=useState("");
  const [second,setSecond]=useState("");
  const [saving,setSaving]=useState(false);
  const [saveStatus,setSaveStatus]=useState("");
  const ownText=stored?.ownText??own;
  const secondChoice=stored?.secondChoice??second;
  const reaction=stored?.reaction??savedReaction??localReaction;
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [topic,setTopic]=useState("");
  const [expanded,setExpanded]=useState(false);
  const [consent,setConsent]=useState(()=>{try{return Boolean(userId&&localStorage.getItem(consentKey(userId))==="yes");}catch{return false;}});
  const [attempted,setAttempted]=useState("");
  useEffect(()=>{setSaveStatus("");setError("");},[key]);
  const aiAvailable=Boolean(USE_SUPABASE&&userId);
  const ready=Boolean(userId&&sync!=="loading"&&sync!=="idle");
  useEffect(()=>{const refresh=()=>{try{setConsent(Boolean(userId&&localStorage.getItem(consentKey(userId))==="yes"));}catch{setConsent(false);}};refresh();window.addEventListener("entrepalooza:ai-consent",refresh);return()=>window.removeEventListener("entrepalooza:ai-consent",refresh);},[userId]);
  function accept(){
    try{localStorage.setItem(consentKey(userId),"yes");}catch{}
    setConsent(true);window.dispatchEvent(new Event("entrepalooza:ai-consent"));
  }
  function install(value,reacted=""){
    remember(userId,key,{...value,id,source,round,reaction:reacted});
  }
  async function fresh(nextTopic=settings?.topic||""){
    if(!aiAvailable||!ready||busy||!consent)return;
    const requestUser=userId;
    setBusy(true);setError("");setAttempted(key);
    try{
      const result=await generateScene(requestUser,key,title,id,nextTopic,answers);
      if(getProgressUserId()!==requestUser)return;
      // Never overwrite a reaction or an already generated scene on a background response.
      const latest=readStore(scoped(HISTORY,requestUser),{})?.[key];
      if(latest?.reaction||latest?.ai)return;
      if(latest)remember(requestUser,key+":earlier",latest);
      install({...result,ai:true});
      setExpanded(false);
    }catch{if(getProgressUserId()===requestUser)setError("A fresh scene couldn't load. You can try again or use this example.");}
    finally{setBusy(false);}
  }
  // A scene is recorded even if it was opened and skipped. Existing answers are preserved.
  useEffect(()=>{
    if(!ready||(stored&&!obsoleteCommunity))return;
    if(aiAvailable&&settings?.enabled&&consent&&!savedReaction&&attempted!==key)return;
    if(busy)return; // generate first, rather than recording a scene not displayed
    install(defaultScene,savedReaction||"");
  },[ready,key,stored,settings?.enabled,consent,savedReaction,attempted,busy,obsoleteCommunity]);
  useEffect(()=>{
    if(aiAvailable&&ready&&consent&&settings?.enabled&&!stored&&!reaction&&!busy&&attempted!==key)fresh();
  },[ready,consent,settings?.enabled,key,stored?.ai,reaction,busy,attempted]);
  const setReaction=next=>{
    if(userId)install({...current,ownText:"",secondChoice:""},next);
    setOwn("");setSecond("");setSaveStatus("");
    if(onReaction)onReaction(next);else setLocalReaction(next);
  };
  const chat=()=>window.dispatchEvent(new CustomEvent("entrepalooza:companion",{detail:{intent:"curiosity",draft:"Let's explore "+title+" together. Here is the fictional moment: "+current.scene+(reaction?"\n\nMy initial reaction: "+reaction:"")+"\n\nHelp me investigate what catches my attention, with a small optional twist if useful."}}));
  const chosen=current.instincts.indexOf(reaction);
  const reveal = !current.ai && current.scene===example.scene ? example.reflectionNotes[chosen] : current.consequences?.[chosen];
  const fork = current.twists?.[chosen] || (chosen>=0 ? {prompt:"A little more to investigate. What would you try next?",options:current.scene===example.scene?(FALLBACK_TWISTS[id]||FALLBACK_TWISTS.own):["Look for a contrasting example","Change one condition and compare"],outcomes:current.scene===example.scene?FALLBACK_OUTCOMES[id]:undefined} : null);
  const updateExtra=(patch)=>{if(userId)install({...current,...patch},reaction);};
  async function keepSpark(){
    if(!userId||saving||!reaction||(reaction===OTHER&&!ownText.trim()))return;
    setSaving(true);setSaveStatus("");
    try{
      const sparkKey=key;
      const records=await listAllDiscoveryRecords();
      if(getProgressUserId()!==userId)return;
      const previous=records.find(r=>r.source?.spark_key===sparkKey);
      const fields={title,body:reaction===OTHER?"In an imagined situation, I noticed: "+ownText.trim():"In an imagined situation, I was drawn to: "+reaction+(secondChoice?". Next I wanted to: "+secondChoice:""),context:{happened:"Fictional curiosity scene: "+current.scene,meaning:"My imagined reaction: "+(reaction===OTHER?ownText:reaction)+(secondChoice?" | Next: "+secondChoice:"")},source:{type:"curiosity_scene",label:"Curiosity scene",scene_id:id,spark_key:sparkKey}};
      if(previous)await updateDiscoveryConfirmed(previous.id,fields);else await createDiscoveryConfirmed(fields);
      if(getProgressUserId()===userId)setSaveStatus("Kept in your Discovery Record.");
    }catch{setSaveStatus("Couldn't save just yet. Try again.");}
    finally{setSaving(false);}
  }
  const loading=busy||(aiAvailable&&ready&&consent&&settings?.enabled&&!stored&&!reaction&&attempted!==key);
  useEffect(()=>{onScene?.(loading?null:current);},[current.scene,stored?.reaction,loading]);
  return <div className="mt-3 min-w-0 space-y-3 rounded-xl bg-secondary/60 p-4 break-words">
    {loading?<p role="status" className="text-sm text-muted-foreground">Preparing a fresh situation for you…</p>:<>
      <p className="text-[14px] font-semibold text-accent-ink">{current.ai?"Imagine this · AI-generated":"Imagine this"}</p>
      <p className="text-[16px] leading-relaxed text-foreground">{current.scene}</p>
      <p className="text-[15px] font-medium">What would you try first?</p>
      <div role="group" aria-label="Possible reactions" className="grid gap-2">
        {[...current.instincts,OTHER].map(choice=><button key={choice} type="button" aria-pressed={reaction===choice} onClick={()=>setReaction(reaction===choice?"":choice)} className={`min-h-[44px] rounded-lg border p-3 text-left text-[15px] break-words ${reaction===choice?"border-accent-ink bg-accent-ink text-primary-foreground":"border-input bg-card hover:bg-muted"}`}>{choice}</button>)}
      </div>
      {reaction===OTHER?<label className="block text-sm font-medium">What caught your attention instead?<input className="mt-1 w-full rounded-lg border bg-card px-3 py-2 text-[16px]" value={ownText} maxLength={250} onChange={e=>{setOwn(e.target.value);updateExtra({ownText:e.target.value});setSaveStatus("");}} /></label>:chosen>=0?<div className="space-y-3 rounded-lg border border-border bg-card p-3">
        <p className="font-semibold text-accent-ink">Here's what you discover</p>
        <p role="status" className="text-[15px] leading-relaxed">{reveal}</p>
        {fork?<div className="space-y-2"><p className="text-sm font-medium">{fork.prompt}</p><div className="grid gap-2">{fork.options.map((option,i)=><button key={option} type="button" aria-pressed={secondChoice===option} className={`rounded-lg border p-2 min-h-[44px] text-left text-sm ${secondChoice===option?"border-accent-ink bg-secondary":"border-input"}`} onClick={()=>{const next=secondChoice===option?"":option;setSecond(next);updateExtra({secondChoice:next});setSaveStatus("");}}>{option}</button>)}</div>{secondChoice?<p className="text-sm text-muted-foreground">{fork.outcomes?.[fork.options.indexOf(secondChoice)]||"That gives you a new question to investigate. You can keep this thread or try something else."}</p>:null}</div>:null}
      </div>:null}
      {reaction&&userId?<div className="space-y-1"><button type="button" disabled={saving||saveStatus==="Kept in your Discovery Record."||(reaction===OTHER&&!ownText.trim())} onClick={keepSpark} className="rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50">{saving?"Keeping…":saveStatus==="Kept in your Discovery Record."?"Spark kept":"Keep this spark"}</button>{saveStatus?<p role="status" className="text-sm">{saveStatus}</p>:null}</div>:null}
      <button type="button" onClick={chat} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-input bg-card px-4 text-[15px] font-medium hover:bg-muted"><MessageCircle className="h-4 w-4" aria-hidden="true"/> Explore in chat</button>
    </>}
    {onNext?<button type="button" onClick={onNext} disabled={saving||loading} className="min-h-[44px] rounded-lg border px-4 py-2 text-sm font-medium">Try another scene</button>:null}
    {aiAvailable?<div className="space-y-2 border-t border-border pt-2">
      {!settings?.enabled?<button type="button" className="text-sm text-accent-ink underline" onClick={()=>{setTopic(settings?.topic||"");setExpanded(x=>!x)}}>{expanded?"Close":"Make my scenes personal"}</button>:<div className="flex flex-wrap gap-x-4 gap-y-1 text-sm"><button type="button" className="text-accent-ink underline" onClick={()=>{setTopic(settings?.topic||"");setExpanded(x=>!x)}}>Scene preferences</button>{!reaction&&!current.ai&&!loading?<button type="button" className="text-accent-ink underline" onClick={()=>fresh()}>Try a fresh example</button>:null}</div>}
      {expanded?<div className="space-y-2">
        <label className="block text-sm">What are you curious about? (optional)<input value={topic} onChange={e=>setTopic(e.target.value)} maxLength={300} className="mt-1 w-full rounded-lg border bg-card p-2 text-[16px]" placeholder="A general interest, like gardening or design"/></label>
        <p className="text-xs text-muted-foreground">Gemini uses your chosen topic, earlier fictional scenes and the options you tapped to make new scenes. It won't receive your journal or private notes. Your scene history stays with your account.</p>
        {!consent?<label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={consent} onChange={e=>{if(e.target.checked)accept();}}/><span>I’m 18 or older. I’ll use non-personal, non-confidential examples. Google Gemini may use what I send to improve its services. <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer" className="underline">Data terms</a></span></label>:null}
        <button type="button" disabled={!ready||!consent||busy} className="rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-50" onClick={()=>{writeStore(SETTINGS,{enabled:true,topic:topic.trim()});setExpanded(false);if(!reaction&&!current.ai)fresh(topic.trim());}}>Use personalized scenes</button>
        {settings?.enabled?<button type="button" className="ml-3 text-sm underline" onClick={()=>{writeStore(SETTINGS,{enabled:false,topic:settings.topic||""});setExpanded(false);}}>Turn off for new scenes</button>:null}
      </div>:null}
      {error?<p role="status" className="text-sm text-muted-foreground">{error}</p>:null}
    </div>:null}
  </div>;
}
