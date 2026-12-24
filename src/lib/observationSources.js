/** User-visible observations, never internal timestamps, enum values, or raw navigation flags. */
export function uniqueObservations(rows) {
  const seen = new Set();
  return rows.filter(row => {
    const value = String(row.value || "").trim();
    if (!value || seen.has(value) || /^(?:choice|ready|passed|finished)$/i.test(value) || /^\d{4}-\d\d-\d\dT\d\d:\d\d:/.test(value) || /^(?:\{.*\}|\[.*\])$/s.test(value)) return false;
    seen.add(value);
    return true;
  });
}
export function keptObservationRows(discoveries = []) {
  return uniqueObservations(discoveries.filter(item => !["Stop","Another direction"].includes(item.decision)).map(item => ({
    key: "record:" + item.id,
    value: item.body || "",
    label: item.source?.type === "curiosity_scene" ? "From your curiosity scene (imagined)" : "From your Discovery Record",
  })));
}
export function savedWorkbookObservations(entries = []) {
  return uniqueObservations(entries.filter(item => {
    const field = item.key.split("#")[1] || "";
    return /^(?:\d+|notice-text|map-context|discovery-context|connection|stood-out|activity-name|surprise|explore-.+|task|statement|look-for|limits-note|limit-note|stance-note|pattern-other|stands-out|thinking-note|ordinary-tuesday|impression|support|complicate|uncertain|next-note)$/.test(field);
  }).map(item => ({...item, label: item.label || "Workbook observation"})));
}
