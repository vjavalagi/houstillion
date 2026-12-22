#!/usr/bin/env python3
"""Build the answer set for "Name a Houston neighborhood".

Sources (fetched from Wikipedia, cached in data/neighborhoods/raw/):
  1. The 88 City of Houston super neighborhoods (table in "List of neighborhoods in Houston")
  2. The alphabetical list of neighborhoods on the same page
  3. Category:Neighborhoods in Houston and Category:Gated communities in Houston

Then:
  - hand decisions from data/neighborhoods/overrides.json (exclusions, article fixes, aliases)
  - aliases from Wikipedia redirects to each article
  - rarity from Wikipedia page views over the last 60 days

Outputs data/neighborhoods/neighborhoods.json and data/neighborhoods/REVIEW.md.

Usage:  python3 scripts/build_neighborhoods.py            (uses cached raw data if present)
        python3 scripts/build_neighborhoods.py --refresh  (re-fetch everything)
"""
import datetime as dt
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIR = ROOT / "data" / "neighborhoods"
RAW = DIR / "raw"
UA = "houstillion-data-script/0.1 (educational trivia project)"
API = "https://en.wikipedia.org/w/api.php"
LIST_PAGE = "List of neighborhoods in Houston"
CATEGORIES = ["Category:Neighborhoods in Houston", "Category:Gated communities in Houston"]
VIEW_DAYS = 60
REFRESH = "--refresh" in sys.argv

# Tiers for places that have their own article, by page-view rank (share of the list, most viewed first).
# Same shape as doomscrillion's NYC lists: about 8 / 12 / 30 / 35 / 15 %.
TIER_CUTS = [(0.08, 10), (0.20, 30), (0.50, 60), (0.85, 85), (1.00, 100)]
# Places without an article of their own: real but unmeasurable, so they sit in the middle-deep tier.
NO_ARTICLE_POINTS = 85


# ---------------------------------------------------------------- fetching
def get_json(url, params=None):
    if params:
        url += "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for attempt in range(6):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            print(f"HTTP {e.code}, retrying", file=sys.stderr)
            time.sleep(5 * 2 ** attempt)
    raise RuntimeError("failed: " + url)


def cached(name, fetch):
    path = RAW / name
    if path.exists() and not REFRESH:
        return json.loads(path.read_text())
    data = fetch()
    RAW.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=1, ensure_ascii=False))
    return data


def fetch_wikitext():
    d = get_json(API, {"action": "parse", "page": LIST_PAGE, "prop": "wikitext|revid", "format": "json", "formatversion": 2})
    return {"title": d["parse"]["title"], "revid": d["parse"]["revid"], "wikitext": d["parse"]["wikitext"]}


def fetch_category(cat):
    out = []
    params = {"action": "query", "list": "categorymembers", "cmtitle": cat, "cmlimit": 500, "cmnamespace": 0, "format": "json"}
    while True:
        d = get_json(API, params)
        out += [m["title"] for m in d["query"]["categorymembers"]]
        if "continue" not in d:
            return out
        params.update(d["continue"])


def resolve_titles(titles):
    """title -> {"resolved": title or None, "redirects_in": [titles that redirect to it]}"""
    out = {}
    titles = sorted(set(titles))
    for i in range(0, len(titles), 50):
        batch = titles[i : i + 50]
        params = {"action": "query", "titles": "|".join(batch), "redirects": 1, "prop": "redirects",
                  "rdnamespace": 0, "rdlimit": "max", "format": "json", "formatversion": 2}
        d = get_json(API, params)
        q = d["query"]
        norm = {n["from"]: n["to"] for n in q.get("normalized", [])}
        redir = {r["from"]: r["to"] for r in q.get("redirects", [])}
        pages = {p["title"]: p for p in q["pages"]}
        for t in batch:
            t2 = norm.get(t, t)
            t3 = redir.get(t2, t2)
            p = pages.get(t3)
            if not p or p.get("missing"):
                out[t] = {"resolved": None, "redirects_in": []}
            else:
                out[t] = {"resolved": t3, "redirects_in": [r["title"] for r in p.get("redirects", [])]}
    return out


