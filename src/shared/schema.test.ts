import { describe, expect, test } from "vitest";
import { Answer, PromptFile, Schedule, Signal } from "./schema";

const montrose: Answer = {
  id: "montrose",
  name: "Montrose",
  aliases: ["The Montrose"],
  signals: [
    { source: "page-views", value: 120, asOf: "2026-12-01" },
    { source: "houston-mentions", value: 340, asOf: "2026-12-01" },
  ],
  familiarity: 1,
  predictedShare: 0.2,
  tier: "tourist",
  points: 10,
  tierSource: "computed",
};

const gem: Answer = {
  id: "gem-place",
  name: "Gem Place",
  aliases: [],
  signals: [],
  familiarity: 0,
  predictedShare: 0.001,
  tier: "gem",
  points: 100,
  tierSource: "gem",
  notes: "Computed tier: native. Chosen as the gem.",
  fact: "A made-up place.",
};

const prompt: PromptFile = {
  id: "neighborhoods",
  text: "Name a Houston neighborhood",
  category: "geography",
  people: false,
  ambiguity: "most-familiar",
  stripWords: ["houston"],
  built: "2026-12-24",
  source: {
    name: "Super Neighborhoods",
    url: "https://example.com/list",
    authority: "City of Houston",
    retrieved: "2026-12-01",
  },
  rule: "A neighborhood inside Houston city limits on the list.",
  sources: [{ name: "Wikipedia", url: "https://example.com/wiki", retrieved: "2026-12-01" }],
  credits: [{ name: "Wikipedia", url: "https://example.com/wiki", license: "CC BY-SA 4.0" }],
  answers: [montrose, gem],
  nearMisses: [{ name: "Bellaire", aliases: [], reason: "its own city, not part of Houston" }],
  admission: {
    coverage: [{ source: "page-views", value: 0.5 }],
    correlations: [{ sources: ["page-views", "houston-mentions"], value: null }],
    spotTest: { status: "pending" },
  },
};

/** Messages from a failed parse; empty when the prompt is valid. */
function promptErrors(changes: object): string[] {
  const result = PromptFile.safeParse({ ...prompt, ...changes });
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}

describe("PromptFile", () => {
  test("a valid sample parses unchanged", () => {
    expect(PromptFile.parse(prompt)).toEqual(prompt);
  });

  test("needs exactly one gem", () => {
    expect(promptErrors({ answers: [montrose, gem, { ...gem, id: "other-gem" }] })).toEqual([
      "a prompt needs exactly one gem, found 2",
    ]);
    expect(promptErrors({ answers: [montrose] })).toEqual([
      "a prompt needs exactly one gem, found 0",
    ]);
  });

  test("points must match the tier", () => {
    expect(promptErrors({ answers: [{ ...montrose, points: 30 }, gem] })).toEqual([
      "tourist is worth 10 points, not 30",
    ]);
  });

  test("rejects repeated answer ids, an empty rule and unknown fields", () => {
    expect(promptErrors({ answers: [montrose, montrose, gem] })).toEqual([
      "an answer id is repeated",
    ]);
    expect(promptErrors({ rule: " " })).toHaveLength(1);
    expect(promptErrors({ nearMiss: [] })).toHaveLength(1);
  });
});

describe("Answer", () => {
  test("hand-set tiers must come from their own tier source", () => {
    expect(Answer.safeParse({ ...gem, tierSource: "computed" }).success).toBe(false);
    const trap = { ...montrose, tier: "too-clever", points: 15 };
    expect(Answer.safeParse({ ...trap, tierSource: "trap" }).success).toBe(true);
    expect(Answer.safeParse({ ...trap, tierSource: "computed" }).success).toBe(false);
  });

  test("a signal source can appear only once", () => {
    const signals = [...montrose.signals, ...montrose.signals];
    expect(Answer.safeParse({ ...montrose, signals }).success).toBe(false);
  });
});

test("a manual familiarity score is not a signal", () => {
  const signal = { source: "manual", value: 5, asOf: "2026-12-01" };
  expect(Signal.safeParse(signal).success).toBe(false);
});

test("Schedule needs real, unique week ids", () => {
  const week = { weekId: "2027-W01", promptIds: ["neighborhoods"] };
  expect(Schedule.safeParse([week, { ...week, weekId: "2027-W53" }]).success).toBe(true);
  expect(Schedule.safeParse([week, week]).success).toBe(false);
  expect(Schedule.safeParse([{ ...week, weekId: "2027-W54" }]).success).toBe(false);
});
