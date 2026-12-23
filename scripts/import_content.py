"""ورود مطالب به مدل محتوای پرسه.
اجرا: python3 scripts/import_content.py OUT_DIR EDITORIAL.json RAW1.json [RAW2.json ...]
ورودی خام و خروجی خصوصی‌اند و نباید در این مخزن عمومی قرار بگیرند (پوشهٔ content/ در .gitignore است).
متن خلاصه، اصلاح یا حذف نمی‌شود. هر مطلب با متن HTML اصلی حرف‌به‌حرف مقایسه می‌شود و با کوچک‌ترین اختلاف، کار متوقف می‌شود."""
import json, re, sys, pathlib
from urllib.parse import unquote
from bs4 import BeautifulSoup, NavigableString, Comment

BLOCK = {"p": "p", "h1": "h2", "h2": "h2", "h3": "h3", "h4": "h3", "h5": "h3", "h6": "h3", "li": "li", "figcaption": "cap", "blockquote": "quote"}
CONTAINER = {"div", "ul", "ol", "figure", "section", "table", "tbody", "tr", "td", "blockquote"}
squash = lambda s: re.sub(r"\s+", "", s)
norm = lambda s: re.sub(r"\s+", " ", re.sub("[\u200c\u200e\u200f\u00a0]", " ", s).replace("ي", "ی").replace("ك", "ک")).strip()

class Blocks:
    """HTML را به فهرست بلوک تبدیل می‌کند: متن، بازه‌های درشت/مورب/لینک، تصویر و جداکننده؛ با همان ترتیب"""
    def __init__(self): self.out, self.t, self.m, self.k = [], "", [], None
    def flush(self):
        lead = len(self.t) - len(self.t.lstrip()); t = self.t.strip()
        if t:
            b = {"k": self.k or "p", "t": t}
            m = [[max(0, a - lead), min(len(t), z - lead), *r] for a, z, *r in self.m if z - lead > 0 and a - lead < len(t) and z > a]
            if m: b["m"] = m
            self.out.append(b)
        self.t, self.m = "", []
    def text(self, s):
        s = re.sub(r"[ \t\r\n\f]+", " ", s)
        if s.startswith(" ") and (not self.t or self.t[-1] in " \n"): s = s[1:]
        self.t += s
    def walk(self, node, kind=None):
        for e in node.children:
            if isinstance(e, Comment): continue
            if isinstance(e, NavigableString): self.k = self.k or kind; self.text(str(e)); continue
            n = e.name
            if n in ("script", "style", "noscript"): continue
            if n == "br": self.t = self.t.rstrip(" ") + "\n"; continue
            if n == "hr": self.flush(); self.out.append({"k": "hr"}); continue
            if n == "img":
                keep = (self.t, self.m); inline = bool(self.t.strip())
                if not inline: self.flush()
                self.out.append({"k": "img", "u": e.get("src", ""), "alt": e.get("alt", ""), "set": e.get("srcset", ""), "w": e.get("width"), "h": e.get("height")}); continue
            if n in BLOCK or n in CONTAINER:
                self.flush(); old = self.k; self.k = BLOCK.get(n, kind)
                self.walk(e, self.k); self.flush(); self.k = old if n not in BLOCK else kind; continue
            a = len(self.t); self.walk(e, kind); z = len(self.t)
            r = {"strong": ["b"], "b": ["b"], "em": ["i"], "i": ["i"]}.get(n) or (["a", e.get("href", "")] if n == "a" and e.get("href") else None)
            if r: self.m.append([a, z, *r])

ST = re.compile(r"^\W*ایستگاه(?: های)?\s+(اول|دوم|سوم|چهارم|پنجم|ششم|هفتم|هشتم|نهم|دهم|یازدهم|دوازدهم|سیزدهم|چهارده\S*|فرعی|آخر)\s*[:؛]\s*(.+)$")
LAB = re.compile(r"^\W*(نشونی|نشانی|نشون ی|آدرس|محل)[^:\n]{0,90}:")
NOTADR = re.compile(r"اینستاگرام|منو|سایت|صفحه|اینترنتی|اپلیکیشن|ایمیل|کانال")
META = [("range", r"^محدوده ی مسیر"), ("duration", r"^(مدت زمان|مدت مسیر|زمان لازم)"), ("wheelchair", r"^دسترسی معلولین"), ("bike", r"^(امکان رکاب|دسترسی با دوچرخه)"), ("tips", r"^نکات مسیر"), ("goal", r"^هدف از مسیر"), ("route_name", r"^نام مسیر")]
CRED = re.compile(r"^\W*(طراح مسیر[^:]*|نگارش و طراحی مسیر|طراحی و نگارش مسیر|عکس[^:]{0,20}|ویدیوگرافر|با تشکر از)\s*:?\s*(.{3,160})$")
val = lambda t: re.split(r"[:：]", t, maxsplit=1)[1].strip()

