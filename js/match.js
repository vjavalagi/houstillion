/* Answer matching: normalization, aliases, last names and typo tolerance. Works in the browser and in Node. */
(function (root) {
  const PEOPLE_SUFFIXES = ["jr", "sr", "ii", "iii", "iv"];

  function words(s) {
    return s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/&/g, " and ")
      .replace(/['’`.]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function norm(s, strip) {
    let w = " " + words(s) + " ";
    w = w.replace(/^ the /, " ");
    for (const phrase of strip || []) {
      const p = " " + phrase + " ";
      while (w.includes(p)) w = w.replace(p, " ");
    }
    return w.replace(/\s+/g, "");
  }

  function lastName(canon) {
    const parts = words(canon).split(" ").filter((p) => !PEOPLE_SUFFIXES.includes(p));
    return parts.length > 1 ? parts[parts.length - 1] : null;
  }

  function buildIndex(prompt) {
    const strip = (prompt.strip || []).concat(prompt.people ? PEOPLE_SUFFIXES : []);
    const entries = [];
    for (const [pts, list] of Object.entries(prompt.tiers)) {
      for (const raw of list) {
        const names = raw.split("|");
        const keys = new Set();
        for (const n of names) {
          const k = norm(n, strip);
          if (k) keys.add(k);
          const full = norm(n, []);
          if (full) keys.add(full);
        }
        entries.push({ canon: names[0], points: Number(pts), keys });
      }
    }
    if (prompt.people) {
      const counts = {};
      const lasts = entries.map((e) => lastName(e.canon));
      lasts.forEach((l) => l && (counts[l] = (counts[l] || 0) + 1));
      entries.forEach((e, i) => {
        const l = lasts[i];
        if (l && counts[l] === 1 && l.length >= 3) e.keys.add(l);
      });
    }
    // A key shared by two entries is ambiguous: drop it from both.
    const owners = {};
    entries.forEach((e, i) => e.keys.forEach((k) => (owners[k] = owners[k] === undefined ? i : -1)));
    entries.forEach((e) => e.keys.forEach((k) => owners[k] === -1 && e.keys.delete(k)));
    return { strip, entries };
  }

  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      let rowMin = i;
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        rowMin = Math.min(rowMin, cur[j]);
      }
      if (rowMin > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }

  function allowedTypos(len) {
    if (len <= 4) return 0;
    if (len <= 8) return 1;
    return 2;
  }

  /** Returns { entry, fuzzy } or null. */
  function match(index, input) {
    const keysOf = [norm(input, index.strip), norm(input, [])].filter(Boolean);
    if (!keysOf.length) return null;
    for (const k of keysOf) {
      const hit = index.entries.find((e) => e.keys.has(k));
      if (hit) return { entry: hit, fuzzy: false };
    }
    let best = null, bestD = Infinity, tie = false;
    for (const e of index.entries) {
      for (const key of e.keys) {
        for (const k of keysOf) {
          const max = allowedTypos(Math.min(k.length, key.length));
          if (max === 0) continue;
          const d = lev(k, key, max);
          if (d > max) continue;
          if (d < bestD) { best = e; bestD = d; tie = false; }
          else if (d === bestD && e !== best) tie = true;
        }
      }
    }
    return best && !tie ? { entry: best, fuzzy: true } : null;
  }

  const api = { norm, buildIndex, match };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.HoustillionMatch = api;
})(typeof window !== "undefined" ? window : globalThis);
