import React,{useState} from "react";
import {useAuth} from "@/lib/AuthContext";
import {useStore,readStore,writeStore} from "@/lib/store";
import {getProgressUserId} from "@/lib/progressScope";
import {createDiscoveryConfirmed,listAllDiscoveryRecords,updateDiscoveryConfirmed} from "@/lib/discoveries";

const KEY="curiositySceneHistory";
const AREAS={
  "repair": {
    "title": "Why does this drawer stick?",
    "intro": "The drawer slides easily for most of the way, then catches. It does the same thing when empty. Look underneath it.",
    "clue": "Drawer alignment model",
    "parts": [
      [
        "Remove the drawer",
        "A shiny scrape runs along its right side, near the back."
      ],
      [
        "Compare the tracks",
        "The right track curves inward near the rear screw."
      ],
      [
        "Look at the cabinet",
        "The opening itself measures the same at the front and back."
      ]
    ],
    "control": [
      "Move the right track",
      "As found",
      "Straightened"
    ],
    "views": [
      "The narrow gap disappears near the back.",
      "The gap stays open all the way along both sides."
    ],
    "source": "Illustrated fictional mechanism, not repair instructions"
  },
  "making": {
    "title": "A phone stand that tips when you touch it",
    "intro": "A phone sits on a homemade cardboard stand. It stays up until someone taps near the top. Change the support and compare.",
    "clue": "Phone stand model",
    "parts": [
      [
        "Check the base",
        "The narrow cardboard foot ends just beneath the phone."
      ],
      [
        "Look from the side",
        "The phone leans back beyond the narrow foot."
      ],
      [
        "Notice the cable",
        "The charging lead pulls sideways when it is moved."
      ]
    ],
    "control": [
      "Change the base",
      "Short foot",
      "Longer foot"
    ],
    "views": [
      "The phone's weight line falls close to the back edge.",
      "The same phone's weight line now falls well inside the base."
    ],
    "source": "Illustrated balance model"
  },
  "design": {
    "title": "Why did everyone miss the time?",
    "intro": "Two notices advertise the same garden open day. A visitor wants to know when it starts. Compare the layouts yourself.",
    "clue": "Two arrangements of the same fictional notice",
    "parts": [
      [
        "Look for the time",
        "The date and time are present in both layouts."
      ],
      [
        "Look for the cost",
        "Admission is free in both layouts."
      ],
      [
        "Look for the place",
        "Oak Street is unchanged; only type size and spacing differ."
      ]
    ],
    "control": [
      "Switch the notice",
      "Original",
      "Rearranged"
    ],
    "views": [
      "All four lines compete for attention.",
      "The date is now the largest line; what became less prominent?"
    ],
    "source": "Fictional design comparison"
  },
  "organizing": {
    "title": "Why do the keys keep going missing?",
    "intro": "Every morning a person makes tea, grabs their keys and leaves. Compare two ways of arranging the same counter.",
    "clue": "Counter layout model",
    "parts": [
      [
        "Trace the morning route",
        "The keys are dropped on the nearest empty surface while reaching for a mug."
      ],
      [
        "Find the missing keys",
        "They are behind the mugs, not in a different room."
      ],
      [
        "Inspect the kettle",
        "The outlet is on the left; moving the kettle farther away leaves its cord across the counter."
      ]
    ],
    "control": [
      "Arrange the same objects",
      "As found",
      "Clear a route"
    ],
    "views": [
      "The keys sit behind the mugs; the cord crosses the work area.",
      "There is a separate landing spot for keys and a clear route to the mugs."
    ],
    "source": "Fictional layout comparison"
  },
  "systems": {
    "title": "A delivery is complete. So where is it?",
    "intro": "A package has not arrived, but the tracking page says complete. Open the records and compare their timestamps.",
    "clue": "Fictional delivery history",
    "parts": [
      [
        "9:00 · Dispatch",
        "The sender scans the parcel as it leaves."
      ],
      [
        "9:05 · Complete",
        "The delivery system marks the parcel complete when the driver accepts it."
      ],
      [
        "9:20 · Message",
        "The recipient asks where the parcel is. No arrival scan exists."
      ]
    ],
    "control": [
      "Change what counts as complete",
      "Driver accepts",
      "Recipient confirms"
    ],
    "views": [
      "9:05 — Complete, even though no arrival was recorded.",
      "9:20 — In transit. Completion requires an arrival confirmation."
    ],
    "source": "Fictional workflow comparison"
  },
  "food": {
    "title": "Two apple slices, two different colors",
    "intro": "Someone cuts two slices from the same apple. One is brushed with lemon juice. Look at both immediately, then check again later.",
    "clue": "Illustrated apple comparison",
    "parts": [
      [
        "Check the cut",
        "Both slices came from the same apple and were cut at the same time."
      ],
      [
        "Look at the treatment",
        "Only the second slice was brushed with lemon juice."
      ],
      [
        "Explore what changed",
        "Contact with oxygen allows enzymes to brown cut apple. Lemon juice can slow that reaction."
      ]
    ],
    "control": [
      "Look again",
      "Just cut",
      "After sitting"
    ],
    "views": [
      "Both surfaces are pale.",
      "The untreated surface darkens while the lemon-treated slice stays lighter."
    ],
    "source": "Conceptual illustration; actual results vary"
  },
  "movement": {
    "title": "What happens when you lean past your feet?",
    "intro": "This figure is standing still. Shift its weight and watch the dotted line relative to the support beneath its feet.",
    "clue": "Simplified balance diagram",
    "parts": [
      [
        "Look at the feet",
        "The feet define the support area in this view."
      ],
      [
        "Find the dotted line",
        "It represents the approximate line of the figure's weight."
      ],
      [
        "Compare the positions",
        "A figure whose weight line falls outside its support will need to shift or step to avoid tipping."
      ]
    ],
    "control": [
      "Shift weight",
      "Centered",
      "Leaning"
    ],
    "views": [
      "The dotted line falls between the feet.",
      "The dotted line is beyond the support area."
    ],
    "source": "Conceptual illustration, not exercise instruction"
  },
  "stories": {
    "title": "The same ten minutes, two different stories",
    "intro": "Two friends describe a grocery store power outage. Read one version and then put them side by side.",
    "clue": "Fictional eyewitness accounts",
    "parts": [
      [
        "Where was the first person?",
        "In a back aisle with no windows."
      ],
      [
        "Where was the second person?",
        "In the checkout line by the glass entrance."
      ],
      [
        "Compare the shared details",
        "Both remember the automatic doors stopping halfway and the lights eventually returning."
      ]
    ],
    "control": [
      "Read the accounts",
      "One witness",
      "Both witnesses"
    ],
    "views": [
      "The first witness describes a frightening interruption.",
      "The second describes an unexpectedly funny moment. Both could be reporting honestly."
    ],
    "source": "Fictional narrative comparison"
  },
  "services": {
    "title": "Three pages, one discount",
    "intro": "A neighbor has a paper utility bill and wants to find out how to apply for a fictional discount. Compare the actual information on each page.",
    "clue": "Fictional service notices",
    "parts": [
      [
        "Old blog · last year",
        "Applications require a PDF, according to an article published last year."
      ],
      [
        "Utility notice · this year",
        "A photo is accepted if the account number is visible."
      ],
      [
        "Phone help · this year",
        "Applicants can verify their account number over the phone."
      ]
    ],
    "control": [
      "Compare application circumstances",
      "Has a PDF",
      "Paper bill only"
    ],
    "views": [
      "The current official online route accepts a PDF.",
      "The current official notice permits a photo or phone verification. A missing PDF is not necessarily a barrier."
    ],
    "source": "Fictional service example, not real eligibility advice"
  },
  "investigating": {
    "title": "Why do only three streetlights flicker?",
    "intro": "A neighbor says the wind causes the streetlights to flicker. Another thinks it is rain. Compare the locations and observations.",
    "clue": "Fictional streetlight map",
    "parts": [
      [
        "Check the weather log",
        "Dry and windy: all six steady. After rain: three flicker."
      ],
      [
        "Compare locations",
        "All three are on the east side; the west-side lights remain steady."
      ],
      [
        "Look at the shared route",
        "The affected lights share an underground supply route. Its condition has not been verified."
      ]
    ],
    "control": [
      "Compare observations",
      "All lights",
      "After rain"
    ],
    "views": [
      "The six lights are spread along both sides of the street.",
      "Only the east-side lights flicker. What would help distinguish possible shared causes?"
    ],
    "source": "Fictional map; report real electrical faults to the utility"
  },
  "community": {
    "title": "What brings people to this old storefront?",
    "intro": "On your usual route you notice a queue outside a shop that has been empty for years. Look at the clues without having to approach anyone.",
    "clue": "Fictional neighborhood storefront",
    "parts": [
      [
        "Read the window",
        "The old shop name is still painted on the glass. A handwritten sign says 'Saturdays, 9–11'."
      ],
      [
        "Look at what people carry",
        "Some people have empty tote bags; others are bringing boxes of produce."
      ],
      [
        "Look at the doorway",
        "A volunteer sets out a sign: 'Take what you need. Bring what you can.'"
      ]
    ],
    "control": [
      "Watch the storefront",
      "Before opening",
      "Doors open"
    ],
    "views": [
      "The queue is gathering around a closed, unmarked storefront.",
      "People trade vegetables, bread and spare household supplies. Nobody is at a checkout."
    ],
    "source": "Fictional local observation"
  }
};
function useClueState(id,source="workbook",round=0,initial={}){
  const {user,isAuthenticated}=useAuth();const uid=isAuthenticated&&user?.id?String(user.id):"";
  const key=source+":inspect-"+id+":"+round;const scoped=uid?KEY+"::user::"+uid:"";
  useStore(KEY,{});
  const saved=uid&&getProgressUserId()===uid?readStore(scoped,{})?.[key]:null;
  const [local,setLocal]=useState(initial);
  const value=saved||local;
  function patch(delta){const next={...value,...delta,id,source,round,scene:delta.scene||value.scene||("Interactive clue: "+id),at:Date.now()};setLocal(next);if(uid&&getProgressUserId()===uid){writeStore(KEY,{...readStore(scoped,{}),[key]:next});}}
  return {uid,key,value,patch};
}
function openChat(draft){window.dispatchEvent(new CustomEvent("entrepalooza:companion",{detail:{intent:"curiosity",draft}}));}
function Exit({id,title,description,state,onNext,onReaction,canKeep=true}){
  const {uid,key,value,patch}=state;const note=value.note||"";
  const [busy,setBusy]=useState(false);const [status,setStatus]=useState("");
  React.useEffect(()=>{setStatus("");},[description]);
  async function keep(){if(!uid||busy||(!canKeep&&!note.trim()))return;setBusy(true);setStatus("");try{const rows=await listAllDiscoveryRecords();if(getProgressUserId()!==uid)return;const previous=rows.find(x=>x.source?.spark_key===key);const fields={title,body:note.trim()||description,context:{happened:description,meaning:note.trim()},source:{type:"curiosity_scene",label:"Inspectable Clues",scene_id:id,spark_key:key}};if(previous)await updateDiscoveryConfirmed(previous.id,fields);else await createDiscoveryConfirmed(fields);if(getProgressUserId()===uid){onReaction?.(note.trim()||description);setStatus("Kept in your Discovery Record.");}}catch{setStatus("Could not save yet. Your words are still here.");}finally{setBusy(false);}}
  return <div className="space-y-3 border-t pt-4"><label className="block text-sm">Anything catch your attention? (optional)<textarea className="mt-1 block w-full min-w-0 rounded-lg border bg-background p-3 text-[16px]" rows={2} value={note} onChange={e=>{patch({note:e.target.value});setStatus("");}} placeholder="A thought or question…"/></label><div className="flex flex-wrap gap-2">{uid?<button type="button" disabled={busy||(!canKeep&&!note.trim())||status==="Kept in your Discovery Record."} onClick={keep} className="min-h-[44px] rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">{busy?"Keeping…":"Keep my discovery"}</button>:null}<button type="button" className="min-h-[44px] rounded-lg border px-3 py-2 text-sm" onClick={()=>openChat([description,note.trim()?"My thought: "+note.trim():"","Help me explore what is interesting here, with a concrete example or demonstration."].filter(Boolean).join("\n\n"))}>Explore in chat</button>{onNext?<button type="button" className="min-h-[44px] rounded-lg border px-3 py-2 text-sm" onClick={onNext}>{id==="nature"?"Explore the light again":id==="own"?"Start with another clue":"Try another discovery"}</button>:null}</div>{status?<p role="status" className="text-sm">{status}</p>:null}</div>;
}
const Chip=({active,children,onClick})=><button type="button" aria-pressed={active} onClick={onClick} className={`min-h-[44px] rounded-lg border px-3 py-2 text-left text-sm ${active?"bg-accent-ink text-primary-foreground border-accent-ink":"bg-card border-input hover:bg-secondary"}`}>{children}</button>;
function Frame({title,intro,children}){return <section className="mt-3 w-full min-w-0 max-w-full space-y-4 rounded-2xl border bg-card p-4 sm:p-5"><p className="text-xs font-semibold uppercase tracking-wide text-accent-ink">Inspectable Clue</p><h3 className="font-heading text-2xl">{title}</h3><p className="text-[15px] text-muted-foreground">{intro}</p>{children}</section>;}
export function NatureClue({source,round,onNext,onReaction}){
 const state=useClueState("nature",source,round,{light:"left",day:0});const {value,patch}=state;const side=value.light||"left",day=Number(value.day)||0;const bend=side==="left"?-1:side==="right"?1:0;const x=160+bend*day*12;const tipY=112-day*10;
 return <Frame title="What happens if you move the light?" intro="A seedling is growing beside a window. Before it grows any further, move the light to a different position and advance the days. Compare the changes.">
 <svg viewBox="0 0 320 220" className="block w-full max-w-lg mx-auto rounded-xl bg-secondary/50 overflow-hidden" role="img" aria-label={"Conceptual plant model: light on "+side+", day "+day}>
 <rect x="0" y="175" width="320" height="45" fill="#82624c"/><rect x="125" y="177" width="70" height="30" rx="4" fill="#bd875b"/><circle cx={side==="left"?40:side==="right"?280:160} cy="38" r="19" fill="#e9a23b"/><path d={`M160 178 Q160 135 ${x} ${tipY}`} stroke="#63835a" strokeWidth="7" fill="none" strokeLinecap="round"/><ellipse cx={x-12} cy={tipY+17} rx="24" ry="11" transform={`rotate(-25 ${x-12} ${tipY+17})`} fill="#739c69"/><ellipse cx={x+13} cy={tipY-1} rx="23" ry="10" transform={`rotate(27 ${x+13} ${tipY-1})`} fill="#99b77d"/><text x="12" y="18" fontSize="12" fill="currentColor">Day {day}</text></svg>
 <div className="flex flex-wrap gap-2">{["left","above","right"].map(p=><Chip key={p} active={side===p} onClick={()=>patch({light:p,day:0})}>Light {p==="above"?"above":"from the "+p}</Chip>)}</div>
 <label className="block text-sm">Advance through the days: {day}<input aria-label="Days of growth" className="block w-full accent-primary" type="range" min="0" max="5" step="1" value={day} onChange={e=>patch({day:Number(e.target.value)})}/></label>
 <p className="text-sm" role="status">{day===0?"Move the day slider to see what changes.":bend===0?"With light above, the illustrated shoot grows upward.":"The illustrated shoot bends toward the light as its shaded side grows faster."}</p><p className="text-xs text-muted-foreground">Conceptual illustration, not measured plant growth. Many shoots respond to directional light through unequal growth. <a href="https://openstax.org/books/biology-2e/pages/30-6-plant-sensory-systems-and-responses" target="_blank" rel="noreferrer" className="underline">Learn about phototropism</a>.</p>
 <Exit id="nature" title="How plants sense light" canKeep={day>0} state={state} onNext={onNext} onReaction={onReaction} description={"Viewed a plant-growth illustration: light "+side+", day "+day+"."}/></Frame>;
}
export function SoundClue({source,round,onNext,onReaction}){
 const state=useClueState("sound",source,round,{freq:"low",barrier:true});const {value,patch}=state;const high=value.freq==="high",barrier=value.barrier!==false;
 return <Frame title="Why does the bass reach around a wall?" intro="A speaker and listener are separated by a partial wall. Compare the high and low notes, and see what changes when the wall is removed.">
 <svg viewBox="0 0 340 190" className="block w-full max-w-lg mx-auto rounded-xl bg-secondary/50" role="img" aria-label={(high?"Short":"Long")+" wavelength schematic, wall "+(barrier?"present":"removed")}>
 <rect x="18" y="77" width="20" height="36" rx="3" fill="#e9a23b"/><text x="9" y="66" fontSize="11" fill="currentColor">Source</text>
 {(high?[30,47,64,81,98,115]:[42,80,118]).map(r=><path key={r} d={`M 40 ${95-r} A ${r} ${r} 0 0 1 40 ${95+r}`} fill="none" stroke="#c9a6de" strokeWidth="2" opacity=".8" />)}
 {barrier?<rect x="150" y="0" width="13" height="122" rx="2" fill="#857b8d"/>:null}
 {(high?[25,44,63,82,101]:[35,75,115]).map((r,i)=><path key={r} d={barrier?`M 163 132 Q ${163+r} ${132-(high?r*0.18:r*0.8)} ${163+r} ${132+r*.22}`:`M ${163+r} 28 Q ${179+r} 95 ${163+r} 162`} stroke="#c9a6de" strokeWidth="2" fill="none" opacity={barrier&&high?0.35:0.85}/>)}
 <circle cx="285" cy="49" r="8" fill="#e9a23b"/><text x="259" y="34" fontSize="11" fill="currentColor">Listener</text></svg>
 <div className="flex flex-wrap gap-2"><Chip active={!high} onClick={()=>patch({freq:"low",changed:true})}>Longer wavelength · lower pitch</Chip><Chip active={high} onClick={()=>patch({freq:"high",changed:true})}>Shorter wavelength · higher pitch</Chip><Chip active={barrier} onClick={()=>patch({barrier:!barrier,changed:true})}>{barrier?"Remove the wall":"Put the wall back"}</Chip></div>
 <p role="status" className="text-sm">{!barrier?"The direct path is open in this diagram.":high?"Shorter waves bend less around an obstacle of this size. The listener lies more in its shadow.":"Longer waves tend to spread farther around obstacles of comparable size."}</p><p className="text-xs text-muted-foreground">Silent, simplified wave illustration, not a measured acoustic simulation. <a href="https://openstax.org/books/physics/pages/17-1-understanding-diffraction-and-interference" target="_blank" rel="noreferrer" className="underline">Learn about diffraction</a>.</p><Exit id="sound" title="How spaces shape sound" canKeep={Boolean(value.changed)} state={state} onNext={onNext} onReaction={onReaction} description={"Viewed the sound-wave illustration: "+(high?"shorter":"longer")+" wavelengths, "+(barrier?"wall present":"wall removed")+"."}/></Frame>;
}
function MiniVisual({id,mode}){
 const v=Boolean(mode);
 if(id==="stories")return <div className="grid gap-2 sm:grid-cols-2"><blockquote className="rounded-lg border bg-secondary/40 p-3 text-sm"><p className="text-xs font-medium text-muted-foreground">Witness 1</p><p className="mt-1">“The lights went out, a cart crashed into a stack of cans, and someone shouted. I couldn’t see the exit clearly.”</p></blockquote>{v?<blockquote className="rounded-lg border bg-secondary/40 p-3 text-sm"><p className="text-xs font-medium text-muted-foreground">Witness 2</p><p className="mt-1">“The lights went out and a clerk handed out little flashlights. They started cracking jokes and everyone in my line was laughing.”</p></blockquote>:null}</div>;
 if(id==="systems")return <ol className="space-y-2 rounded-lg border p-3 text-sm"><li>9:00 · Package leaves sender</li><li className="font-medium">9:05 · {v?"In transit":"Complete"}</li><li>9:20 · Recipient: “Where is my package?”</li><li className="text-muted-foreground">Arrival scan: none</li></ol>;
 if(id==="services")return <div className="space-y-2 rounded-lg border p-3 text-sm"><p className="font-medium">Your document: {v?"paper bill":"PDF bill"}</p><p>Last year’s blog: PDF required</p><p>This year’s utility notice: photo or PDF</p><p>Phone help: verify account number</p></div>;
 if(id==="community")return <div className="rounded-lg border bg-secondary/40 p-3 text-sm"><div className="mx-auto max-w-[240px] rounded-t-xl border-2 border-accent-ink p-3 text-center"><p className="text-xs font-semibold">OLD PRINT SHOP</p><p className="mt-2 text-sm">{v?"Take what you need. Bring what you can.":"Saturdays · 9–11"}</p><div className="mt-2 flex justify-center gap-2" aria-label={v?"Open storefront":"Closed storefront"}><div className="h-16 w-12 rounded border bg-card"/><div className={"h-16 w-12 rounded border "+(v?"bg-background":"bg-secondary")}/></div></div><p className="mt-2 text-center">{v?"A table of produce, bread and supplies":"A queue with empty bags and boxes"}</p></div>;
 if(id==="design")return <div className={`rounded-lg border p-4 bg-secondary/40 ${v?"space-y-2":"space-y-1 text-sm"}`}><p className={v?"font-semibold text-lg":""}>Neighborhood garden open day</p><p className={v?"text-2xl font-bold text-accent-ink":""}>Saturday · 10 am</p><p className={v?"font-semibold":""}>Free admission</p><p>Oak Street · bring a friend</p></div>;
 if(id==="food")return <svg viewBox="0 0 300 120" className="block w-full rounded-lg bg-secondary/40" role="img" aria-label={v?"Illustrated browned apple and lighter lemon-treated apple":"Two freshly cut apple slices"}>{[75,225].map((cx,i)=><g key={cx}><ellipse cx={cx} cy="50" rx="39" ry="36" fill={v&&i===0?"#b78955":"#fff1c9"} stroke="#b45643" strokeWidth="5"/><text x={cx} y="105" textAnchor="middle" fontSize="12" fill="currentColor">{i?"With lemon":"Untreated"}</text></g>)}</svg>;
 if(id==="investigating")return <svg viewBox="0 0 300 120" className="block w-full rounded-lg bg-secondary/40" role="img" aria-label="Fictional streetlight map"><rect x="115" y="8" width="70" height="103" fill="#746b7d" rx="5"/>{[40,110,180].map((x,i)=><g key={x}><circle cx="83" cy={23+i*36} r="9" fill={v?"#776b82":"#e9a23b"}/><circle cx="217" cy={23+i*36} r="9" fill="#e9a23b"/></g>)}{v?<path d="M217 23V95" stroke="#c9a6de" strokeWidth="3" strokeDasharray="4 4"/>:null}<text x="30" y="115" fontSize="11" fill="currentColor">West</text><text x="245" y="115" fontSize="11" fill="currentColor">East</text></svg>;
 if(id==="movement")return <svg viewBox="0 0 300 135" role="img" aria-label="Simplified standing figure and balance line" className="block w-full rounded-lg bg-secondary/40"><rect x="110" y="112" width="80" height="9" rx="4" fill="#e9a23b"/><circle cx={v?207:150} cy="26" r="12" fill="#c9a6de"/><path d={v?"M207 40L162 75L130 112M162 75L177 112":"M150 40V75L130 112M150 75L177 112"} stroke="#c9a6de" strokeWidth="7" fill="none" strokeLinecap="round"/><path d={v?"M195 42V120":"M150 42V120"} stroke="#e9a23b" strokeDasharray="4 4" strokeWidth="2"/></svg>;
 if(id==="repair"||id==="making"||id==="organizing")return <svg viewBox="0 0 300 130" role="img" aria-label="Simplified layout comparison" className="block w-full rounded-lg bg-secondary/40">{id==="repair"?<><rect x="35" y="15" width="230" height="100" rx="4" fill="none" stroke="#c9a6de" strokeWidth="3"/><rect x="58" y="30" width="185" height="70" rx="3" fill="#a685c1"/><path d="M47 18V110" stroke="#e9a23b" strokeWidth="6"/><path d={v?"M253 18V110":"M243 18L253 110"} stroke="#e9a23b" strokeWidth="6"/><text x="150" y="119" textAnchor="middle" fontSize="10" fill="currentColor">Back</text></>:id==="making"?<><rect x={v?70:120} y="105" width={v?160:60} height="10" fill="#e9a23b"/><rect x="127" y="20" width="45" height="87" rx="5" fill="#c9a6de" transform="rotate(27 150 105)"/><path d="M170 25V115" stroke="#e9a23b" strokeWidth="2" strokeDasharray="4 3"/><text x="175" y="15" fontSize="10" fill="currentColor">Weight line</text></>:<><rect x="25" y="20" width="250" height="95" rx="4" fill="#877887"/><rect x={v?40:115} y="30" width="52" height="55" rx="6" fill="#e9a23b"/><circle cx={v?143:145} cy={v?62:97} r="18" fill="#c9a6de"/><rect x={v?210:132} y="35" width="28" height="16" rx="5" fill="#eee1cc"/><path d={v?"M91 50H30":"M169 68H267"} stroke="#3d3046" strokeWidth="3"/><text x={v?66:141} y="57" textAnchor="middle" fontSize="11" fill="#352b39">Kettle</text><text x={v?143:145} y={v?65:100} textAnchor="middle" fontSize="10" fill="#352b39">Mug</text><text x={v?224:146} y="46" textAnchor="middle" fontSize="9" fill="#352b39">Keys</text></>}</svg>;
 return null;
}
export function InspectArtifact({id,source,round,onNext,onReaction}){
 const a=AREAS[id];const state=useClueState(id,source,round,{mode:0,opened:[]});const {value,patch}=state;const mode=value.mode===1?1:0;const opened=value.opened||[];const interacted=Boolean(value.changed||opened.length);
 return <Frame title={a.title} intro={a.intro}><MiniVisual id={id} mode={mode}/><div className="flex flex-wrap gap-2"><span className="w-full text-sm font-medium">{a.control[0]}</span>{a.control.slice(1).map((label,i)=><Chip key={label} active={mode===i} onClick={()=>patch({mode:i,changed:true})}>{label}</Chip>)}</div><p role="status" className="text-sm">{interacted?a.views[mode]:"Look closely, then compare or open a detail."}</p><div className="space-y-2">{a.parts.map(([label,detail],i)=><div key={label} className="rounded-lg border p-3"><button type="button" aria-expanded={opened.includes(i)} className="min-h-[44px] w-full text-left text-sm font-semibold text-accent-ink" onClick={()=>patch({opened:opened.includes(i)?opened.filter(x=>x!==i):[...opened,i]})}>{label} {opened.includes(i)?"−":"+"}</button>{opened.includes(i)?<p className="mt-2 text-sm leading-relaxed">{detail}</p>:null}</div>)}</div><p className="text-xs text-muted-foreground">{a.source}</p><Exit id={id} title={a.title} state={state} onNext={onNext} onReaction={onReaction} canKeep={interacted} description={"Explored "+a.clue+". "+a.control[mode+1]+": "+a.views[mode]+(opened.length?" Inspected: "+opened.map(i=>a.parts[i]?.[1]).filter(Boolean).join(" "):"")}/></Frame>;
}
export const ARTIFACT_IDS=Object.keys(AREAS);
export function OwnClue({source,round,onNext,generate}){
 const state=useClueState("own",source,round,{topic:""});const {uid,value,patch}=state;const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [consent,setConsent]=useState(()=>{try{return !!uid&&localStorage.getItem("entrepalooza-ai-notice-v1:"+uid)==="yes";}catch{return false;}});
 const topic=value.topic||"";const scene=value.generated;const chosen=scene?.instincts?.indexOf(value.reaction);const fork=chosen>=0?scene?.twists?.[chosen]:null;
 async function run(){if(!uid||!consent||!topic.trim()||busy)return;setBusy(true);setError("");try{const result=await generate(uid,state.key+":"+topic.trim(),"Follow your own clue","own",topic.trim());if(getProgressUserId()===uid)patch({generated:result,scene:result.scene,reaction:"",second:""});}catch{setError("Couldn't prepare a new clue. You can explore your question in chat instead.");}finally{setBusy(false);}}
 return <Frame title="What would you like to understand?" intro="A question, a fascinating thing you've seen, or something you want to understand. Start there."><label className="block text-sm font-medium">Your curiosity<input className="mt-1 block w-full rounded-lg border bg-background p-3 text-[16px]" maxLength={300} disabled={busy} value={topic} onChange={e=>patch({topic:e.target.value,generated:null,reaction:"",second:""})} placeholder="What would you like to understand?"/></label>{uid&&!consent?<label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={consent} onChange={e=>{if(e.target.checked){try{localStorage.setItem("entrepalooza-ai-notice-v1:"+uid,"yes");}catch{}setConsent(true);window.dispatchEvent(new Event("entrepalooza:ai-consent"));}}}/><span>I’m 18 or older and agree to send my non-confidential topic and previous fictional scene history to Google Gemini. <a href="https://ai.google.dev/gemini-api/terms" className="underline" target="_blank" rel="noreferrer">AI data terms</a>.</span></label>:null}<div className="flex flex-wrap gap-2">{uid?<button type="button" disabled={!topic.trim()||!consent||busy} onClick={run} className="rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-50">{busy?"Preparing something to explore…":"Find me a clue"}</button>:null}<button type="button" disabled={!topic.trim()} onClick={()=>openChat("I'm curious about: "+topic.trim()+". Show me something concrete to examine. Let me choose what to investigate before explaining it.")} className="rounded-lg border px-4 py-2 text-sm disabled:opacity-50">Explore in chat</button></div>{error?<p role="status" className="text-sm">{error}</p>:null}{!scene&&onNext?<button type="button" onClick={onNext} disabled={busy} className="text-sm text-accent-ink underline">Start with another curiosity</button>:null}{scene?<div className="space-y-3 rounded-lg border p-3"><p className="text-xs text-accent-ink">AI-generated fictional situation</p><p>{scene.scene}</p>{scene.instincts.map((c,i)=><Chip key={c} active={value.reaction===c} onClick={()=>patch({reaction:c,second:""})}>{c}</Chip>)}{chosen>=0?<p role="status">{scene.consequences[chosen]}</p>:null}{fork?<div className="space-y-2"><p>{fork.prompt}</p>{fork.options.map(c=><Chip key={c} active={value.second===c} onClick={()=>patch({second:c})}>{c}</Chip>)}{value.second?<p>{fork.outcomes[fork.options.indexOf(value.second)]}</p>:null}</div>:null}<Exit id="own" canKeep={chosen>=0} state={state} title={topic} description={"Explored a fictional scenario about "+topic+". "+scene.scene+(chosen>=0?" What I examined: "+value.reaction+". "+scene.consequences[chosen]:"")+(fork&&value.second?" Next: "+value.second+". "+fork.outcomes[fork.options.indexOf(value.second)]:"")} onNext={onNext}/></div>:null}</Frame>;
}
