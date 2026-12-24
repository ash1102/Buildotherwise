/** Starter nodes preserve the participant's own wording and source. No inferred connections. */
export function starterMap(records,answers,startingPoint) {
  const threads=[], placeless=[], seen=new Set();
  const add=(list,text,fields)=>{
    if(typeof text!=="string"||!text.trim()||/^Fictional:/i.test(text)||seen.has(text.trim()))return;
    seen.add(text.trim());
    list.push({id:"starter-"+(threads.length+placeless.length),text:text.trim(),entry_id:"",links:[],parent_choice:"standalone",...fields});
  };
  for(const entry of records||[]) {
    if(entry.decision==="Stop" || entry.decision==="Another direction")continue;
    add(threads,entry.body,{discovery_id:entry.id,source_label:"Discovery Record",source_code:entry.source?.lesson_code||""});
  }
  add(threads,startingPoint(answers),{source_code:"M1-L3",source_label:"Module 1 · Starting point"});
  add(threads,answers["M2-L3#9"],{source_code:"M2-L3",source_index:9,source_label:"Module 2 · Takeaway"});
  add(placeless,answers["M2-L2#1"],{source_code:"M2-L2",source_index:1,source_label:"Module 2 · Reported activity or observation"});
  add(threads,answers["M2-L2#2"],{source_code:"M2-L2",source_index:2,source_label:"Module 2 · What I noticed"});
  return {threads,placeless};
}
