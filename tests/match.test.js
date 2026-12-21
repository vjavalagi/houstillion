// Run: node tests/match.test.js
global.window = {};
require("../js/prompts.js");
const M = require("../js/match.js");
const P = Object.fromEntries(window.HOUSTILLION_PROMPTS.map(p => [p.id, p]));
let fail = 0;
const ids = new Set();
for (const p of window.HOUSTILLION_PROMPTS) {
  if (ids.has(p.id)) { console.log("dup id", p.id); fail++; } ids.add(p.id);
  const idx = M.buildIndex(p);
  for (const e of idx.entries) {
    const r = M.match(idx, e.canon);
    if (!r || r.entry !== e) { console.log(`[${p.id}] canonical "${e.canon}" does not match itself`); fail++; }
  }
}
const cases = [
  ["bayous", "brays", "Brays Bayou"], ["bayous", "Bufalo bayou", "Buffalo Bayou"],
  ["rockets", "olajuwon", "Hakeem Olajuwon"], ["rockets", "smith", null], ["rockets", "sengun", "Alperen Sengun"],
  ["astros", "altuv", "Jose Altuve"], ["astros", "pena", "Jeremy Pena"], ["streets", "westheimer rd", "Westheimer"],
  ["freeways", "i10", "I-10"], ["freeways", "the loop", "Loop 610"], ["storms", "harvey", "Hurricane Harvey"],
  ["famous", "beyonce", "Beyonce"], ["mayors", "whitmire", null], ["airports", "iah", "George Bush Intercontinental"],
  ["neighborhoods", "the heights", "The Heights"], ["neighborhoods", "pizza", null], ["parks", "hermann", "Hermann Park"],
  ["texans", "jj watt", "JJ Watt"], ["museums", "mfah", "Museum of Fine Arts"],
];
for (const [id, input, want] of cases) {
  const r = M.match(M.buildIndex(P[id]), input);
  const got = r ? r.entry.canon : null;
  if (got !== want) { console.log(`[${id}] "${input}" -> ${got}, want ${want}`); fail++; }
}
console.log(fail ? `${fail} failures` : `ok: ${window.HOUSTILLION_PROMPTS.length} prompts`);
process.exit(fail ? 1 : 0);
