#!/usr/bin/env python3
"""پشتیبان و بازیابی محتوای خصوصی پرسه. خود محتوا هرگز وارد این مخزن نمی‌شود.
  python3 scripts/private_backup.py pack    پوشهٔ‌محتوا فایل.zip [فایل‌های خام ...]
  python3 scripts/private_backup.py restore فایل.zip پوشهٔ‌مقصد
restore پیش از نوشتن، اثر انگشت همهٔ فایل‌ها را می‌سنجد و روی پوشهٔ پر نمی‌نویسد."""
import sys, json, hashlib, zipfile, pathlib
sha = lambda b: hashlib.sha256(b).hexdigest()
def pack(src, out, *raw):
    F = {'content/' + p.name: p.read_bytes() for p in sorted(pathlib.Path(src).glob('*.json'))}
    F |= {f'raw/{i+1}-{pathlib.Path(r).name}': pathlib.Path(r).read_bytes() for i, r in enumerate(raw)}
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        for n, b in F.items(): z.writestr(n, b)
        z.writestr('manifest.json', json.dumps({n: sha(b) for n, b in F.items()}, ensure_ascii=False, indent=1))
    print(len(F), 'فایل در', out)
def restore(src, dst):
    d = pathlib.Path(dst)
    if d.exists() and any(d.iterdir()): sys.exit('پوشهٔ مقصد خالی نیست')
    with zipfile.ZipFile(src) as z:
        m = json.loads(z.read('manifest.json')); F = {n: z.read(n) for n in m}
    bad = [n for n in m if sha(F[n]) != m[n] or '..' in n or n.startswith('/')]
    if bad: sys.exit('فایل خراب: ' + ', '.join(bad))
    for n, b in F.items(): (d / n).parent.mkdir(parents=True, exist_ok=True); (d / n).write_bytes(b)
    print(len(F), 'فایل سالم بازیابی شد در', d)
if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) < 3 or a[0] not in ('pack', 'restore'): sys.exit(__doc__)
    {'pack': pack, 'restore': restore}[a[0]](*a[1:])