def main(out, editorial, raws):
    out = pathlib.Path(out); out.mkdir(parents=True, exist_ok=True)
    ed = json.load(open(editorial, encoding="utf-8"))
    raw = [r for f in raws for r in json.load(open(f, encoding="utf-8"))]
    stories, routes, stations, images, venues, issues = [], [], [], [], [], []
    seen = set()
    for r in raw:
        s = BeautifulSoup(r["html"], "html.parser"); c = s.select_one(".entry-content")
        wp = s.select_one("input[name=comment_post_ID]")["value"]; sid = f"pd-{wp}"
        if sid in seen: issues.append(["duplicate_story", sid, r["title"]]); continue
        seen.add(sid)
        w = Blocks(); w.walk(c); w.flush(); B = w.out
        a, b = squash("".join(str(t) for t in c.find_all(string=True) if not isinstance(t, Comment) and t.parent.name not in ("script", "style", "noscript"))), squash("".join(x.get("t", "") for x in B))
        if a != b:
            i = next((i for i, (x, y) in enumerate(zip(a, b)) if x != y), min(len(a), len(b)))
            sys.exit(f"متن {sid} با اصل یکی نیست، نویسهٔ {i}: …{a[i-20:i+30]}… / …{b[i-20:i+30]}…")
        E = ed["stories"].get(sid, {}); tm = s.find("time"); credits = []
        title = s.find("h1").get_text(strip=True); byline = s.select_one(".entry-author a")
        credits.append({"role": "author", "name": byline.get_text(strip=True) if byline else "", "source": "byline"})
        meta, cur, st, dup = {}, None, [], {}
        for i, x in enumerate(B):
            if x["k"] == "img":
                iid = f"{sid}-i{sum(1 for y in images if y['story'] == sid) + 1:02d}"
                big = max(re.findall(r"(\S+)\s+(\d+)w", x.pop("set") or ""), key=lambda z: int(z[1]), default=(x["u"], 0))[0]
                images.append({"id": iid, "story": sid, "station": st[-1]["id"] if st else None, "url": x["u"], "url_largest": big, "alt": x["alt"], "caption": "", "width": x["w"], "height": x["h"], "credit": "", "file": None, "license": "unknown", "publish": "private"})
                B[i] = {"k": "img", "ref": iid}; continue
            if x["k"] == "hr": continue
            t, n = x["t"], norm(x["t"])
            if x["k"] == "cap" and images and images[-1]["story"] == sid: images[-1]["caption"] = t
            if len(n) > 25:
                if n in dup: x["dup"] = dup[n]; issues.append(["repeated_paragraph", sid, f"بلوک {i} تکرار بلوک {dup[n]}: {t[:50]}"])
                else: dup[n] = i
            for line in t.split("\n"):
                nl = norm(line)
                for k, rx in META:
                    if re.search(rx, nl) and ":" in nl and len(nl) < 330 and k not in meta: meta[k] = val(line)
                m = CRED.match(nl)
                if m and not (len(nl) > 200) and (":" in nl or nl.startswith("با تشکر")):
                    k, v = m.group(1), m.group(2)
                    for role, key in (("route_designer", "طراح"), ("writer", "نگارش"), ("photographer", "عکس"), ("videographer", "ویدیو"), ("thanks", "تشکر")):
                        if key in k and not any(z["role"] == role and z["name"] == v for z in credits): credits.append({"role": role, "name": v, "source": f"متن، بلوک {i}"})
            first = norm(t.split("\n")[0]); m = ST.match(first) if x["k"] != "cap" else None
            if m and len(first) < 140 and "dup" not in x and not (st and st[-1]["title_norm"] == m.group(2)):
                ttl = re.split(r"[:؛]", t.split("\n")[0], maxsplit=1)[1].strip(" \u200c:")
                st.append({"id": f"{sid}-s{len(st)+1:02d}", "route": f"r-{wp}", "story": sid, "order": len(st) + 1, "label": m.group(1), "side": m.group(1) == "فرعی", "title": ttl, "title_norm": m.group(2), "address": "", "address_block": None, "lat": None, "lng": None, "coord_status": "missing", "from": i, "to": None, "publish": "private"})
                if len(st) > 1: st[-2]["to"] = i - 1
            if st and not st[-1]["address"]:
                for line in t.split("\n"):
                    if LAB.match(norm(line)) and not NOTADR.search(norm(line).split(":")[0]) and len(line) < 260: st[-1]["address"] = val(line); st[-1]["address_block"] = i; break
        if st:
            st[-1]["to"] = len(B) - 1
            fix = ed.get("station_address_blocks", {})
            for q in st:
                q.pop("title_norm")
                if not q["address"] and q["id"] in fix: q["address"] = B[fix[q["id"]]]["t"]; q["address_block"] = fix[q["id"]]
                if not q["address"]: issues.append(["station_without_address", q["id"], f"{title} · {q['title']}"])
            seq = [q["label"] for q in st if not q["side"]]; order = "اول دوم سوم چهارم پنجم ششم هفتم هشتم نهم دهم یازدهم دوازدهم سیزدهم چهاردهم".split()
            idx = [next((j for j, o in enumerate(order) if l.startswith(o[:6]) and (l == o or o == "چهاردهم")), None) for l in seq]
            if idx != list(range(len(idx))): issues.append(["station_numbering", f"r-{wp}", "شماره‌ها در متن اصلی پشت سر هم نیست: " + "، ".join(seq)])
            stations += st
            routes.append({"id": f"r-{wp}", "story": sid, "title": title, **{k: meta.get(k, "") for k, _ in META}, "hood": E.get("hood"), "stations": [q["id"] for q in st], "intro_to": st[0]["from"] - 1, "publish": "private", "verify": "review"})
            if not meta.get("duration"): issues.append(["route_without_duration", f"r-{wp}", title])
        ph = next((z["name"] for z in credits if z["role"] == "photographer"), "")
        mine = [im for im in images if im["story"] == sid]
        for im in mine: im["credit"] = ph
        if mine and not ph: issues.append(["images_without_photographer", sid, f"{title} · {len(mine)} تصویر"])
        lines = [(i, l) for i, x in enumerate(B) if "t" in x and "dup" not in x for l in x["t"].split("\n")]
        pick = lambda rx, bad=None: list(dict.fromkeys(val(l) for _, l in lines if re.search(rx, norm(l)) and ":" in l and len(l) < 420 and not (bad and bad.search(norm(l).split(":")[0])) and val(l)))
        body = " ".join(x["t"] for x in B if "t" in x)
        flags = [k for k, v in (("sponsor_mention", re.search("حامی|اسپانسر", body)), ("quoted_verse", sid in ed.get("quoted_verse", {}))) if v]
        story = {"id": sid, "wp_id": int(wp), "title": title, "kind": E.get("kind", "place"), "cat": E.get("cat", "walk"), "hood": E.get("hood"), "date_text": tm.get_text(strip=True) if tm else "", "categories": [x.get_text(strip=True) for x in s.select(".entry-categories a[rel~=tag]")], "tags": [x.get_text(strip=True) for x in s.select(".entry-tags a")],
                 "credits": credits, "source_url": unquote(r["url"]), "route": f"r-{wp}" if st else None, "images": [im["id"] for im in mine], "words": len(body.split()), "chars": len(a), "flags": flags, "publish": "private", "license": "unknown", "verify": "review", "blocks": B}
        stories.append(story)
        if E.get("venue"):
            adr = E.get("address") or pick(LAB.pattern, NOTADR)
            venues.append({"id": f"v-{wp}", "story": sid, "name": title, "cat": story["cat"], "hood": E.get("hood"), "addresses": adr, "hours_text": pick(r"^\W*ساعت\S* کار"), "hours_as_of": story["date_text"], "phone_text": pick(r"^\W*(تلفن|شماره)"), "instagram": list(dict.fromkeys(z for _, l in lines for z in re.findall(r"@([\w.]{3,30})", l) if z != "peeyade")), "lat": None, "lng": None, "coord_status": "missing", "verify": "review", "publish": "private"})
            if not adr: issues.append(["venue_without_address", f"v-{wp}", title])
        for f in flags: issues.append([f, sid, title])
    hoods = [{"id": h["id"], "title": h["title"], "names": h["title"].split(" و "), "lat": None, "lng": None, "verify": "review", "basis": "گروه‌بندی دستی از روی نشانی و متن"} for h in ed["hoods"]]
    for x in stories:
        if not x["hood"]: issues.append(["story_without_hood", x["id"], x["title"]])
    # مختصات فقط از تأییدهای نقطه‌به‌نقطه در editorial.json می‌آید؛ هیچ مختصاتی حدس زده نمی‌شود
    for i, c in ed.get("station_coords", {}).items():
        q = next(x for x in stations if x["id"] == i); q.update(lat=c["lat"], lng=c["lng"], coord_status="verified", coord_by=c["by"], coord_date=c["date"], coord_source=c["source"])
    for name, d in dict(stories=stories, routes=routes, stations=stations, venues=venues, hoods=hoods, images=images).items():
        (out / f"{name}.json").write_text("[\n" + ",\n".join(json.dumps(x, ensure_ascii=False) for x in d) + "\n]", encoding="utf-8")
    (out / "issues.json").write_text(json.dumps(issues, ensure_ascii=False, indent=1), encoding="utf-8")
    print({k: len(v) for k, v in dict(stories=stories, routes=routes, stations=stations, venues=venues, hoods=hoods, images=images, issues=issues).items()})

if __name__ == "__main__": main(sys.argv[1], sys.argv[2], sys.argv[3:])
