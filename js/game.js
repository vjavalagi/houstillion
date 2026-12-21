(function () {
  const ROUND = 7;
  const SECONDS = 25;
  const MAX_FT = ROUND * 100;

  const TIERS = {
    0: { name: "Dry Land", emoji: "⬛" },
    10: { name: "Rush Hour", emoji: "⬜" },
    30: { name: "Inside the Loop", emoji: "🟦" },
    60: { name: "Feeder Road", emoji: "🟨" },
    85: { name: "Deep Bayou", emoji: "🟧" },
    100: { name: "Houstillion", emoji: "🚀" },
  };
  const RANKS = [
    [600, "Houstillionaire"],
    [450, "Born & Raised"],
    [300, "Local"],
    [150, "Transplant"],
    [0, "Tourist"],
  ];

  const PROMPTS = window.HOUSTILLION_PROMPTS;
  const M = window.HoustillionMatch;
  const $ = (id) => document.getElementById(id);

  let game = null; // { mode, date, prompts, results, i }
  let timerId = null, deadline = 0, answered = false;

  // ---------- dates and seeding ----------
  function todayHouston() {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date());
  }
  function seedFrom(str) {
    let h = 2166136261;
    for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return h >>> 0;
  }
  function rng(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pick(rand) {
    const idx = PROMPTS.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    return idx.slice(0, ROUND).map((i) => PROMPTS[i]);
  }

  // ---------- screens ----------
  function show(name) {
    for (const s of ["start", "play", "results"]) $("screen-" + s).hidden = s !== name;
    $("depth").hidden = name !== "play";
  }
  function setDepth(ft) {
    $("depth-ft").textContent = ft;
    document.documentElement.style.setProperty("--depth", Math.min(ft / MAX_FT, 1));
  }
  const total = (results) => results.reduce((s, r) => s + r.points, 0);

  // ---------- game flow ----------
  function start(mode) {
    const date = todayHouston();
    if (mode === "daily") {
      const saved = localStorage.getItem("houstillion-daily-" + date);
      if (saved) return showResults(JSON.parse(saved));
    }
    const seed = mode === "daily" ? seedFrom("houstillion:" + date) : (Math.random() * 2 ** 32) >>> 0;
    game = { mode, date, prompts: pick(rng(seed)), results: [], i: 0 };
    setDepth(0);
    show("play");
    nextPrompt();
  }

  function nextPrompt() {
    const p = game.prompts[game.i];
    game.index = M.buildIndex(p);
    answered = false;
    $("prompt").textContent = p.q;
    $("progress").innerHTML = game.prompts
      .map((_, k) => `<i class="${k < game.i ? "done" : k === game.i ? "now" : ""}"></i>`)
      .join("");
    $("answer-form").hidden = false;
    $("reveal").hidden = true;
    $("answer").value = "";
    $("answer").focus();
    startTimer();
  }

  function startTimer() {
    clearInterval(timerId);
    const on = $("opt-timer").checked;
    $("timer").hidden = !on;
    if (!on) return;
    deadline = Date.now() + SECONDS * 1000;
    const fill = $("timer-fill");
    const tick = () => {
      const left = Math.max(0, deadline - Date.now());
      fill.style.transform = `scaleX(${left / (SECONDS * 1000)})`;
      fill.classList.toggle("low", left < 5000);
      if (left <= 0) submit(true);
    };
    tick();
    timerId = setInterval(tick, 100);
  }

  function submit(timedOut) {
    if (answered) return;
    answered = true;
    clearInterval(timerId);
    const p = game.prompts[game.i];
    const input = timedOut ? "" : $("answer").value.trim();
    const m = input ? M.match(game.index, input) : null;
    const points = m ? m.entry.points : 0;
    game.results.push({ id: p.id, q: p.q, input, answer: m ? m.entry.canon : null, points });
    setDepth(total(game.results));
    reveal(p, input, m, timedOut);
  }

  function reveal(p, input, m, timedOut) {
    const tier = TIERS[m ? m.entry.points : 0];
    $("answer-form").hidden = true;
    $("reveal").hidden = false;
    $("reveal-tier").textContent = `${tier.emoji} ${tier.name} · +${m ? m.entry.points : 0} ft`;
    $("reveal-answer").textContent = m
      ? `${m.entry.canon}${m.fuzzy ? ` (counted "${input}")` : ""}`
      : timedOut ? "Time's up." : input ? `"${input}" isn't on the list.` : "Passed.";
    const deep = game.index.entries
      .filter((e) => e.points >= 85 && (!m || e !== m.entry))
      .sort(() => Math.random() - 0.5)
      .slice(0, 4)
      .map((e) => e.canon);
    $("reveal-deep").innerHTML = deep.length ? `Deep cuts: <b>${deep.map(esc).join("</b>, <b>")}</b>` : "";
    $("btn-next").textContent = game.i === ROUND - 1 ? "See results" : "Next";
    $("btn-next").focus();
  }

  function next() {
    game.i++;
    if (game.i < ROUND) return nextPrompt();
    const record = { mode: game.mode, date: game.date, results: game.results };
    if (game.mode === "daily") localStorage.setItem("houstillion-daily-" + game.date, JSON.stringify(record));
    showResults(record);
  }

  function rankFor(ft) {
    return RANKS.find(([min]) => ft >= min)[1];
  }

  function showResults(record) {
    const ft = total(record.results);
    show("results");
    setDepth(ft);
    $("result-mode").textContent = record.mode === "daily" ? `Daily dive · ${record.date}` : "Unlimited dive";
    $("result-ft").textContent = ft;
    $("result-rank").textContent = rankFor(ft);
    $("result-grid").textContent = record.results.map((r) => TIERS[r.points].emoji).join("");
    $("result-list").innerHTML = record.results
      .map((r) => `<li><div class="q">${esc(r.q)}</div>${r.answer ? esc(r.answer) : r.input ? `<s>${esc(r.input)}</s>` : "<em>no answer</em>"} <span class="pts">+${r.points}</span></li>`)
      .join("");
    $("toast").hidden = true;
    $("btn-share").onclick = () => share(record, ft);
  }

  function share(record, ft) {
    const head = record.mode === "daily" ? `Houstillion ${record.date}` : "Houstillion (unlimited)";
    const lines = [`${head} 🚀 ${ft} ft · ${rankFor(ft)}`, record.results.map((r) => TIERS[r.points].emoji).join("")];
    if (location.protocol.startsWith("http")) lines.push(location.origin + location.pathname);
    const text = lines.join("\n");
    const done = () => { $("toast").hidden = false; };
    if (navigator.share && /Mobi/.test(navigator.userAgent)) navigator.share({ text }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => prompt("Copy your result:", text));
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  }

  // ---------- wiring ----------
  $("tier-legend").innerHTML = [100, 85, 60, 30, 10, 0]
    .map((p) => `<li><b>+${p}</b> ${TIERS[p].emoji} ${TIERS[p].name}</li>`)
    .join("");
  $("btn-daily").onclick = () => start("daily");
  $("btn-unlimited").onclick = () => start("unlimited");
  $("btn-again").onclick = () => start("unlimited");
  $("btn-home").onclick = () => { setDepth(0); show("start"); };
  $("btn-pass").onclick = () => { $("answer").value = ""; submit(false); };
  $("btn-next").onclick = next;
  $("answer-form").onsubmit = (e) => { e.preventDefault(); if ($("answer").value.trim()) submit(false); };
  $("opt-timer").checked = localStorage.getItem("houstillion-timer") !== "off";
  $("opt-timer").onchange = (e) => localStorage.setItem("houstillion-timer", e.target.checked ? "on" : "off");

  if (localStorage.getItem("houstillion-daily-" + todayHouston())) $("btn-daily").textContent = "See today's result";
})();
