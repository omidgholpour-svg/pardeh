# پرسه (PARSEH) · نسخهٔ اولیه

امشب کجا پرسه بزنیم؟ — اپ کشف تجربه‌های شهری تهران. وب‌اپ موبایل‌محور و قابل نصب (PWA).

> همهٔ مکان‌ها و رویدادهای این نسخه **دادهٔ نمونه (Demo)** هستند.

## ساختار

| فایل | کار |
|---|---|
| `index.html` | خود اپ: امروز، کشف، سیر، نقشه، من |
| `config.js` | کلید نقشهٔ نشان و مرکز نقشه |
| `data/places.json` | مکان‌ها (کافه، رستوران، گالری، پارک…) |
| `data/events.json` | رویدادها (تئاتر، کنسرت…)، هر کدام وصل به یک مکان |
| `data/sirs.json` | سیرها (برنامه‌های چندمرحله‌ای) |
| `manifest.webmanifest`, `sw.js`, `icons/` | نصب روی گوشی |

## اجرا

۱. در تنظیمات مخزن: **Settings → Pages → Branch: `parseh-v1` / root** را انتخاب کنید.
۲. کلید وب نشان را از [platform.neshan.org](https://platform.neshan.org) بگیرید و در `config.js` بگذارید. دامنهٔ GitHub Pages را در پنل نشان به کلید اضافه کنید.
۳. اجرای محلی: `python3 -m http.server` و باز کردن `http://localhost:8000` (باز کردن مستقیم فایل کار نمی‌کند، چون داده‌ها با fetch خوانده می‌شوند).

## فیلدهای یک مکان

```json
{
 "id": "p2", "name": "…", "cat": "cafe", "sub": "کافهٔ کتاب",
 "lat": 35.699, "lng": 51.402,
 "h": [9, 23], "price": 2,
 "moods": ["calm","art"], "with": ["solo","duo"], "best": [10, 18],
 "why": "جملهٔ «چرا پرسه پیشنهاد می‌دهد»",
 "art": "cafe", "demo": true
}
```

- `h`: ساعت باز و بسته (۲۵ یعنی ۱ بامداد) · `price`: ۰ رایگان تا ۴ گران
- `cat`: cafe, food, event, art, walk, shop, family, night
- `moods`: food, calm, thrill, art, shop, walk, new · `with`: solo, duo, friends, family

## داده از گوگل‌شیت

داده‌ها در [این گوگل‌شیت](https://docs.google.com/spreadsheets/d/1w4GQ1wtraVDP0DXnK-CF6p9cHkk2Le9n2dIxN1l-EEU/edit) وارد می‌شوند (برگهٔ «راهنما» را ببینید).
اکشن `sync-sheet` هر ساعت شیت را می‌خواند و `data/*.json` را به‌روز می‌کند؛ برای اجرای فوری: Actions → همگام‌سازی داده از گوگل‌شیت → Run workflow.
فقط ردیف‌های `published` منتشر می‌شوند. شیت باید «هر کس با لینک: مشاهده» باشد.

دادهٔ مکان‌های واقعی از [OpenStreetMap](https://www.openstreetmap.org/copyright) (© OpenStreetMap contributors، مجوز ODbL) گرفته شده است.
