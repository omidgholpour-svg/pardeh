"""ارتباط‌های محتوا را در links.json می‌سازد. اجرا: python3 scripts/build_links.py CONTENT_DIR EDITORIAL.json data/places.json
هر ارتباط: from، to، type، basis (از کجا آمده) و verify. ارتباط بر اساس لینک خود نویسنده «confirmed» و بقیه «review» است."""
import json, re, sys, pathlib, collections
from urllib.parse import unquote
d = pathlib.Path(sys.argv[1]); L = lambda n: json.load(open(d / f"{n}.json", encoding="utf-8"))
ed = json.load(open(sys.argv[2], encoding="utf-8")); places = {p["id"]: p for p in json.load(open(sys.argv[3], encoding="utf-8")) if not p["demo"]}
S, V, Q, R, H = map(L, ("stories", "venues", "stations", "routes", "hoods"))
norm = lambda s: re.sub(r"\s+", " ", re.sub("[\u200c\u200e\u200f\u00a0]", " ", s).replace("ي", "ی").replace("ك", "ک")).strip()
key = lambda u: unquote(re.sub(r"^https?://web\.archive\.org/web/\d+[a-z_]*/", "", u)).split("#")[0].split("?")[0].rstrip("/").replace("http://", "https://").replace("www.", "")
out, seen, dead = [], set(), []
def add(a, b, t, basis, verify, **k):
    if a != b and (a, b, t) not in seen: seen.add((a, b, t)); out.append({"from": a, "to": b, "type": t, "basis": basis, "verify": verify, **k})
def station_at(sid, i): return next((q["id"] for q in Q if q["story"] == sid and q["from"] <= i <= q["to"]), None)
def ev(sid, i): return {"block": i, **({"station": station_at(sid, i)} if station_at(sid, i) else {})}
for r in R:
    add(r["id"], r["story"], "route_story", "ساختار متن", "confirmed")
    for q in r["stations"]: add(q, r["id"], "station_route", "ساختار متن", "confirmed")
for v in V: add(v["id"], v["story"], "venue_story", "موضوع مطلب", "confirmed")
for s in S:
    if s["hood"]: add(s["id"], s["hood"], "story_hood", "گروه‌بندی دستی از روی نشانی", "review")
U = {key(s["source_url"]): s["id"] for s in S}
for s in S:
    for i, b in enumerate(s["blocks"]):
        for m in b.get("m", []):
            if m[2] == "a" and "peeyade.com" in m[3]:
                k = key(m[3])
                if k in U: add(s["id"], U[k], "story_story", "لینک نویسنده در متن", "confirmed", **ev(s["id"], i))
                elif not re.search(r"peeyade\.com(/(category|tag)/.*)?$", k): dead.append([s["id"], k])
names = ed["venue_names"]
for s in S:
    for v in V:
        rx = re.compile(r"(?<![آ-ی])" + re.escape(names[v["id"]]) + r"(?![آ-ی])")
        if v["story"] == s["id"]: continue
        i = next((i for i, b in enumerate(s["blocks"]) if rx.search(norm(b.get("t", "")))), None)
        if i is not None: add(s["id"], v["id"], "story_mentions_venue", "نام در متن", "review", **ev(s["id"], i))
B = {s["id"]: s["blocks"] for s in S}
for pid, al in ed["place_names"].items():
    assert pid in places
    for s in S:
        i = next((i for i, b in enumerate(s["blocks"]) if any(re.search(r"(?<![آ-ی])" + re.escape(a) + r"(?![آ-ی])", norm(b.get("t", ""))) for a in al)), None)
        if i is not None: add(pid, s["id"], "place_story", "نام در متن", "review", **ev(s["id"], i))
for qid, pid, t in ed["station_places"]:
    assert (pid in places or any(v["id"] == pid for v in V)) and any(q["id"] == qid for q in Q); add(qid, pid, t, "تطبیق دستی نام و نشانی", "review")
known = set(places) | {x["id"] for l in (S, V, Q, R, H) for x in l}
bad = [x for x in out if x["from"] not in known or x["to"] not in known]; assert not bad, bad[:3]
(d / "links.json").write_text("[\n" + ",\n".join(json.dumps(x, ensure_ascii=False) for x in out) + "\n]", encoding="utf-8")
print(collections.Counter(x["type"] for x in out), "لینک داخلی بدون مقصد:", dead)
