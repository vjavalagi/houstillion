// Neighborhood Dive: one prompt, five answers, no repeats. Rarer answers go deeper.
import { buildIndex, judge } from "./match.js";
import * as store from "./store.js";

const DATA_URL = "data/neighborhoods/neighborhoods.json";
const ROUNDS = 5;
const SECONDS = 25;
const STRIP = ["houston", "tx", "texas", "neighborhood"];

// Tiers follow Newyorkcillion: six levels, where 15 is the "too clever" trap and 100 is one hand-picked gem.
const TIERS = {
  0: { name: "Out-of-Towner", emoji: "🧳", blurb: "Not on our list." },
  10: { name: "Tourist", emoji: "🤠", blurb: "The obvious answer. Everybody's on this road." },
  15: { name: "Too Clever", emoji: "📦", blurb: "The go-to \"obscure\" pick. Not as rare as you think." },
  30: { name: "Commuter", emoji: "🚗", blurb: "Solid, past the obvious." },
  60: { name: "Local", emoji: "🌮", blurb: "Niche but known." },
  85: { name: "Native", emoji: "🛶", blurb: "A deep cut. Now that's a local." },
  100: { name: "Houstillion", emoji: "🚀", blurb: "The gem. You found it." },
};
const ORDER = [10, 15, 30, 60, 85, 100];
// Depth zones by total score (five answers, at most one gem: max 440).
const ZONES = [
  [320, "The Deep"],
  [250, "The Bayou"],
  [180, "The Tunnels"],
  [105, "Street Level"],
  [0, "Skyline"],
];

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

let data, answers, rejects;
let saved = store.load();
let dive; // { picks: [{ input, item, points, how }], round }
let timer = null, deadline = 0, pending = null;

// ---------------------------------------------------------------- screens
function show(id) {
  for (const s of document.querySelectorAll(".screen")) s.hidden = s.id !== id;
}

function setDepth(points) {
  document.documentElement.style.setProperty("--depth", Math.min(points / 440, 1));
  $("depth").hidden = points === 0 && !dive;
  $("depth-ft").textContent = points;
}

function renderStart() {
  $("opt-timer").checked = saved.timer;
  $("collection").textContent = saved.found.length
    ? `You've found ${saved.found.length} of ${data.count} neighborhoods. Best dive: ${saved.best} ft.`
    : `${data.count} neighborhoods on the list. How deep can you go?`;
  $("tier-legend").innerHTML = ORDER
    .map((p) => `<li><b>${p}</b> ${TIERS[p].emoji} ${TIERS[p].name}: <span>${TIERS[p].blurb}</span></li>`)
    .join("");
  $("rarity-note").textContent = data.rarity;
  setDepth(0);
  show("screen-start");
}

// ---------------------------------------------------------------- a dive
function startDive() {
  saved.timer = $("opt-timer").checked;
  store.save(saved);
  dive = { picks: [], round: 0 };
  nextRound();
}

function total() {
  return dive.picks.reduce((s, p) => s + p.points, 0);
}

function nextRound() {
  if (dive.round >= ROUNDS) return finish();
  show("screen-play");
  $("progress").innerHTML = Array.from({ length: ROUNDS }, (_, i) =>
    `<i class="${i < dive.round ? "done" : i === dive.round ? "now" : ""}"></i>`).join("");
  $("answer-form").hidden = false;
  $("reveal").hidden = true;
  hideNote();
  $("answer").value = "";
  $("answer").focus();
  setDepth(total());
  startTimer();
}

function startTimer() {
  stopTimer();
  $("timer").hidden = !saved.timer;
  if (!saved.timer) return;
  deadline = performance.now() + SECONDS * 1000;
  const tick = () => {
    const left = Math.max(0, deadline - performance.now());
    $("timer-fill").style.transform = `scaleX(${left / (SECONDS * 1000)})`;
    $("timer-fill").classList.toggle("low", left < 6000);
    if (left <= 0) return settle({ input: $("answer").value.trim(), item: null, points: 0, how: "timeout" });
    timer = requestAnimationFrame(tick);
  };
  tick();
}

function stopTimer() {
  if (timer) cancelAnimationFrame(timer);
  timer = null;
}

function note(html, kind, actions) {
  $("note").innerHTML = html;
  $("note").className = `note ${kind}`;
  $("note").hidden = false;
  $("note-actions").hidden = !actions;
}

function hideNote() {
  $("note").hidden = true;
  $("note-actions").hidden = true;
  pending = null;
}

const used = (item) => dive.picks.some((p) => p.item === item);

function accept(input, item, how) {
  if (used(item)) {
    note(`You already used <b>${esc(item.name)}</b> this dive. Try another.`, "warn");
    $("answer").select();
    return;
  }
  settle({ input, item, points: item.points, how });
}

function submit(e) {
  e.preventDefault();
  const input = $("answer").value.trim();
  if (!input) return;
  hideNote();
  const r = judge(answers, rejects, input);
  switch (r.kind) {
    case "exact":
    case "alias":
      return accept(input, r.item, r.kind);
    case "typo":
      pending = { input, item: r.item };
      return note(`Did you mean <b>${esc(r.item.name)}</b>?`, "ask", true);
    case "reject":
    case "reject-typo":
      note(`<b>${esc(r.item.name)}</b>: ${esc(r.item.reason)}. Try a Houston neighborhood.`, "warn");
      $("answer").select();
      return;
    default:
      return settle({ input, item: null, points: 0, how: "none" });
  }
}

