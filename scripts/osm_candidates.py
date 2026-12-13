"""فهرست خام مکان‌های تهران از OpenStreetMap (دادهٔ باز، © OpenStreetMap contributors، مجوز ODbL).
خروجی: data/candidates.csv با همان ستون‌های برگهٔ places و وضعیت draft، برای گزینش دستی."""
import csv, json, re, urllib.request, urllib.parse, pathlib

BBOX = "35.56,51.10,35.83,51.62"  # تهران
Q = f"""[out:json][timeout:120];(
nwr["amenity"~"^(cafe|theatre|cinema|arts_centre|restaurant|marketplace)$"]["name"]({BBOX});
nwr["tourism"~"^(museum|gallery|attraction|viewpoint)$"]["name"]({BBOX});
nwr["shop"="books"]["name"]({BBOX});
nwr["leisure"~"^(park|escape_game|amusement_arcade|bowling_alley)$"]["name"]({BBOX});
);out center tags;"""

# نوع OSM ← (دستهٔ پرسه، زیردسته، حال‌وهوا، همراه، تصویر)
MAP = {
 "cafe": ("cafe", "کافه", "calm", "solo;duo;friends", "cafe"),
 "restaurant": ("food", "رستوران", "food", "duo;friends;family", "dinner"),
 "theatre": ("art", "سالن تئاتر", "art;thrill", "duo;friends;solo", "theatre"),
 "cinema": ("art", "سینما", "art;thrill", "duo;friends;solo", "theatre"),
 "arts_centre": ("art", "فرهنگسرا و مرکز هنری", "art;new", "solo;duo;friends", "gallery"),
 "gallery": ("art", "گالری", "art;calm", "solo;duo", "gallery"),
 "museum": ("art", "موزه", "art;new", "solo;duo;family", "gallery"),
 "books": ("shop", "کتاب‌فروشی", "art;calm", "solo", "books"),
 "marketplace": ("shop", "بازار", "shop;walk", "friends;family;duo", "bazaar"),
 "park": ("walk", "پارک", "calm;walk", "solo;duo;family", "park"),
 "viewpoint": ("walk", "چشم‌انداز", "calm;walk;new", "duo;friends", "roof"),
 "attraction": ("walk", "جاذبه", "walk;new", "duo;friends;family", "roof"),
 "escape_game": ("night", "اتاق فرار", "thrill;new", "friends", "music"),
 "amusement_arcade": ("night", "بازی و سرگرمی", "thrill", "friends;family", "kids"),
 "bowling_alley": ("night", "بولینگ", "thrill", "friends;family", "kids"),
}
HEAD = ["id","name","cat","sub","lat","lng","open","close","best_from","best_to","price","moods","with","why","teaser","art","demo","status","osm_hours","website","instagram","address","source"]

def hours(oh):
    """«Mo-Su 09:00-23:00» یا «09:00-23:00» ← (۹، ۲۳)؛ بقیه خالی تا دستی پر شود."""
    m = re.fullmatch(r"(?:Mo-Su |Sa-Fr |Su-Sa )?(\d{1,2}):(\d\d)-(\d{1,2}):(\d\d)", (oh or "").strip())
    if not m: return "", ""
    o = int(m[1]) + int(m[2]) / 60; c = int(m[3]) + int(m[4]) / 60
    if c <= o: c += 24
    return round(o, 2), round(c, 2)

def main():
    req = urllib.request.Request("https://overpass-api.de/api/interpreter",
          data=urllib.parse.urlencode({"data": Q}).encode(), headers={"User-Agent": "parseh-app/1"})
    els = json.load(urllib.request.urlopen(req, timeout=180))["elements"]
    rows, seen = [], set()
    for e in els:
        t = e["tags"]; kind = t.get("amenity") or t.get("tourism") or ("books" if t.get("shop") == "books" else t.get("leisure"))
        if kind not in MAP: continue
        if kind == "park" and not (t.get("wikidata") or t.get("name:en")): continue  # پارک‌های کوچک محله‌ای حذف
        lat = e.get("lat") or e.get("center", {}).get("lat"); lng = e.get("lon") or e.get("center", {}).get("lon")
        name = t.get("name:fa") or t["name"]
        key = (name, round(lat, 3), round(lng, 3))
        if key in seen: continue
        seen.add(key)
        cat, sub, moods, wth, art = MAP[kind]; o, c = hours(t.get("opening_hours"))
        addr = " ".join(x for x in [t.get("addr:street", ""), t.get("addr:housenumber", "")] if x)
        rows.append([f"osm-{e['type'][0]}{e['id']}", name, cat, sub, round(lat, 6), round(lng, 6), o, c, "", "", "", moods, wth, "", "", art,
                     "FALSE", "draft", t.get("opening_hours", ""), t.get("website", "") or t.get("contact:website", ""),
                     t.get("contact:instagram", ""), addr, f"https://www.openstreetmap.org/{e['type']}/{e['id']}"])
    rows.sort(key=lambda r: (r[2], r[3], r[1]))
    out = pathlib.Path(__file__).resolve().parent.parent / "data" / "candidates.csv"
    with open(out, "w", newline="", encoding="utf-8") as f:
        csv.writer(f).writerows([HEAD] + rows)
    print(len(rows), "مکان")

if __name__ == "__main__":
    main()
