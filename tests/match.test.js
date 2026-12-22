// Run: npm test   (Node 18+, no dependencies)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildIndex, judge, exact } from "../js/match.js";

const data = JSON.parse(readFileSync(new URL("../data/neighborhoods/neighborhoods.json", import.meta.url)));
const STRIP = ["houston", "tx", "texas", "neighborhood"];
const answers = buildIndex(data.answers, STRIP);
const rejects = buildIndex(data.rejects, STRIP);

test("every answer matches its own name", () => {
  const broken = data.answers.filter((a) => exact(answers, a.name) !== a).map((a) => a.name);
  assert.deepEqual(broken, []);
});

test("every point value is a tier", () => {
  for (const a of data.answers) assert.ok([10, 15, 30, 60, 85, 100].includes(a.points), a.name);
});

test("exactly one gem, and traps and gem are hand-set", () => {
  assert.equal(data.answers.filter((a) => a.points === 100).length, 1);
  for (const a of data.answers) {
    if (a.points === 15) assert.equal(a.tier_source, "trap-rule", a.name);
    if (a.points === 100) assert.equal(a.tier_source, "gem", a.name);
  }
});

test("no answer is also a near miss", () => {
  const clash = data.rejects.filter((r) => exact(answers, r.name)).map((r) => r.name);
  assert.deepEqual(clash, []);
});

const cases = [
  // [input, expected kind, expected name]
  ["Montrose", "exact", "Montrose"],
  ["montrose houston", "exact", "Montrose"],
  ["The Heights", "exact", "Houston Heights"],
  ["heights", "exact", "Houston Heights"],
  ["Galleria", "alias", "Uptown"],
  ["EaDo", "alias", "East Downtown"],
  ["3rd ward", "alias", "Third Ward"],
  ["Freedmen's Town", "alias", "Fourth Ward"],
  ["TMC", "alias", "Medical Center"],
  ["Clear Lake", "alias", "Clear Lake City"],
  ["Montrsoe", "typo", "Montrose"],
  ["River Oaks", "exact", "River Oaks"],
  ["Galeria", "typo", "Uptown"],
  ["Shenandoah", "exact", "Shenandoah"],
  ["Bellaire", "reject", "Bellaire"],
  ["West U", "reject", "West University Place"],
  ["the woodlands", "reject", "The Woodlands"],
  ["Sugarland", "reject", "Sugar Land"],
  ["Narnia", "none", null],
];
for (const [input, kind, name] of cases) {
  test(`"${input}" → ${kind} ${name ?? ""}`, () => {
    const r = judge(answers, rejects, input);
    assert.equal(r.kind === "reject-typo" ? "reject" : r.kind, kind);
    assert.equal(r.item?.name ?? null, name);
  });
}
