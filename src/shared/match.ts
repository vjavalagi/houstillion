import type { Answer, PromptFile } from "./schema";

/**
 * Reduces text to a comparison key. Can return "" when nothing is left, e.g. for "Houston" when
 * "houston" is a strip word.
 */
export function normalize(text: string, stripWords: readonly string[] = []): string {
  const key = simplify(text);
  // Longest first, so "high school" goes before "high" can break it up.
  const phrases = stripWords
    .map(simplify)
    .filter((phrase) => phrase !== "")
    .sort((a, b) => b.length - a.length);
  if (phrases.length === 0) return key;

  // Doubled spaces let the same word be removed twice in a row; simplify squashes them again.
  let padded = ` ${key.replaceAll(" ", "  ")} `;
  for (const phrase of phrases) {
    padded = padded.replaceAll(` ${phrase.replaceAll(" ", "  ")} `, " ");
  }
  return simplify(padded);
}

function simplify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll("&", " and ")
    // Closed up, so "St. John's" = "st johns" and "J.J." = "jj". Other punctuation splits words.
    .replace(/['‘’ʻʼ`´.]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/^the /, "");
}

export interface Match {
  answer: Answer;
  /** Whether the text was the answer's own name or one of its aliases. */
  via: "name" | "alias";
}

export interface MatchIndex {
  stripWords: readonly string[];
  matches: ReadonlyMap<string, Match>;
}

export function buildIndex(
  prompt: Pick<PromptFile, "answers" | "ambiguity" | "stripWords">,
): MatchIndex {
  const matches = new Map<string, Match>();
  const rejected = new Set<string>();

  function add(key: string, match: Match): void {
    if (key === "" || rejected.has(key)) return;
    const current = matches.get(key);
    if (!current) {
      matches.set(key, match);
    } else if (current.answer.id === match.answer.id) {
      // Names are added before aliases, so the name wins.
    } else if (prompt.ambiguity === "reject") {
      matches.delete(key);
      rejected.add(key);
    } else if (match.answer.familiarity > current.answer.familiarity) {
      matches.set(key, match);
    }
  }

  for (const answer of prompt.answers) {
    const keysOf = (text: string) => [normalize(text), normalize(text, prompt.stripWords)];
    for (const key of keysOf(answer.name)) add(key, { answer, via: "name" });
    for (const key of answer.aliases.flatMap(keysOf)) add(key, { answer, via: "alias" });
  }
  return { stripWords: prompt.stripWords, matches };
}

/** Tries the text as typed first, then without the prompt's strip words. */
export function exactMatch(index: MatchIndex, text: string): Match | undefined {
  return (
    index.matches.get(normalize(text)) ?? index.matches.get(normalize(text, index.stripWords))
  );
}
