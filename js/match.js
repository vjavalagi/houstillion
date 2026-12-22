// Answer matching: normalization, aliases and typo tolerance. Pure functions, used by the game and the tests.

export function words(s) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/['’`.]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Comparison key: words squashed together, a leading "the" and any strip words removed. */
export function norm(s, strip = []) {
  let w = " " + words(s) + " ";
  w = w.replace(/^ the /, " ");
  for (const phrase of strip) {
    const p = " " + phrase + " ";
    while (w.includes(p)) w = w.replace(p, " ");
  }
  return w.replace(/\s+/g, "");
}

/**
 * items: [{ name, aliases, ...anything }]. strip: words that may be left off ("houston", "neighborhood").
 * A key shared by two items is ambiguous and is dropped from both.
 */
export function buildIndex(items, strip = []) {
  const entries = items.map((item) => {
    const keys = new Set();
    for (const n of [item.name, ...(item.aliases || [])]) {
      for (const k of [norm(n, strip), norm(n)]) if (k) keys.add(k);
    }
    return { item, keys };
  });
  const owners = new Map();
  entries.forEach((e, i) => e.keys.forEach((k) => owners.set(k, owners.has(k) ? -1 : i)));
  entries.forEach((e) => e.keys.forEach((k) => owners.get(k) === -1 && e.keys.delete(k)));
  const byKey = new Map();
  entries.forEach((e) => e.keys.forEach((k) => byKey.set(k, e)));
  return { strip, entries, byKey };
}

// Edit distance where swapping two neighbouring letters counts as one typo ("Montrsoe" → "Montrose").
function lev(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2 = null;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], prev2[j - 2] + 1);
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length];
}

export function allowedTypos(len) {
  if (len <= 4) return 0;
  if (len <= 8) return 1;
  return 2;
}

function keysOf(index, input) {
  return [...new Set([norm(input, index.strip), norm(input)])].filter(Boolean);
}

/** Exact hit (name or alias) → item, else null. */
export function exact(index, input) {
  for (const k of keysOf(index, input)) {
    const e = index.byKey.get(k);
    if (e) return e.item;
  }
  return null;
}

/** Closest item within typo tolerance → item, else null (also null when two items tie). */
export function fuzzy(index, input) {
  let best = null, bestD = Infinity, tie = false;
  for (const k of keysOf(index, input)) {
    for (const e of index.entries) {
      for (const key of e.keys) {
        const max = allowedTypos(Math.min(k.length, key.length));
        if (max === 0) continue;
        const d = lev(k, key, max);
        if (d > max) continue;
        if (d < bestD) { best = e; bestD = d; tie = false; }
        else if (d === bestD && e !== best) tie = true;
      }
    }
  }
  return best && !tie ? best.item : null;
}

/** True when the input is the item's own name rather than one of its aliases. */
export function isOwnName(index, item, input) {
  return keysOf(index, input).some((k) => k === norm(item.name, index.strip) || k === norm(item.name));
}

/**
 * Judges one answer against the answer list and the near-miss list.
 * → { kind: "exact" | "alias" | "typo" | "reject" | "reject-typo" | "none", item }
 * "typo" needs the player to confirm before it counts.
 */
export function judge(answers, rejects, input) {
  const hit = exact(answers, input);
  if (hit) return { kind: isOwnName(answers, hit, input) ? "exact" : "alias", item: hit };
  const rej = exact(rejects, input);
  if (rej) return { kind: "reject", item: rej };
  const near = fuzzy(answers, input);
  if (near) return { kind: "typo", item: near };
  const nearRej = fuzzy(rejects, input);
  if (nearRej) return { kind: "reject-typo", item: nearRej };
  return { kind: "none", item: null };
}
