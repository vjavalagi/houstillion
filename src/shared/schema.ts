import { z } from "zod";

// Each schema shares its name with the type inferred from it. Objects are strict, so a misspelled
// or unexpected field in a data file fails instead of being dropped silently.

const text = z.string().trim().min(1);
const isoDate = z.iso.date();
const httpUrl = z.url({ protocol: /^https?$/ });
/** A fraction from 0 to 1. */
const fraction = z.number().min(0).max(1);
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "must be a lowercase-with-dashes id");

function hasDuplicates(values: readonly string[]): boolean {
  return new Set(values).size !== values.length;
}

export const Tier = z.enum(["tourist", "too-clever", "commuter", "local", "native", "gem"]);
export type Tier = z.infer<typeof Tier>;

export const TIER_POINTS = {
  tourist: 10,
  "too-clever": 15,
  commuter: 30,
  local: 60,
  native: 85,
  gem: 100,
} as const satisfies Record<Tier, number>;

/** Measured sources only: a hand-given familiarity score is not a signal. Add new ones here. */
export const SignalSource = z.enum([
  "page-views",
  "houston-mentions",
  "enrollment",
  "height",
  "acreage",
  "games-played",
]);
export type SignalSource = z.infer<typeof SignalSource>;

export const Signal = z.strictObject({
  source: SignalSource,
  value: z.number().nonnegative(),
  asOf: isoDate,
});
export type Signal = z.infer<typeof Signal>;

export const TierSource = z.enum(["computed", "trap", "gem", "override"]);
export type TierSource = z.infer<typeof TierSource>;

export const Answer = z
  .strictObject({
    id: slug,
    name: text,
    aliases: z.array(text),
    // Evidence for the tier. Server-only: never send these four fields to the browser.
    signals: z.array(Signal),
    familiarity: fraction,
    predictedShare: fraction,
    notes: text.optional(),
    tier: Tier,
    points: z.number(),
    tierSource: TierSource,
    fact: text.optional(),
  })
  .superRefine((answer, ctx) => {
    const expected = TIER_POINTS[answer.tier];
    if (answer.points !== expected) {
      ctx.addIssue({
        code: "custom",
        path: ["points"],
        message: `${answer.tier} is worth ${expected} points, not ${answer.points}`,
      });
    }
    // These two tiers are only ever set by hand, and each has its own tier source.
    if ((answer.tier === "gem") !== (answer.tierSource === "gem")) {
      ctx.addIssue({
        code: "custom",
        path: ["tierSource"],
        message: 'tier "gem" and tierSource "gem" must go together',
      });
    }
    if ((answer.tier === "too-clever") !== (answer.tierSource === "trap")) {
      ctx.addIssue({
        code: "custom",
        path: ["tierSource"],
        message: 'tier "too-clever" and tierSource "trap" must go together',
      });
    }
    if (hasDuplicates(answer.signals.map((signal) => signal.source))) {
      ctx.addIssue({ code: "custom", path: ["signals"], message: "a signal source is repeated" });
    }
  });
export type Answer = z.infer<typeof Answer>;

export const NearMiss = z.strictObject({
  name: text,
  aliases: z.array(text),
  reason: text,
});
export type NearMiss = z.infer<typeof NearMiss>;

/** The official record the answer list comes from. */
export const OfficialSource = z.strictObject({
  name: text,
  url: httpUrl,
  authority: text,
  retrieved: isoDate,
});
export type OfficialSource = z.infer<typeof OfficialSource>;

/** Any other source the build used. */
export const DataSource = z.strictObject({
  name: text,
  url: httpUrl,
  retrieved: isoDate,
});
export type DataSource = z.infer<typeof DataSource>;

/** Attribution shown on the site. */
export const Credit = z.strictObject({
  name: text,
  url: httpUrl,
  license: text.optional(),
});
export type Credit = z.infer<typeof Credit>;

export const SpotTest = z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("pending") }),
  z.strictObject({
    status: z.literal("done"),
    date: isoDate,
    testers: z.int().positive(),
    /** Real answers the testers gave that were not on the list. */
    missingAnswers: z.array(text),
  }),
]);
export type SpotTest = z.infer<typeof SpotTest>;

/** The measured results of the admission check. Failing numbers are valid here, so they can be reported. */
export const Admission = z.strictObject({
  /** Fraction of answers that have a value for each signal. */
  coverage: z.array(z.strictObject({ source: SignalSource, value: fraction })),
  /** Spearman correlation per signal pair; null when it cannot be computed. */
  correlations: z.array(
    z.strictObject({
      sources: z.tuple([SignalSource, SignalSource]),
      value: z.number().min(-1).max(1).nullable(),
    }),
  ),
  spotTest: SpotTest,
});
export type Admission = z.infer<typeof Admission>;

export const PromptFile = z
  .strictObject({
    id: slug,
    text,
    category: text,
    /** Answers are people, so a unique last name is accepted. */
    people: z.boolean(),
    /** What to do when two answers share a name. */
    ambiguity: z.enum(["most-familiar", "reject"]),
    stripWords: z.array(text),
    built: isoDate,
    source: OfficialSource,
    rule: text,
    sources: z.array(DataSource),
    credits: z.array(Credit),
    answers: z.array(Answer),
    nearMisses: z.array(NearMiss),
    admission: Admission,
  })
  .superRefine((prompt, ctx) => {
    const gems = prompt.answers.filter((answer) => answer.tier === "gem").length;
    if (gems !== 1) {
      ctx.addIssue({
        code: "custom",
        path: ["answers"],
        message: `a prompt needs exactly one gem, found ${gems}`,
      });
    }
    if (hasDuplicates(prompt.answers.map((answer) => answer.id))) {
      ctx.addIssue({ code: "custom", path: ["answers"], message: "an answer id is repeated" });
    }
  });
export type PromptFile = z.infer<typeof PromptFile>;

/** ISO week, e.g. "2027-W02". */
export const WeekId = z
  .string()
  .regex(/^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/, 'must be an ISO week like "2027-W02"');
export type WeekId = z.infer<typeof WeekId>;

export const Schedule = z
  .array(z.strictObject({ weekId: WeekId, promptIds: z.array(slug) }))
  .refine((weeks) => !hasDuplicates(weeks.map((week) => week.weekId)), "a week is repeated");
export type Schedule = z.infer<typeof Schedule>;
