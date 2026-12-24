import { describe, expect, test } from "vitest";
import { buildIndex, exactMatch, normalize } from "./match";
import type { Answer, PromptFile } from "./schema";

function answer(id: string, name: string, familiarity: number, aliases: string[] = []): Answer {
  return {
    id,
    name,
    aliases,
    signals: [],
    familiarity,
    predictedShare: 0.1,
    tier: "tourist",
    points: 10,
    tierSource: "computed",
  };
}

/** Returns a lookup giving "answer-id via name|alias", or undefined for no match. */
function matcher(
  answers: Answer[],
  ambiguity: PromptFile["ambiguity"] = "reject",
  stripWords = ["houston"],
) {
  const index = buildIndex({ answers, ambiguity, stripWords });
  return (text: string) => {
    const match = exactMatch(index, text);
    return match && `${match.answer.id} via ${match.via}`;
  };
}

describe("normalize", () => {
  test.each([
    ["MONTROSE", "montrose"],
    ["Peña", "pena"],
    ["Museum & Arts", "museum and arts"],
    ["A&M", "a and m"],
    ["The Heights", "heights"],
    ["Theater District", "theater district"],
    ["St. John’s", "st johns"],
    ["Braeswood-Place", "braeswood place"],
    ["  Third \t Ward! ", "third ward"],
    [" ?! ", ""],
  ])("%j becomes %j", (text, key) => {
    expect(normalize(text)).toBe(key);
  });

  test("removes whole strip words, longest first", () => {
    const words = ["high", "High School", "houston"];
    expect(normalize("Bellaire High School", words)).toBe("bellaire");
    expect(normalize("Highland High", words)).toBe("highland");
    expect(normalize("Houston Houston Heights", words)).toBe("heights");
    expect(normalize("Houston, the Heights", words)).toBe("heights");
    expect(normalize("Houston", words)).toBe("");
  });
});

describe("exactMatch", () => {
  test("accepts a name or alias, with or without strip words", () => {
    const match = matcher([
      answer("heights", "Houston Heights", 0.9),
      answer("eado", "East Downtown", 0.5, ["EaDo", "East Downtown Houston"]),
    ]);
    expect(match("the heights")).toBe("heights via name");
    expect(match("Houston Heights")).toBe("heights via name");
    expect(match("Heights, Houston")).toBe("heights via name");
    expect(match("eado")).toBe("eado via alias");
    expect(match("Houston EaDo")).toBe("eado via alias");
    // An alias that reduces to the answer's own name counts as the name.
    expect(match("east downtown")).toBe("eado via name");
  });

  test("finds nothing for unknown or empty text, but a name made only of strip words still works", () => {
    const match = matcher([answer("houston", "Houston", 1), answer("heights", "Heights", 0.9)]);
    expect(match("Bellaire")).toBeUndefined();
    expect(match("")).toBeUndefined();
    expect(match("the")).toBeUndefined();
    // Still reachable, because the unstripped name is a key too.
    expect(match("Houston")).toBe("houston via name");
  });
});

describe("a key shared by two answers", () => {
  const shared = [
    answer("minor", "Chris Young", 0.2, ["CY"]),
    answer("major", "Chris Young", 0.8),
    answer("other", "Young", 0.5, ["Chris Young"]),
  ];

  test("reject removes it from all of them and keeps their other keys", () => {
    const match = matcher(shared, "reject");
    expect(match("Chris Young")).toBeUndefined();
    expect(match("CY")).toBe("minor via alias");
    expect(match("Young")).toBe("other via name");
  });

  test("most-familiar gives it to the best known answer, in any order", () => {
    expect(matcher(shared, "most-familiar")("Chris Young")).toBe("major via name");
    expect(matcher(shared.toReversed(), "most-familiar")("Chris Young")).toBe("major via name");
  });

  test("applies to keys that are shared only after strip words are removed", () => {
    const answers = [answer("a", "Memorial Park", 0.9), answer("b", "Houston Memorial", 0.3)];
    const strip = ["houston", "park"];
    expect(matcher(answers, "reject", strip)("Memorial")).toBeUndefined();
    expect(matcher(answers, "reject", strip)("Memorial Park")).toBe("a via name");
    expect(matcher(answers, "most-familiar", strip)("Memorial")).toBe("a via name");
    expect(matcher(answers, "most-familiar", strip)("Houston Memorial")).toBe("b via name");
  });
});