def fetch_views(titles):
    """Daily user page views over the last VIEW_DAYS days, 10 titles per request (PageViewInfo API)."""
    out = {}
    titles = sorted(set(titles))
    for i in range(0, len(titles), 10):
        batch = titles[i : i + 10]
        params = {"action": "query", "titles": "|".join(batch), "prop": "pageviews", "pvipdays": VIEW_DAYS,
                  "format": "json", "formatversion": 2}
        while True:
            d = get_json(API, params)
            for p in d["query"]["pages"]:
                if "pageviews" in p:
                    out[p["title"]] = p["pageviews"]
            if "continue" not in d:
                break
            params.update(d["continue"])
            time.sleep(2)
        time.sleep(3)
    return out


# ---------------------------------------------------------------- parsing
LINK = re.compile(r"\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]")


def clean(s):
    s = re.sub(r"<ref[^>]*/>|<ref.*?</ref>", "", s, flags=re.S)
    s = s.replace("&nbsp;", " ").replace(" ", " ")
    return re.sub(r"\s+", " ", s).strip(" *")


def plain(s):
    return clean(LINK.sub(lambda m: m.group(2) or m.group(1), s))


def base(title):
    """Comparable core of a place name: 'Fifth Ward, Houston' -> 'fifth ward'."""
    t = re.sub(r"\s*\(.*?\)", "", title)
    t = re.sub(r"(,\s*(Houston|Texas|Montrose|TX|Tex\.?))+$", "", t)
    return re.sub(r"[^a-z0-9]+", " ", t.lower()).strip()


def display_from_title(title):
    t = re.sub(r"\s*\((Houston|Greater Houston|subdivision|district)\)", "", title)
    t = re.sub(r"(,\s*(Houston|Texas|Montrose))+$", "", t)
    return t.strip()


def parse_super_neighborhoods(wikitext):
    table = wikitext[wikitext.find('{| class="wikitable"') :]
    table = table[: table.find("|}")]
    out = []
    for row in table.split("|-"):
        cells = [c[1:].strip() for c in row.strip().split("\n") if c.startswith("|") and not c.startswith("|+")]
        if len(cells) < 2 or not cells[0].isdigit():
            continue
        num, cell = int(cells[0]), cells[1]
        formerly = []
        m = re.search(r"\(formerly (.*?)\)", cell)
        if m:
            formerly = [plain(x) for x in m.group(1).split("/")]
            cell = cell[: m.start()].strip()
        full = plain(cell)
        # Split "A/B" outside of links, but keep names like "Fort Bend/Houston" whole.
        parts = re.split(r"/(?![^\[]*\]\])", cell)
        if any(plain(p) == "Houston" for p in parts):
            parts = [cell]
        for p in parts:
            link = LINK.search(p)
            name = plain(p)
            out.append({"name": name, "link": link.group(1).strip() if link else None,
                        "sn": num, "sn_name": full, "aliases": formerly})
    return out


def parse_alpha_list(wikitext):
    start = wikitext.find("==Alphabetical list of neighborhoods==")
    end = wikitext.find("==See also==")
    out = []
    for line in wikitext[start:end].splitlines():
        if not line.strip().startswith("*"):
            continue
        body = re.sub(r"<ref.*?(</ref>|/>)", "", line.strip().lstrip("*"), flags=re.S)
        for part in re.split(r"/(?![^\[]*\]\])", body):
            link = LINK.search(part)
            name = plain(part)
            if name:
                out.append({"name": name, "link": link.group(1).strip() if link else None, "full": plain(body)})
    return out


