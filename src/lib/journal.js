import { useEffect, useState } from "react";
import { makeId, readStore, subscribeStore, writeStore } from "./store";

const KEY = "journal";

/** The Journal page, opened on one step's notes when a step is known. */
export function journalStepHref(lessonCode) {
  const code = String(lessonCode || "").trim();
  if (!code) return "/journal";
  return `/journal?step=${encodeURIComponent(code)}`;
}

/** DOM id for the group of notes from one step. */
export function journalStepDomId(lessonCode) {
  return `journal-step-${String(lessonCode || "").replace(/[^A-Za-z0-9._-]/g, "")}`;
}

// Automatic summaries are mirrored in the workbook, not separate journal notes.
const derived = new Set(["M2-L1#plan","M2-L2#checkin","M3-L2#plan","M3-L2#checkin"]);
const rootKey = entry => entry.kind === "lesson" && entry.prompt && !entry.revision_of && !entry.follow_up_of ? entry.lesson_code + "|" + entry.prompt : "";
export function visibleJournalEntries(entries) {
  const newest = new Map();
  for (const entry of entries) {
    const key = rootKey(entry);
    if (!key) continue;
    const previous = newest.get(key);
    if (!previous || (entry.updated_date || entry.created_date || "") >= (previous.updated_date || previous.created_date || "")) newest.set(key, entry);
  }
  const linked = new Set(entries.flatMap(e => [e.revision_of,e.follow_up_of]).filter(Boolean));
  return entries.filter(e => {
    const key = rootKey(e);
    if (!key) return true;
    if (linked.has(e.id)) return true;
    return !derived.has(e.prompt) && String(e.body || "").trim() && newest.get(key)?.id === e.id;
  });
}
/** Collapse verbatim carry-forward copies for display only; keep every source and linked entry. */
export function groupRepeatedAnswers(entries, allEntries = entries) {
  const groups = new Map();
  const linked = new Set(allEntries.flatMap(e => [e.revision_of, e.follow_up_of]).filter(Boolean));
  const result = [];
  for (const entry of entries) {
    const body = String(entry.body || "").trim().replace(/\r\n/g, "\n");
    if (!rootKey(entry) || !body || linked.has(entry.id)) { result.push(entry); continue; }
    const prior = groups.get(body);
    if (prior) prior.repeatedSources.push(entry);
    else {
      const item = { ...entry, repeatedSources: [] };
      groups.set(body, item);
      result.push(item);
    }
  }
  return result;
}
export function listEntries() {
  const entries = readStore(KEY, []);
  return visibleJournalEntries(entries).sort((a, b) => (a.created_date < b.created_date ? 1 : -1));
}

export function addEntry(fields) {
  const now = new Date().toISOString();
  const entry = {
    id: makeId("entry"),
    kind: "free",
    body: "",
    lesson_code: "",
    lesson_title: "",
    prompt: "",
    route: "",
    revision_of: "",
    created_date: now,
    updated_date: now,
    ...fields,
  };
  writeStore(KEY, [...readStore(KEY, []), entry]);
  return entry;
}

export function updateEntry(id, patch) {
  const next = readStore(KEY, []).map((entry) =>
    entry.id === id ? { ...entry, ...patch, updated_date: new Date().toISOString() } : entry
  );
  writeStore(KEY, next);
}

export function removeEntry(id) {
  writeStore(
    KEY,
    readStore(KEY, []).filter((entry) => entry.id !== id)
  );
}

export function getEntry(id) {
  return readStore(KEY, []).find((entry) => entry.id === id) || null;
}

export function entriesFor(lessonCode) {
  return listEntries().filter((entry) => entry.lesson_code === lessonCode);
}

/** Latest saved answer per prompt key, so a lesson always reopens where it was left. */
export function entryForPrompt(lessonCode, promptKey) {
  const matches = readStore(KEY, []).filter(entry => rootKey(entry) === lessonCode + "|" + promptKey)
    .sort((a,b) => String(b.updated_date || b.created_date || "").localeCompare(String(a.updated_date || a.created_date || "")));
  return matches[0] || null;
}

export function saveAnswer({ lessonCode, lessonTitle, promptKey, promptLabel, body, route }) {
  const existing = entryForPrompt(lessonCode, promptKey);
  if (derived.has(promptKey) || (!existing && !String(body || "").trim())) return null;
  if (!existing) {
    return addEntry({
      id: "answer:" + encodeURIComponent(lessonCode + "|" + promptKey),
      kind: "lesson",
      lesson_code: lessonCode,
      lesson_title: lessonTitle,
      prompt: promptKey,
      prompt_label: promptLabel,
      body,
      route: route || "",
    });
  }
  if (existing.body !== body || existing.prompt_label !== promptLabel || (route !== undefined && existing.route !== route)) updateEntry(existing.id, { body, prompt_label: promptLabel, route: route ?? existing.route });
  return { ...existing, body, route: route ?? existing.route };
}

/** Revision keeps the earlier wording visible instead of overwriting it. */
export function reviseEntry(id, body) {
  const earlier = getEntry(id);
  if (!earlier) return null;
  return addEntry({
    kind: earlier.kind,
    lesson_code: earlier.lesson_code,
    lesson_title: earlier.lesson_title,
    prompt: earlier.prompt,
    prompt_label: earlier.prompt_label,
    route: earlier.route,
    revision_of: id,
    body,
  });
}

/** A follow-up is its own dated entry, linked to the one it answers. */
export function addFollowUp(parent, body) {
  return addEntry({
    kind: parent.kind,
    body,
    follow_up_of: parent.id,
    lesson_code: parent.lesson_code || "",
    lesson_title: parent.lesson_title || "",
    // A distinct prompt key keeps a lesson reopening on its own saved answer.
    prompt: parent.prompt ? `${parent.prompt}#followup` : "followup",
    prompt_label: "Follow-up",
  });
}

export function useJournalEntries() {
  const [entries, setEntries] = useState(() => listEntries());
  useEffect(() => subscribeStore(KEY, () => setEntries(listEntries())), []);
  return entries;
}