function settle(pick) {
  stopTimer();
  pending = null;
  dive.picks.push(pick);
  dive.round++;
  setDepth(total());
  $("answer-form").hidden = true;
  $("note").hidden = true;
  $("note-actions").hidden = true;

  const t = TIERS[pick.points];
  $("reveal").className = `reveal tier-${pick.points}`;
  $("reveal-tier").textContent = `${t.emoji} ${t.name} · ${pick.points} ft`;
  let line;
  if (pick.item) {
    const via = pick.how === "alias" || pick.how === "typo" ? `${esc(pick.input)} → ` : "";
    line = `${via}<b>${esc(pick.item.name)}</b>. ${t.blurb}`;
  } else if (pick.how === "timeout") {
    line = "Out of time.";
  } else if (pick.how === "pass") {
    line = "Passed.";
  } else {
    line = `<s>${esc(pick.input)}</s> isn't on our list.`;
  }
  $("reveal-answer").innerHTML = line;
  $("reveal-stat").textContent = pick.item ? statLine(pick.item) : "";
  $("btn-next").textContent = dive.round >= ROUNDS ? "See results" : "Next";
  $("reveal").hidden = false;
  $("btn-next").focus();
}

function statLine(item) {
  const m = item.signals.wiki_mentions;
  const parts = [m === 1 ? "Mentioned in 1 Houston article" : `Mentioned in ${m} Houston articles`];
  if (item.views) {
    const v = Math.round(item.views.median_daily);
    parts.push(v < 1 ? "under one Wikipedia view a day" : `${v} Wikipedia view${v === 1 ? "" : "s"} a day`);
  } else parts.push("no Wikipedia article of its own");
  return parts.join(" · ") + ".";
}

// ---------------------------------------------------------------- results
function finish() {
  show("screen-results");
  const score = total();
  const fresh = dive.picks.filter((p) => p.item && !saved.found.includes(p.item.name)).map((p) => p.item.name);
  saved.found.push(...fresh);
  saved.dives++;
  saved.best = Math.max(saved.best, score);
  store.save(saved);

  $("result-ft").textContent = score;
  $("result-rank").textContent = ZONES.find(([min]) => score >= min)[1];
  $("result-grid").textContent = dive.picks.map((p) => TIERS[p.points].emoji).join("");
  $("result-list").innerHTML = dive.picks
    .map((p) => {
      const name = p.item ? esc(p.item.name) : p.how === "none" ? `<s>${esc(p.input)}</s>` : p.how === "timeout" ? "Out of time" : "Passed";
      return `<li>${name} <span class="pts">${p.points}</span></li>`;
    })
    .join("");

  $("result-collection").textContent =
    `Collection: ${saved.found.length} of ${data.count}` + (fresh.length ? ` (+${fresh.length} new)` : "");

  const list = data.answers;
  const popular = list.filter((a) => a.points === 10).slice(0, 3).map((a) => a.name);
  const deep = shuffle(list.filter((a) => a.points === 85 && !used(a))).slice(0, 3).map((a) => a.name);
  const gem = list.find((a) => a.points === 100);
  $("result-popular").textContent = popular.join(", ");
  $("result-deep").textContent = deep.join(", ");
  $("result-gem").textContent = gem ? (used(gem) ? `${gem.name}, and you found it!` : gem.name) : "";
  renderFullList();
  setDepth(score);
}

function renderFullList() {
  const found = new Set(saved.found);
  $("full-list").innerHTML = [100, 10, 15, 30, 60, 85]
    .map((p) => {
      const names = data.answers.filter((a) => a.points === p);
      const items = names
        .map((a) => `<li class="${found.has(a.name) ? "got" : ""}">${esc(a.name)}</li>`)
        .join("");
      return `<h4>${TIERS[p].emoji} ${TIERS[p].name} · ${p} ft <small>(${names.length})</small></h4><ul>${items}</ul>`;
    })
    .join("");
}

function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

async function share() {
  const text = `Houstillion · Neighborhood Dive\n${total()} ft · ${$("result-rank").textContent}\n${$("result-grid").textContent}\n${location.href.split("#")[0]}`;
  try {
    if (navigator.share) await navigator.share({ text });
    else {
      await navigator.clipboard.writeText(text);
      $("toast").hidden = false;
      setTimeout(() => ($("toast").hidden = true), 1800);
    }
  } catch {
    /* share sheet dismissed */
  }
}

// ---------------------------------------------------------------- boot
async function boot() {
  try {
    data = await (await fetch(DATA_URL)).json();
  } catch {
    $("collection").textContent = "Couldn't load the neighborhood list. Refresh to try again.";
    return;
  }
  answers = buildIndex(data.answers, STRIP);
  rejects = buildIndex(data.rejects, STRIP);

  $("btn-start").onclick = startDive;
  $("answer-form").onsubmit = submit;
  $("btn-pass").onclick = () => settle({ input: "", item: null, points: 0, how: "pass" });
  $("btn-yes").onclick = () => pending && accept(pending.input, pending.item, "typo");
  $("btn-no").onclick = () => {
    hideNote();
    $("answer").select();
  };
  $("btn-next").onclick = nextRound;
  $("btn-again").onclick = startDive;
  $("btn-home").onclick = () => { dive = null; renderStart(); };
  $("btn-share").onclick = share;
  renderStart();
}

boot();