# ---------------------------------------------------------------- build
def main():
    overrides = json.loads((DIR / "overrides.json").read_text())
    exclude = overrides["exclude"]
    forced_article = {k: v for k, v in overrides["article"].items() if not k.startswith("_")}
    extra_aliases = {k: v for k, v in overrides["aliases"].items() if not k.startswith("_")}

    page = cached("list_page.json", fetch_wikitext)
    cats = cached("categories.json", lambda: {c: fetch_category(c) for c in CATEGORIES})

    raw = []  # candidate rows: name, link, source tags, aliases
    for r in parse_super_neighborhoods(page["wikitext"]):
        raw.append({"name": r["name"], "link": r["link"], "aliases": r["aliases"],
                    "source": f"super_neighborhood #{r['sn']} ({r['sn_name']})", "sn": r["sn"]})
    for r in parse_alpha_list(page["wikitext"]):
        raw.append({"name": r["name"], "link": r["link"], "source": "wikipedia_list", "aliases": []})
    for cat, titles in cats.items():
        for t in titles:
            raw.append({"name": display_from_title(t), "link": t, "aliases": [], "source": "wikipedia_category"})
    for x in overrides["extra"]:
        raw.append({"name": x["name"], "link": x.get("article"), "aliases": x.get("aliases", []), "source": "manual"})

    # Tidy names: "Greater X" -> X, "X Area" -> X (keep the long form as an alias).
    for r in raw:
        n = r["orig"] = r["name"]
        short = re.sub(r"^Greater ", "", re.sub(r" Area$", "", n))
        if short != n and short != "Houston":
            r["aliases"].append(n)
            r["name"] = short

    excluded = []
    kept = []
    for r in raw:
        reason = exclude.get(r["name"]) or exclude.get(r["orig"])
        if reason:
            excluded.append({"name": r["name"], "source": r["source"], "reason": reason})
        else:
            kept.append(r)

    # Resolve article links.
    links = {r["link"] for r in kept if r["link"]} | {v for v in forced_article.values() if v}
    resolved = cached("resolved.json", lambda: resolve_titles(links))
    missing = [l for l in links if l not in resolved]
    if missing:
        resolved.update(resolve_titles(missing))
        (RAW / "resolved.json").write_text(json.dumps(resolved, indent=1, ensure_ascii=False))

    for r in kept:
        forced_key = next((k for k in (r["orig"], r["name"]) if k in forced_article), None)
        if forced_key:
            art = forced_article[forced_key]
            r["article"] = resolved.get(art, {}).get("resolved") if art else None
            r["article_note"] = "set by hand in overrides.json"
            continue
        r["article"] = None
        if r["link"]:
            res = resolved.get(r["link"], {}).get("resolved")
            # A link that redirects to a differently named page means the place has no article of its own.
            if res and base(res) in (base(r["link"]), base(r["name"])):
                r["article"] = res
            elif res:
                r["article_note"] = f"link goes to '{res}', not its own article"

    # Merge: same article = same place; otherwise same name = same place.
    places = {}
    for r in kept:
        key = "a:" + r["article"] if r["article"] else "n:" + base(r["name"])
        p = places.setdefault(key, {"names": [], "aliases": set(), "article": r["article"], "sources": [], "notes": set()})
        p["names"].append((r["source"], r["name"]))
        p["aliases"].update(r["aliases"])
        p["sources"].append(r["source"])
        if r.get("article_note"):
            p["notes"].add(r["article_note"])

    # Pick a canonical name: list name first, then manual, category, super neighborhood.
    order = {"wikipedia_list": 0, "manual": 1, "wikipedia_category": 2}
    for p in places.values():
        names = sorted(p["names"], key=lambda sn: order.get(sn[0], 3))
        p["name"] = names[0][1]
        for _, n in names[1:]:
            p["aliases"].add(n)

    # Parts of slash names are aliases ("Lazybrook/Timbergrove" accepts "Lazybrook" and "Timbergrove"),
    # and hand aliases from overrides.json.
    for p in places.values():
        for n in [p["name"], *p["aliases"]]:
            if "/" in n and "Houston" not in n.split("/"):
                p["aliases"].update(x.strip() for x in n.split("/"))
        p["aliases"].update(extra_aliases.get(p["name"], []))

    # A place with no article that has the same name as (or is an alias of) another place is that place,
    # e.g. "Briar Meadow" -> Briarmeadow, "Binz" -> Museum Park, "West Oaks" from "Eldridge/West Oaks".
    def squash(x):
        return base(x).replace(" ", "")
    owners = {}  # squashed name or alias -> places that use it; article places first
    for k, p in sorted(places.items(), key=lambda kv: kv[1]["article"] is None):
        for n in [p["name"], *p["aliases"]]:
            owners.setdefault(squash(n), [])
            if k not in owners[squash(n)]:
                owners[squash(n)].append(k)
    for k in list(places):
        p = places[k]
        if p["article"]:
            continue
        target = next((o for o in owners.get(squash(p["name"]), []) if o != k and o in places), None)
        if not target:
            continue
        t = places[target]
        t["aliases"].add(p["name"])
        t["aliases"].update(p["aliases"])
        t["sources"] += p["sources"]
        t["notes"].update(p["notes"])
        del places[k]

    # Aliases from Wikipedia redirects, kept only when they look like another spelling of the same name:
    # they must share a distinctive word with it and not look like a building, business or organization.
    generic = {"houston", "district", "management", "greater", "area", "texas", "the", "and", "park", "place",
               "village", "villages", "heights", "oaks", "ward", "north", "south", "east", "west", "city", "center"}
    junk = re.compile(r"\d|association|civic|club|corporation|\binc\b|owners|house|tower|centre|center|mall|"
                      r"authority|development|redevelopment|observer|pulse|nightclub|golf|course|ghetto|\.com|management", re.I)
    drop = {base(a) for a in overrides.get("drop_aliases", [])}
    for p in places.values():
        if not p["article"]:
            continue
        own = {w for w in base(p["name"]).split() if len(w) >= 4 and w not in generic}
        info = resolved.get(p["article"]) or {}
        for t in info.get("redirects_in", []) + [p["article"]]:
            a = display_from_title(t)
            words = set(base(a).split())
            if own & words and not junk.search(a) and base(a) not in drop:
                p["aliases"].add(a)

    # Drop aliases that are another place's name, duplicates of the name, or listed in drop_aliases.
    names = {squash(p["name"]) for p in places.values()}
    for p in places.values():
        keep = {}
        for a in p["aliases"]:
            b = squash(a)
            if not b or b == squash(p["name"]) or b in names or base(a) in drop:
                continue
            keep.setdefault(b, a)
        p["aliases"] = sorted(keep.values(), key=str.lower)

    # Page views.
    # The window is pinned to the newest cached snapshot so rebuilds are repeatable; --refresh takes a new one.
    snaps = sorted(RAW.glob("pageviews_daily_*.json"))
    if snaps and not REFRESH:
        end = dt.datetime.strptime(snaps[-1].stem.rsplit("_", 1)[1], "%Y%m%d").date()
    else:
        end = dt.date.today() - dt.timedelta(days=1)
    start = end - dt.timedelta(days=VIEW_DAYS - 1)
    articles = sorted({p["article"] for p in places.values() if p["article"]})
    views = cached(f"pageviews_daily_{end:%Y%m%d}.json", lambda: fetch_views(articles))
    lacking = [a for a in articles if a not in views]
    if lacking:
        views.update(fetch_views(lacking))
        (RAW / f"pageviews_daily_{end:%Y%m%d}.json").write_text(json.dumps(views, indent=1, ensure_ascii=False))
    def stats(a):
        days = sorted(v or 0 for v in (views.get(a) or {}).values()) or [0]
        mid = len(days) // 2
        median = days[mid] if len(days) % 2 else (days[mid - 1] + days[mid]) / 2
        return {"median_daily": median, "total": sum(days)}
    stat = {a: stats(a) for a in articles}

    with_article = sorted((p for p in places.values() if p["article"]), key=lambda p: (-stat[p["article"]]["median_daily"], -stat[p["article"]]["total"]))
    n = len(with_article)
    for i, p in enumerate(with_article):
        p["views"] = stat[p["article"]]
        p["points"] = next(pts for cut, pts in TIER_CUTS if (i + 1) / n <= cut)
    for p in places.values():
        if not p["article"]:
            p["views"] = None
            p["points"] = NO_ARTICLE_POINTS
    # Hand point fixes where page views clearly disagree with how often people say a name.
    fixes = {k: v for k, v in overrides.get("points", {}).items() if not k.startswith("_")}
    for p in places.values():
        if p["name"] in fixes:
            p["computed_points"] = p["points"]
            p["points"] = fixes[p["name"]]["points"]
            p["notes"].add("points set by hand: " + fixes[p["name"]]["reason"])

    result = sorted(places.values(), key=lambda p: (-(p["views"]["median_daily"] if p["views"] else -1),
                                                -(p["views"]["total"] if p["views"] else 0), p["name"].lower()))
    out = {
        "prompt": "Name a Houston neighborhood",
        "built": dt.date.today().isoformat(),
        "rule": "A named neighborhood inside Houston city limits. Separate cities, unincorporated areas, "
                "management districts and compass regions are excluded.",
        "rarity": f"Median daily English Wikipedia page views (users only), {start} to {end}. Places with their own article are ranked: "
                  "top 8% = 10, next 12% = 30, next 30% = 60, next 35% = 85, bottom 15% = 100. "
                  f"Places with no article = {NO_ARTICLE_POINTS}. A few points are set by hand (see notes).",
        "sources": {"wikipedia_page": f"{page['title']} (revision {page['revid']})", "categories": CATEGORIES},
        "count": len(result),
        "answers": [
            {"name": p["name"], "aliases": p["aliases"], "points": p["points"], "views": p["views"],
             "article": p["article"], "sources": sorted(set(p["sources"])), **({"notes": sorted(p["notes"])} if p["notes"] else {})}
            for p in result
        ],
        "excluded": sorted(excluded, key=lambda e: e["name"]),
        "rejects": rejects(excluded, overrides),
    }
    (DIR / "neighborhoods.json").write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
    write_review(out)
    tiers = {}
    for a in out["answers"]:
        tiers[a["points"]] = tiers.get(a["points"], 0) + 1
    print(f"{out['count']} answers, {len(excluded)} excluded rows. Tiers: {dict(sorted(tiers.items()))}")


