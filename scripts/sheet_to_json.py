"""گوگل‌شیت پرسه را به فایل‌های data/*.json تبدیل می‌کند.
اجرا: python3 scripts/sheet_to_json.py            (از شیت آنلاین)
      python3 scripts/sheet_to_json.py --dir csv/  (از فایل‌های CSV محلی، برای آزمایش)
فقط ردیف‌هایی با status=published منتشر می‌شوند. ردیف ۲ هر برگه توضیح فارسی است و خوانده نمی‌شود."""
import csv, io, json, sys, urllib.request, pathlib

SHEET_ID = "1w4GQ1wtraVDP0DXnK-CF6p9cHkk2Le9n2dIxN1l-EEU"
GIDS = {"places": 0, "events": 1, "sirs": 2, "sir_stops": 3}
OUT = pathlib.Path(__file__).resolve().parent.parent / "data"

def rows(tab, local=None):
    if local:
        text = (pathlib.Path(local) / f"{tab}.csv").read_text(encoding="utf-8")
    else:
        # خروجی CSV هر برگه با شناسهٔ ثابت؛ gviz خانه‌هایی مثل «18;20.5» را بی‌صدا خالی برمی‌گرداند
        url = f"https://docs.google.com/spreadsheets/d/{SHEET_ID}/export?format=csv&gid={GIDS[tab]}"
        text = urllib.request.urlopen(url, timeout=30).read().decode("utf-8")
    r = list(csv.reader(io.StringIO(text)))
    head = [h.strip() for h in r[0]]
    out = []
    for line in r[2:]:  # skip Persian label row
        d = dict(zip(head, [c.strip() for c in line]))
        if d.get("id") or d.get("sir_id"):
            out.append(d)
    return out

def num(v, default=0):
    try:
        f = float(v); return int(f) if f.is_integer() else f
    except (TypeError, ValueError):
        return default

lst = lambda v: [x.strip() for x in (v or "").split(";") if x.strip()]
pub = lambda d: d.get("status", "published").lower() == "published"
# demo نمونه | verified واقعی و تأییدشده | review واقعی و نیازمند بررسی (خانهٔ خالی هم یعنی همین)
state = lambda d: "demo" if truth(d.get("demo")) else ("verified" if d.get("verify", "").lower() == "verified" else "review")
truth = lambda v: str(v).strip().upper() in ("TRUE", "1", "YES")

def main(local=None):
    errors = []
    places = []
    for d in filter(pub, rows("places", local)):
        p = {"id": d["id"], "name": d["name"], "cat": d["cat"], "sub": d["sub"],
             "lat": num(d["lat"], None), "lng": num(d["lng"], None),
             "h": [num(d["open"]), num(d["close"])] if d.get("open") and d.get("close") else None,
             "best": [num(d["best_from"]), num(d["best_to"])] if d.get("best_from") and d.get("best_to")
                     else ([num(d["open"]), num(d["close"])] if d.get("open") and d.get("close") else [0, 24]),
             "price": num(d["price"], None) if d.get("price", "") != "" else None, "moods": lst(d["moods"]), "with": lst(d["with"]),
             "why": d["why"], "art": d.get("art") or "roof", "demo": truth(d.get("demo")), "verify": state(d)}
        if d.get("teaser"): p["teaser"] = d["teaser"]
        if p["lat"] is None or p["lng"] is None: errors.append(f"مکان {p['id']}: مختصات ندارد")
        places.append(p)
    ids = {p["id"] for p in places}
    events = []
    for d in filter(pub, rows("events", local)):
        if d["place"] not in ids: errors.append(f"رویداد {d['id']}: مکان {d['place']} پیدا نشد"); continue
        pl = next(p for p in places if p["id"] == d["place"])
        e = {"id": d["id"], "name": d["name"], "cat": d.get("cat") or "event", "sub": d["sub"], "place": d["place"],
             "lat": pl["lat"], "lng": pl["lng"], "times": [num(t) for t in lst(d["times"])], "days": num(d["days"], 1),
             "price": num(d["price"], None) if d.get("price", "") != "" else None, "moods": lst(d["moods"]), "with": lst(d["with"]), "why": d["why"],
             "art": d.get("art") or "theatre", "demo": truth(d.get("demo")), "verify": state(d)}
        if d.get("source_url"): e["source_url"] = d["source_url"]
        events.append(e)
    ids |= {e["id"] for e in events}
    stops = rows("sir_stops", local)
    sirs = []
    for d in filter(pub, rows("sirs", local)):
        st = sorted([s for s in stops if s["sir_id"] == d["id"]], key=lambda s: num(s["order"]))
        bad = [s["ref"] for s in st if s["ref"] not in ids]
        if bad or not st: errors.append(f"سیر {d['id']}: مرحله‌های نامعتبر {bad or 'ندارد'}"); continue
        sirs.append({"id": d["id"], "name": d["name"], "art": d.get("art") or "roof", "with": lst(d["with"]),
                     "slot": d["slot"], "story": d["story"], "cost": d["cost"], "demo": truth(d.get("demo")), "verify": state(d),
                     "stops": [{"ref": s["ref"], "at": num(s["at"]), "stay": num(s["stay"]), "note": s.get("note", ""),
                                "next_min": num(s["next_min"]), "next_by": s.get("next_by", "")} for s in st]})
    OUT.mkdir(exist_ok=True)
    for name, data in (("places", places), ("events", events), ("sirs", sirs)):
        (OUT / f"{name}.json").write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(places)} مکان، {len(events)} رویداد، {len(sirs)} سیر")
    for e in errors: print("هشدار:", e)

if __name__ == "__main__":
    main(sys.argv[2] if len(sys.argv) > 2 and sys.argv[1] == "--dir" else None)
