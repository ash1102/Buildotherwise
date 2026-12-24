import test from "node:test";
import assert from "node:assert/strict";
import { BRIDGES, bridgeIn, bridgeOut, bridgeSources } from "./moduleBridges.js";

// Prompt counts as stored on 2026-10-21 (Try boxes, then Reflect boxes, one numbering run).
// If a lesson's prompts change, re-check the bridge indexes against this.
const PROMPTS = {
  "M1-L1": { tries: 2, reflects: 0 },
  "M1-L3": { tries: 3, reflects: 2 }, // Oct 24: optional baseline question added at #4
  "M2-L2": { tries: 10, reflects: 4 },
  "M2-L3": { tries: 5, reflects: 6 },
  "M3-L1": { tries: 2, reflects: 2 },
  "M3-L2": { tries: 3, reflects: 4 },
  "M3-L3": { tries: 3, reflects: 3 },
  "M4-L1": { tries: 4, reflects: 2 },
  "M4-L3": { tries: 2, reflects: 4 },
  "M2-L1": { tries: 9, reflects: 1 },
};

// Slots written by app pieces rather than lesson prompt boxes.
const EXTRA = { "M2-L2": [30, 31, 32], "M4-L1": [20, 21] };

// Named slots written by the interactive Module 1 lessons (src/lib/moduleOne.js).
const NAMED = {
  "M1-L1": ["notice-route", "notice-text", "map-context", "encounter", "stood-out", "carry-choice", "carry-item"],
  "M1-L3": ["carry-mode", "willing", "approach", "support", "support-other", "revisit"],
  "M2-L2": ["outcome"],
  // Interactive Module 3 (src/lib/moduleThree.js).
  "M3-L2": ["checkin", "outcome", "plan", "limit-note"],
  "M3-L3": ["next", "helped", "costs", "uncertain", "life-fit"],
};

test("every bridge source and target points at a real answer slot", () => {
  Object.values(BRIDGES).forEach((bridge) => {
    [...bridge.sources.filter((s) => s.code), ...(bridge.target ? [bridge.target] : [])].forEach((slot) => {
      if (typeof slot.index === "string") {
        assert.ok((NAMED[slot.code] || []).includes(slot.index), `${slot.code}#${slot.index} is a named slot`);
        return;
      }
      const shape = PROMPTS[slot.code];
      assert.ok(shape, `${slot.code} is known`);
      assert.ok(slot.index < shape.tries + shape.reflects || (EXTRA[slot.code] || []).includes(slot.index), `${slot.code}#${slot.index} exists`);
    });
  });
});

test("bridges run 1→2→3→4→5 and nothing closes Module 5", () => {
  assert.deepEqual([1, 2, 3, 4].map((m) => bridgeOut(m).to), [2, 3, 4, 5]);
  assert.equal(bridgeIn(2).from, 1);
  assert.equal(bridgeOut(5), null);
  assert.equal(bridgeIn(1), null);
});

test("only saved, non-example answers are quoted back", () => {
  const answers = { "M1-L1#0": "Fixing bikes", "M1-L1#1": "  ", "M1-L3#1": JSON.stringify("How repair shops work") };
  const items = bridgeSources(BRIDGES[1], answers, { "one-thing": "Fictional: example" });
  assert.deepEqual(items.map((i) => i.value), ["Fixing bikes", "How repair shops work"]);
});

 test("experiment limit carries forward verbatim",()=>{assert.ok(bridgeSources(BRIDGES[3],{"M3-L2#limit-note":"Stop after 10 minutes"},{}).some(row=>row.value==="Stop after 10 minutes"));});
