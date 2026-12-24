/**
 * Which saved answer feeds which part of the Builder Discovery Record.
 * Inputs arrive from the activities themselves, so nothing is entered twice.
 */
export const DISCOVERY_SOURCES = {
  "M1-L1#0": { section: "curiosity", label: "What my attention returned to" },
  "M1-L2#0": { section: "curiosity", label: "The sign I said I would watch" },
  "M1-L2#1": { section: "conditions", label: "Conditions that might shape the pattern" },
  "M2-L1#0": { section: "try_plan", label: "The question this try is for" },
  "M2-L1#1": { section: "try_plan", label: "Smallest real action" },
  "M2-L1#2": { section: "try_plan", label: "Balance condition" },
  "M2-L1#3": { section: "try_plan", label: "Boundary" },
  "M2-L1#4": { section: "try_plan", label: "Support" },
  "M2-L1#5": { section: "try_plan", label: "Stop or pause rule" },
  "M2-L2#1": { section: "observed", label: "What I actually did, or did not do" },
  "M2-L2#2": { section: "observed", label: "What frustrated or bored me" },
  "M2-L2#3": { section: "conditions", label: "What helped" },
  "M2-L2#4": { section: "cost", label: "What it cost" },
  "M2-L2#6": { section: "unknown", label: "Still unknown, or what contradicts my first impression" },
  "M2-L3#0": { section: "observed", label: "What changed from expectation" },
  "M2-L3#1": { section: "observed", label: "Evidence that supports or complicates" },
  "M2-L3#2": { section: "observed", label: "Conditions and after-effects" },
  "M2-L3#3": { section: "unknown", label: "Still unknown" },
  "M2-L3#4": { section: "decide_next", label: "Next action and review point" },
  "M3-L2#0": { section: "conditions", label: "Condition changed" },
  "M3-L2#1": { section: "conditions", label: "What stayed similar" },
  "M3-L2#2": { section: "conditions", label: "Limit or stopping point" },
  "M3-L2#limit-note": { section: "conditions", label: "Additional limit" },
  "M3-L3#3": { section: "cost", label: "What it cost" },
  "M4-L3#4": { section: "revised", label: "More accurate wording now" },
  "M5-L3#5": { section: "close", label: "One piece of evidence kept" },
  "M5-L3#6": { section: "close", label: "One thing worth keeping" },
  "M5-L3#7": { section: "close", label: "One support that mattered" },
  "M5-L3#8": { section: "close", label: "One question for later" },
  "M5-L1#pattern-label": { section: "close", label: "A pattern you recognized" },
  "M5-L1#pattern-other": { section: "close", label: "A pattern you described" },
  "M5-L2#stance": { section: "close", label: "What you considered keeping, adjusting, or protecting" },
  "M5-L3#support": { section: "close", label: "What supports this impression" },
  "M5-L3#complicate": { section: "close", label: "What might complicate it" },
  "M5-L3#uncertain": { section: "close", label: "What remains uncertain" },
  "M5-L3#thinking-now": { section: "close", label: "What you're thinking now" },
  "M5-L3#next": { section: "close", label: "What you chose to do next" },
};

/**
 * The record's section labels, shared by the record page's export and the
 * folded view of what the steps already saved.
 */
export const GROUP_LABELS = {
  curiosity: "Where your attention went",
  try_plan: "The try plan and its stop rule",
  observed: "What you observed, and what you made of it",
  unknown: "Still unknown",
  conditions: "Conditions worth keeping or changing",
  cost: "What it cost",
  revised: "Revised statements",
  decide_next: "Next action and review point",
  close: "What you are keeping from Modules 1–5",
};

/** The named try-log fields the curriculum's own build notes specify. */
export const TRY_LOG_FIELDS = [
  { key: "disc_try_question", source: "M2-L1#0", label: "What it should teach" },
  // Enjoyment and goal ratings were pointed at M2-L3 boxes that ask other questions.
  // No step asks for those ratings right now, so they are left out until one does.
];

/** Current journal labels are authoritative for the redesigned lessons. Keep legacy keys too. */
export function entriesFromAnswers(answers = {}, journalEntries = []) {
  const latest = new Map();
  for (const entry of journalEntries || []) {
    if (entry.kind !== "lesson" || !entry.prompt || !/^M[1-5]-L[1-3]#/.test(entry.prompt) || typeof entry.body !== "string" || !entry.body.trim()) continue;
    if (entry.follow_up_of || entry.revision_of) continue;
    const previous = latest.get(entry.prompt);
    if (!previous || String(entry.updated_date || entry.created_date || "") >= String(previous.updated_date || previous.created_date || "")) latest.set(entry.prompt, entry);
  }
  const entries = [];
  const used = new Set();
  for (const [key, value] of Object.entries(answers || {})) {
    if (typeof value !== "string" || !value.trim()) continue;
    const match = key.match(/^(M[1-5]-L[1-3])#(.+)$/);
    if (!match) continue;
    const entry = latest.get(key), legacy = DISCOVERY_SOURCES[key];
    // Do not promote navigation flags or unexplained choices to evidence.
    if (!entry?.prompt_label && !legacy) continue;
    if (/^(finished|complete|completed|ready|pass|route|notice-route)$/i.test(match[2])) continue;
    const section = legacy?.section || (match[1].startsWith("M1") ? "curiosity" : match[1].startsWith("M2") ? "observed" : match[1].startsWith("M3") ? "conditions" : match[1].startsWith("M4") ? "revised" : "close");
    entries.push({ key, section, label:entry?.prompt_label || legacy?.label || match[1], value: value.trim(), lesson_title: entry?.lesson_title || "", journal_id:entry?.id || "" });
    used.add(key);
  }
  for (const [key,entry] of latest) if (!used.has(key) && entry.prompt_label && !/#(finished|complete|completed|ready|pass|route|notice-route)$/i.test(key)) entries.push({key,section:DISCOVERY_SOURCES[key]?.section || (key.startsWith("M1")?"curiosity":key.startsWith("M2")?"observed":key.startsWith("M3")?"conditions":key.startsWith("M4")?"revised":"close"),label:entry.prompt_label,value:entry.body.trim(),lesson_title:entry.lesson_title||"",journal_id:entry.id});
  return entries;
}

/**
 * The answer key a record source comes from, e.g. "M1-L1#0" → step code and prompt
 * position. Kept so every saved answer can name and link to the step it came from.
 */
export function parseSourceKey(key) {
  const [code, index] = String(key || "").split("#");
  return { code: code || "", index: Number(index) };
}

/** The same saved answers, each carrying the step and question it came from. */
export function sourcesFromAnswers(answers = {}, lessonsByCode = {}, journalEntries = []) {
  return entriesFromAnswers(answers, journalEntries).map((item) => {
    const { code, index } = parseSourceKey(item.key);
    const lesson = lessonsByCode[code];
    const prompts = [...((lesson && lesson.try_prompts) || []), ...((lesson && lesson.reflect_prompts) || [])];
    return {
      ...item,
      lesson_code: code,
      lesson_title: item.lesson_title || (lesson && lesson.title) || code,
      question: item.label || prompts[index],
    };
  });
}

/**
 * Lines saved in the steps that are not part of the Discovery Record's own
 * questions. Counted separately so "saved in a step" and "feeds your record" are
 * never read as the same thing.
 */
export function savedLineCount(answers = {}) {
  return Object.values(answers || {}).filter((value) => String(value || "").trim()).length;
}

export function tryLogValues(answers) {
  return TRY_LOG_FIELDS.map((field) => ({
    ...field,
    value: (answers[field.source] || "").trim(),
  }));
}