def rejects(excluded, overrides):
    """Near misses the game explains: hand list (name|alias|...) plus rows excluded from the sources."""
    out = {}
    for key, reason in overrides.get("near_miss", {}).items():
        if key.startswith("_"):
            continue
        name, *aliases = [x.strip() for x in key.split("|")]
        out[name] = {"name": name, "aliases": aliases, "reason": reason}
    for e in excluded:
        out.setdefault(e["name"], {"name": e["name"], "aliases": [], "reason": e["reason"]})
    return sorted(out.values(), key=lambda r: r["name"])


def write_review(out):
    lines = [f"# Houston neighborhoods: answer set review", "",
             f"{out['count']} answers. Built {out['built']}.", "", f"**Rule:** {out['rule']}", "", f"**Rarity:** {out['rarity']}", ""]
    for pts in (10, 30, 60, 85, 100):
        rows = [a for a in out["answers"] if a["points"] == pts]
        lines += [f"## {pts} points ({len(rows)})", "", "| Name | Views/day (median) | Views (60d) | Also accepts | Sources |", "|---|---|---|---|---|"]
        for a in rows:
            src = ", ".join("SN" if s.startswith("super") else s.replace("wikipedia_", "") for s in a["sources"])
            v = a["views"] or {}
            lines.append(f"| {a['name']} | {v.get('median_daily', '—')} | {v.get('total', '—')} | {', '.join(a['aliases'])} | {src} |")
        lines.append("")
    lines += ["## Excluded", "", "| Name | Reason | Source |", "|---|---|---|"]
    seen = set()
    for e in out["excluded"]:
        if e["name"] in seen:
            continue
        seen.add(e["name"])
        lines.append(f"| {e['name']} | {e['reason']} | {e['source']} |")
    (DIR / "REVIEW.md").write_text("\n".join(lines) + "\n")


if __name__ == "__main__":
    main()
