// تپش — cardsx.js (v2.8.0): تب «کارت‌ها» در گروه «امروز».
// سه گروه کارت از دادهٔ خود تپش: کتگوری (cbDaysCat در BI)، PSP (قیف جذب = merch)، پلیگان (فهرست فروشگاه‌ها + وضعیت BI + پلیگان‌های تخفیفان).
// معیارهای پیش‌فرض تأییدشده (۲۳ آذر ۱۴۰۵):
//   کتگوری = تغییر تعداد سفارش (۱۴ روز اخیر منهای ۱۴ روز قبل)
//   PSP = تعداد پروندهٔ ردشده، با «بررسی‌شده» (فعال + غیرفعال + رد) و نرخ رد
//   پلیگان = پذیرندهٔ بدون تراکنش در ۳۰ روز (نیازمند بررسی؛ نه الزاماً فرصت بازفعال‌سازی)
// هیچ آستانه‌ای ساخته نمی‌شود. مقدار نامعلوم «نامشخص» است و همیشه آخر می‌آید.
(() => {
  const KEYS = ['ordersData', 'merch', 'storesData', 'biData', 'cardTips', 'boardNotes'];
  const fa = (n, d = 0) => (n == null || !Number.isFinite(Number(n)) ? 'نامشخص' : Number(n).toLocaleString('fa-IR', { maximumFractionDigits: d, minimumFractionDigits: 0 }));
  const faN = (n) => fa(n).replace(/٬/g, '');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MON = ['', 'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  const jd = (k) => { const s = String(k); return `${fa(+s.slice(6, 8))} ${MON[+s.slice(4, 6)] || ''}`; };
  const jdy = (k) => `${jd(k)} ${faN(+String(k).slice(0, 4))}`;
  const PSPN = { mellat: 'ملت', melli: 'ملی', up: 'آپ', parsian: 'پارسیان', saman: 'سامان', takhfifan_payment: 'پرداخت تخفیفان', novin_pardakht: 'نوین پرداخت', other: 'سایر' };
  const LOGO = { mellat: 'logos/mellat.png', melli: 'logos/melli.png', up: 'logos/up.png', parsian: 'logos/parsian.png', saman: 'logos/saman.png', novin_pardakht: 'logos/novin.png' };
  const STG = [['active', 'فعال', '#2f7d4f'], ['inactive', 'غیرفعال', '#b9b0a0'], ['psp_reject', 'رد PSP', '#D94B4B'], ['no_resp', 'بی‌پاسخ', '#E7A33E'], ['qc_fail', 'ناقص (رد کنترل کیفیت)', '#9a5a0b'], ['qc_wait', 'منتظر کنترل کیفیت', '#c9a36a'], ['qc_cancel', 'لغو', '#5d574d'], ['not_sent', 'ارسال‌نشده', '#7a7266'], ['future', 'فعال‌سازی در آینده', '#2c5d9a']];
  const VST = { on: ['با تراکنش ۳۰ روز', '#2f7d4f'], off: ['بدون تراکنش ۳۰ روز', '#D94B4B'], unk: ['در BI نیست', '#b9b0a0'] };
  const TN = { cat: ['کتگوری', 'CAT', ''], psp: ['PSP', 'PSP', 'b'], ply: ['پلیگان', 'PLY', 'g'] };
  const SRCN = { cat: 'سفارشات', psp: 'قیف جذب', ply: 'نقشهٔ زندهٔ وندورها' };
  const GOTO = { cat: ['orders', 'سفارشات'], psp: ['merch', 'قیف جذب'], ply: ['map', 'نقشهٔ زندهٔ وندورها'] };
  const SHOW = 8;
  const UI = { TY: 'all', MK: { cat: 'd', psp: 'rej', ply: 'off' }, DIR: 1, Q: '', SRC: '', PRI: 'bad', EXP: { cat: false, psp: false, ply: false } };
  let D = null; let root = null; let openKey = null; let tipT = 0;

  // ---------- داده ----------
  const inRing = (la, lo, ring) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ai, oi] = ring[i], [aj, oj] = ring[j]; if ((oi > lo) !== (oj > lo) && la < ((aj - ai) * (lo - oi)) / (oj - oi) + ai) c = !c; } return c; };
  function build(s) {
    const O = s.ordersData || null; const Y = O && O.yesterday;
    // کتگوری
    const R = ((O && O.cbDaysCat) || []).filter((r) => r[1] && r[1] !== 'NA' && r[0] <= (Y || Infinity));
    const ds = [...new Set(R.map((r) => r[0]))].sort((a, b) => a - b);
    const ok28 = ds.length >= 28; const h1 = new Set(ds.slice(-14)), h0 = new Set(ds.slice(-28, -14));
    const CT = {}; R.forEach((r) => { const c = CT[r[1]] || (CT[r[1]] = { a: 0, b: 0, s: {} }); c.s[r[0]] = (c.s[r[0]] || 0) + (r[2] || 0); if (h1.has(r[0])) c.a += r[2] || 0; else if (h0.has(r[0])) c.b += r[2] || 0; });
    // PSP
    const P = {}; (s.merch || []).forEach((m) => { const k = m.psp || m.bank || ''; if (!k) return; const x = P[k] || (P[k] = {}); x[m.stage] = (x[m.stage] || 0) + 1; });
    // پلیگان‌ها و فروشگاه‌ها
    const polys = window.TAKH_POLYS || []; const list = (s.storesData && s.storesData.list) || []; const vs = (s.biData && s.biData.vs) || {};
    const today = Math.floor(Date.now() / 864e5);
    const V = []; list.forEach((x) => { const [id, lat, lon, name, cat, city] = x; if (!Number.isFinite(lat) || !Number.isFinite(lon)) return; let pi = -1; for (let i = 0; i < polys.length; i++) if (inRing(lat, lon, polys[i].ring)) { pi = i; break; } if (pi < 0) return; const b = vs[String(id)];
      V.push({ id, lat, lon, name: name || '—', cat: cat || '', city: city || '', pi, bi: !!b, bid: b && b[1] != null ? String(b[1]) : '', o30: b ? Number(b[2]) || 0 : null, o7: b ? Number(b[3]) || 0 : null, idle: b && b[0] != null ? today - b[0] : null }); });
    const st = (v) => (v.o30 > 0 ? 'on' : v.bi ? 'off' : 'unk');
    const PS = polys.map(() => ({ n: 0, a30: 0, L: [] })); V.forEach((v) => { const p = PS[v.pi]; p.n++; if (v.o30 > 0) p.a30++; p.L.push(v); });
    const RS = (v) => v.o30 > 0 && v.o7 === 0; const RS_CAT = {}, RS_PLY = {}; V.forEach((v) => { if (RS(v)) { RS_CAT[v.cat] = (RS_CAT[v.cat] || 0) + 1; RS_PLY[v.pi] = (RS_PLY[v.pi] || 0) + 1; } });
    const tot = (x) => Object.values(x).reduce((a, b) => a + b, 0);
    const CARDS = [
      ...Object.keys(CT).map((n) => ({ t: 'cat', id: n, name: n, c: CT[n], ok: ok28 })),
      ...Object.keys(P).map((k) => ({ t: 'psp', id: k, name: PSPN[k] || k, x: P[k], n: tot(P[k]) })),
      ...polys.map((p, i) => ({ t: 'ply', id: String(i), name: p.name, s: PS[i], own: p.owner || '', ring: p.ring })),
    ];
    return { Y, ds, ok28, CARDS, V, st, RS_CAT, RS_PLY, tips: s.cardTips || {}, notes: s.boardNotes || [], has: { cat: R.length > 0, psp: (s.merch || []).length > 0, ply: list.length > 0 }, biAt: s.biData && s.biData.at, stAt: s.storesData && s.storesData.at };
  }
  const rev = (x) => (x.active || 0) + (x.inactive || 0) + (x.psp_reject || 0);
  const pct = (a, b) => (b ? ((a - b) / b) * 100 : NaN);
  const MET = {
    cat: [['d', 'تغییر تعداد سفارش (۱۴ روز در برابر ۱۴ روز قبل)', (c) => (c.ok ? c.c.a - c.c.b : NaN)], ['ch', 'درصد تغییر سفارش (۱۴ روز در برابر ۱۴ روز قبل)', (c) => (c.ok ? pct(c.c.a, c.c.b) : NaN)], ['a', 'سفارش ۱۴ روز اخیر', (c) => (c.ok ? c.c.a : NaN)]],
    psp: [['rej', 'پروندهٔ ردشده توسط PSP', (c) => c.x.psp_reject || 0], ['rate', 'نرخ رد (رد ÷ بررسی‌شده توسط PSP)', (c) => (rev(c.x) ? ((c.x.psp_reject || 0) / rev(c.x)) * 100 : NaN)], ['rev', 'پروندهٔ بررسی‌شده توسط PSP', (c) => rev(c.x)]],
    ply: [['off', 'پذیرندهٔ بدون تراکنش ۳۰ روز (نیازمند بررسی)', (c) => (c.s.n ? c.s.n - c.s.a30 : NaN)], ['pct', 'درصد پذیرنده‌های بدون تراکنش ۳۰ روز', (c) => (c.s.n ? ((c.s.n - c.s.a30) / c.s.n) * 100 : NaN)], ['n', 'کل پذیرنده‌های پلیگان', (c) => c.s.n]],
  };
  const metFor = (t) => MET[t].find((m) => m[0] === UI.MK[t]);
  function fmtv(c) {
    const m = metFor(c.t); const v = m[2](c);
    if (c.t === 'cat') { const base = c.ok ? `<small class="base">(${fa(c.c.b)} → ${fa(c.c.a)} سفارش)</small>` : ''; if (!c.ok) return 'نامشخص <small class="base">(کمتر از ۲۸ روز دادهٔ BI)</small>'; if (m[0] === 'ch') return Number.isFinite(v) ? `${v > 0 ? '+' : ''}${fa(v, 1)} درصد ${base}` : `نامشخص ${base}`; if (m[0] === 'd') return `${v > 0 ? '+' : v < 0 ? '−' : ''}${fa(Math.abs(v))} سفارش`; return `${fa(v)} سفارش`; }
    if (c.t === 'psp') { const r = rev(c.x), rj = c.x.psp_reject || 0, rt = r ? `${fa((rj / r) * 100, 1)} درصد` : 'نامشخص'; if (m[0] === 'rej') return `${fa(rj)} پروندهٔ رد <small class="base">(از ${fa(r)} پروندهٔ بررسی‌شده · نرخ رد ${rt})</small>`; if (m[0] === 'rate') return `${rt} <small class="base">(${fa(rj)} رد از ${fa(r)} پروندهٔ بررسی‌شده)</small>`; return `${fa(r)} پرونده <small class="base">(${fa(rj)} رد · نرخ رد ${rt})</small>`; }
    const off = c.s.n - c.s.a30, p = c.s.n ? `${fa((off / c.s.n) * 100, 1)} درصد` : 'نامشخص';
    if (!c.s.n) return 'نامشخص <small class="base">(پذیرنده‌ای در این پلیگان پیدا نشد)</small>';
    if (m[0] === 'off') return `${fa(off)} پذیرنده <small class="base">(از ${fa(c.s.n)} پذیرنده · ${p} بدون تراکنش)</small>`;
    if (m[0] === 'pct') return `${p} <small class="base">(${fa(off)} از ${fa(c.s.n)} پذیرنده)</small>`;
    return `${fa(c.s.n)} پذیرنده <small class="base">(${fa(off)} نیازمند بررسی · ${p})</small>`;
  }
  function sub(c) {
    if (c.t === 'cat') return c.ok ? `۱۴ روز اخیر: ${fa(c.c.a)} سفارش · ۱۴ روز قبل: ${fa(c.c.b)} سفارش` : 'برای مقایسه حداقل ۲۸ روز دادهٔ BI لازم است';
    if (c.t === 'psp') return `بررسی‌شده = فعال ${fa(c.x.active || 0)} + غیرفعال ${fa(c.x.inactive || 0)} + رد ${fa(c.x.psp_reject || 0)} · بی‌پاسخ ${fa(c.x.no_resp || 0)} · ارسال‌نشده ${fa(c.x.not_sent || 0)} · کل ${fa(c.n)} پرونده`;
    return `نیازمند بررسی = بدون تراکنش در ۳۰ روز (نه الزاماً فرصت بازفعال‌سازی) · ${fa(c.s.a30)} پذیرنده با تراکنش · مسئول: ${esc(c.own) || 'تعیین نشده'}`;
  }
  function viz(c) {
    if (c.t === 'cat') { if (!c.ok) return '<div class="ph unk" style="height:40px">نامشخص</div>'; const v = D.ds.slice(-28).map((d) => c.c.s[d] || 0); const mx = Math.max(1, ...v), mn = Math.min(...v); const X = (i) => (i * 150) / 27, Yy = (x) => 4 + 34 * (1 - (x - mn) / (mx - mn || 1)); return `<svg width="150" height="42" aria-hidden="true"><line x1="${X(14)}" x2="${X(14)}" y1="0" y2="42" stroke="#d6cfbf" stroke-dasharray="2 2"/><path d="${v.map((x, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Yy(x).toFixed(1)}`).join('')}" fill="none" stroke="#24221f" stroke-width="1.5"/></svg>`; }
    if (c.t === 'psp') return `<div class="stack" style="width:150px">${STG.map((s) => (c.x[s[0]] ? `<i style="width:${(c.x[s[0]] / c.n) * 100}%;background:${s[2]}"></i>` : '')).join('')}</div>`;
    const ring = c.ring; const la = ring.map((r) => r[0]), ln = ring.map((r) => r[1]); const a1 = Math.max(...la), n0 = Math.min(...ln); const sc = Math.min(70 / (Math.max(...ln) - n0), 40 / (a1 - Math.min(...la))); const sh = c.s.n ? c.s.a30 / c.s.n : 0;
    return `<svg width="80" height="44" aria-hidden="true"><polygon points="${ring.map((r) => [(r[1] - n0) * sc + 4, (a1 - r[0]) * sc + 2].map((q) => q.toFixed(1)).join(',')).join(' ')}" fill="rgba(47,125,79,${(0.1 + sh * 0.9).toFixed(2)})" stroke="#4d6b52"/></svg>`;
  }
  function ranked(t) { const m = metFor(t); return D.CARDS.filter((c) => c.t === t).sort((a, b) => { const va = m[2](a), vb = m[2](b); const na = !Number.isFinite(va), nb = !Number.isFinite(vb); if (na !== nb) return na ? 1 : -1; if (na) return 0; return (vb - va) * UI.DIR; }); }
  function card(c, rk, of) {
    const tn = TN[c.t]; const tip = D.tips[c.t + ':' + c.id];
    return `<div class="icard t-${c.t}" data-t="${c.t}" data-id="${esc(c.id)}" tabindex="0" role="button" style="transform:rotate(${(((rk * 37) % 7) - 3) * 0.35}deg)"><span class="pin ${tn[2]}"></span>
      <div class="ic-top"><span class="ic-no">#${String(rk).padStart(2, '0')}</span><span class="ic-ty">${tn[1]} · ${tn[0]}</span></div>
      <div class="ic-t">${c.t === 'psp' && LOGO[c.id] ? `<img src="${LOGO[c.id]}" alt="">` : ''}${esc(c.name)}</div>
      <div class="ic-v"><b>${fmtv(c)}</b><small>${metFor(c.t)[1]}</small></div>
      <div class="ic-viz">${viz(c)}</div><div class="ic-s">${sub(c)}</div>${tip ? `<div class="ic-s" style="color:#9a5a0b">★ ${esc(tip).slice(0, 90)}</div>` : ''}
      <div class="ic-f"><span>رتبهٔ ${fa(rk)} از ${fa(of)}</span><span>${SRCN[c.t]}</span></div></div>`;
  }
  const PDEF = {
    bad: { t: 'بیشترین مشکل',
      cat: ['بیشترین افت تعداد سفارش', 'سفارش ۱۴ روز اخیر منهای ۱۴ روز قبل؛ منفی‌ترین عدد', (c) => (c.ok ? -(c.c.a - c.c.b) : NaN), (c) => `${fa(Math.abs(c.c.a - c.c.b))} سفارش ${c.c.a < c.c.b ? 'کمتر' : 'بیشتر'}`, (c) => `${fa(c.c.b)} → ${fa(c.c.a)} سفارش`],
      psp: ['بیشترین پروندهٔ ردشده', 'پرونده‌هایی که PSP رد کرده', (c) => c.x.psp_reject || 0, (c) => `${fa(c.x.psp_reject || 0)} پروندهٔ رد`, (c) => `از ${fa(rev(c.x))} پروندهٔ بررسی‌شده · نرخ رد ${rev(c.x) ? `${fa(((c.x.psp_reject || 0) / rev(c.x)) * 100, 1)} درصد` : 'نامشخص'}`],
      ply: ['بیشترین پذیرندهٔ بدون تراکنش ۳۰ روز', 'نیازمند بررسی؛ نه الزاماً فرصت بازفعال‌سازی', (c) => (c.s.n ? c.s.n - c.s.a30 : NaN), (c) => `${fa(c.s.n - c.s.a30)} پذیرنده`, (c) => `از ${fa(c.s.n)} پذیرنده · ${c.s.n ? `${fa(((c.s.n - c.s.a30) / c.s.n) * 100, 1)} درصد` : 'نامشخص'}`] },
    good: { t: 'بیشترین فرصت',
      cat: ['بیشترین فروشگاه «تازه متوقف‌شده»', 'فروشگاه‌های این کتگوری (داخل پلیگان‌ها) با تراکنش در ۳۰ روز اخیر ولی بدون تراکنش در ۷ روز اخیر؛ هنوز گرم‌اند و با یک تماس قابل پیگیری', (c) => D.RS_CAT[c.id] || 0, (c) => `${fa(D.RS_CAT[c.id] || 0)} فروشگاه`, () => 'تازه متوقف‌شده در این کتگوری'],
      psp: ['بیشترین پروندهٔ در انتظار', 'بی‌پاسخ از PSP + ارسال‌نشده؛ با پیگیری PSP یا ارسال پرونده می‌توانند فعال شوند', (c) => (c.x.no_resp || 0) + (c.x.not_sent || 0), (c) => `${fa((c.x.no_resp || 0) + (c.x.not_sent || 0))} پرونده`, (c) => `بی‌پاسخ ${fa(c.x.no_resp || 0)} پرونده + ارسال‌نشده ${fa(c.x.not_sent || 0)} پرونده`],
      ply: ['بیشترین پذیرندهٔ «تازه متوقف‌شده»', 'تراکنش در ۳۰ روز اخیر ولی نه در ۷ روز اخیر؛ هنوز گرم‌اند و با یک تماس قابل پیگیری', (c) => D.RS_PLY[c.id] || 0, (c) => `${fa(D.RS_PLY[c.id] || 0)} پذیرنده`, (c) => `از ${fa(c.s.n)} پذیرندهٔ پلیگان`] },
  };
  function prio() {
    const P0 = PDEF[UI.PRI];
    const pick = ['cat', 'psp', 'ply'].map((t) => { const d = P0[t]; const L = D.CARDS.filter((c) => c.t === t && Number.isFinite(d[2](c))).sort((a, b) => d[2](b) - d[2](a)); return [t, L[0], L.length, d]; });
    return `<div class="prio-h"><b>اولویت‌های بالای صفحه</b><div class="seg" data-k="pri"><button type="button" data-v="bad" class="${UI.PRI === 'bad' ? 'on' : ''}">بیشترین مشکل</button><button type="button" data-v="good" class="${UI.PRI === 'good' ? 'on' : ''}">بیشترین فرصت</button></div>
      <small>برای هر گروه یک کارت: رتبهٔ اول در معیار «${P0.t}» همان گروه، از بیشترین به کمترین. «فرصت» برعکسِ «مشکل» نیست و تعریف خودش را دارد. آستانه‌ای در کار نیست.</small></div>
      <div class="prio-g">${pick.map(([t, c, n, d], i) => (c ? `<div class="pcard t-${t}" data-t="${t}" data-id="${esc(c.id)}" tabindex="0" role="button"><span class="pin"></span>${UI.PRI === 'bad' ? '<span class="flag-act">نیازمند اقدام</span>' : '<span class="flag-act" style="background:#2f7d4f">فرصت</span>'}<div class="ic-top"><span class="prib">اولویت ${fa(i + 1)}</span><span class="ic-ty">${TN[t][1]} · ${TN[t][0]}</span></div>
        <div class="ic-t">${t === 'psp' && LOGO[c.id] ? `<img src="${LOGO[c.id]}" alt="">` : ''}${esc(c.name)}</div><div class="pv">${d[3](c)}</div><div class="pb">${d[4](c)}</div>
        <div class="pdef"><b>${d[0]}</b> · رتبهٔ ۱ از ${fa(n)}<br>${d[1]}</div></div>` : `<div class="pcard t-${t}"><div class="ic-top"><span class="ic-ty">${TN[t][1]} · ${TN[t][0]}</span></div><div class="ph unk">نامشخص · داده هنوز نیامده</div></div>`)).join('')}</div>`;
  }

  // ---------- نمایش ----------
  function draw() {
    if (!root || !D) return;
    const types = UI.TY === 'all' ? ['cat', 'psp', 'ply'] : [UI.TY];
    const when = D.Y ? `آخرین روز دادهٔ BI: ${jdy(D.Y)}` : 'دادهٔ BI هنوز نیامده';
    root.innerHTML = `
      <div class="sect-h" style="margin:0 6px 12px"><h2>کارت‌ها</h2><p>کتگوری، PSP و پلیگان از دادهٔ خود تپش · ${when} · کلیک روی هر کارت پرونده‌اش را باز می‌کند</p></div>
      <div class="cbar">
        <div class="seg" data-k="ty">${[['all', 'همه'], ['cat', 'کتگوری'], ['psp', 'PSP'], ['ply', 'پلیگان']].map(([v, l]) => `<button type="button" data-v="${v}" class="${UI.TY === v ? 'on' : ''}">${l}</button>`).join('')}</div>
        <select data-k="src" aria-label="تب منبع"><option value="">همهٔ تب‌ها</option>${['cat', 'psp', 'ply'].map((t) => `<option value="${t}" ${UI.SRC === t ? 'selected' : ''}>${SRCN[t]}</option>`).join('')}</select>
        <input data-k="q" placeholder="کتگوری، PSP یا پلیگان…" value="${esc(UI.Q)}" aria-label="جستجو">
        <div class="mets">${types.map((t) => `<select data-k="met" data-t="${t}" aria-label="معیار ${TN[t][0]}">${MET[t].map((m) => `<option value="${m[0]}" ${UI.MK[t] === m[0] ? 'selected' : ''}>${TN[t][0]}: ${m[1]}</option>`).join('')}</select>`).join('')}</div>
        <div class="seg" data-k="dir"><button type="button" data-v="1" class="${UI.DIR > 0 ? 'on' : ''}">بیشترین ← کمترین</button><button type="button" data-v="-1" class="${UI.DIR < 0 ? 'on' : ''}">کمترین ← بیشترین</button></div>
      </div>
      <div class="prio">${prio()}</div>
      <div class="corkwrap"><div class="cork">${types.map((t) => group(t)).join('') || '<div class="ph">کارتی با این فیلتر نیست</div>'}</div><svg class="thread-layer cx-thr" style="position:absolute;inset:0;z-index:4;pointer-events:none"></svg></div>
      <div class="ov" aria-hidden="true"></div>`;
    if (openKey) openCard(openKey[0], openKey[1]);
  }
  function group(t) {
    if (UI.SRC && UI.SRC !== t) return '';
    const TT = { cat: 'پروندهٔ کتگوری‌ها', psp: 'پروندهٔ شرکت‌های پرداخت (PSP)', ply: 'پروندهٔ پلیگان‌ها' };
    if (!D.has[t]) return `<div class="crow g-${t}"><div class="crow-h"><span class="gtab">${TN[t][1]}</span><b>${TT[t]}</b></div><div class="ph unk">نامشخص · ${{ cat: 'دادهٔ سفارش کتگوری‌ها از BI هنوز نیامده', psp: 'قیف جذب هنوز خوانده نشده', ply: 'فهرست فروشگاه‌ها هنوز نیامده' }[t]}</div></div>`;
    const R = ranked(t); const L = R.filter((c) => !UI.Q || c.name.includes(UI.Q)); if (!L.length) return '';
    const V = UI.EXP[t] || UI.Q ? L : L.slice(0, SHOW); const more = L.length - V.length;
    return `<div class="crow g-${t}"><div class="crow-h"><span class="gtab">${TN[t][1]}</span><b>${TT[t]}</b><small>${fa(L.length)} کارت · مرتب ${UI.DIR > 0 ? 'از بیشترین به کمترین' : 'از کمترین به بیشترین'} «${metFor(t)[1]}» · «نامشخص» همیشه آخر</small></div>
      <div class="cgrid">${V.map((c) => card(c, R.indexOf(c) + 1, R.length)).join('')}</div>${more > 0 ? `<button type="button" class="btn more" data-more="${t}">نمایش بیشتر · ${fa(more)} کارت دیگر</button>` : L.length > SHOW && !UI.Q ? `<button type="button" class="btn more" data-more="${t}">نمایش کمتر</button>` : ''}</div>`;
  }
  function threads(e) {
    const w = root.querySelector('.corkwrap'), sv = root.querySelector('.cx-thr'); if (!w || !sv) return; const b = w.getBoundingClientRect(); sv.setAttribute('width', b.width); sv.setAttribute('height', b.height);
    if (!e || e.dataset.t !== 'ply') { sv.innerHTML = ''; return; } const own = (D.CARDS.find((c) => c.t === 'ply' && c.id === e.dataset.id) || {}).own; if (!own) { sv.innerHTML = ''; return; }
    const r0 = e.getBoundingClientRect(); const x0 = r0.left - b.left + r0.width / 2, y0 = r0.top - b.top + 6;
    sv.innerHTML = [...root.querySelectorAll('.icard[data-t="ply"]')].filter((x) => x !== e && (D.CARDS.find((c) => c.t === 'ply' && c.id === x.dataset.id) || {}).own === own).map((x) => { const r = x.getBoundingClientRect(); const x1 = r.left - b.left + r.width / 2, y1 = r.top - b.top + 6; return `<path class="dash" d="M${x0},${y0} Q${(x0 + x1) / 2},${Math.min(y0, y1) - 40} ${x1},${y1}"/>`; }).join('');
  }
  function openCard(t, id) {
    const c = D.CARDS.find((x) => x.t === t && String(x.id) === String(id)); const ov = root.querySelector('.ov'); if (!c || !ov) { openKey = null; return; }
    openKey = [t, String(id)]; const R = ranked(t); const rk = R.indexOf(c) + 1; let chart = '', list = '';
    const row = (v, right) => `<div><span class="dot" style="background:${VST[D.st(v)][1]}" title="${VST[D.st(v)][0]}"></span><b>${esc(v.name)}</b><span>${right}</span>${v.bid && window.FIELDV && window.FIELDV.inQ ? `<button type="button" class="btn" data-q="${esc(v.bid)}" style="padding:1px 8px;font-size:11px" title="${window.FIELDV.inQ(v.bid) ? 'در صف بازدید میدانی' : 'افزودن به صف بازدید میدانی'}">${window.FIELDV.inQ(v.bid) ? '✓' : '+'}</button>` : ''}</div>`;
    if (t === 'cat') {
      if (c.ok) { const days = D.ds.slice(-28); const v = days.map((d) => c.c.s[d] || 0); const W = 560, H = 200, mx = Math.max(1, ...v) * 1.08, mn = Math.min(...v) * 0.9; const X = (i) => 40 + (i * (W - 50)) / 27, Yy = (x) => 10 + (H - 36) * (1 - (x - mn) / (mx - mn || 1));
        chart = `<svg viewBox="0 0 ${W} ${H}" style="width:100%" role="img" aria-label="سفارش روزانهٔ کتگوری"><rect x="${X(14)}" y="10" width="${X(27) - X(14)}" height="${H - 36}" fill="rgba(252,227,138,.25)"/>${[0, 1, 2].map((g) => { const q = mn + ((mx - mn) * g) / 2; return `<line x1="40" x2="${W - 10}" y1="${Yy(q)}" y2="${Yy(q)}" stroke="#e3e8ef"/><text x="34" y="${Yy(q) + 4}" font-size="11.5" text-anchor="end" fill="#6f6b63">${fa(q)}</text>`; }).join('')}<path d="${v.map((x, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Yy(x).toFixed(1)}`).join('')}" fill="none" stroke="#24221f" stroke-width="2"/>${[0, 7, 14, 21, 27].map((i) => `<text x="${X(i)}" y="${H - 10}" font-size="11.5" text-anchor="middle" fill="#6f6b63">${jd(days[i])}</text>`).join('')}<text x="${X(20)}" y="24" font-size="11.5" text-anchor="middle" fill="#9a5a0b">۱۴ روز اخیر</text></svg><div class="leg">سفارش روزانهٔ کتگوری (سفارش) · BI · ۲۸ روز تا ${jdy(days[27])}</div>`;
      } else chart = '<div class="ph unk">نامشخص · کمتر از ۲۸ روز دادهٔ BI</div>';
      const vs = D.V.filter((v) => v.cat === c.id).sort((a, b) => (b.o30 ?? -1) - (a.o30 ?? -1));
      list = `<div class="olist-h">فروشگاه‌های این کتگوری داخل پلیگان‌ها (همه، ${fa(vs.length)} فروشگاه · سفارش ۳۰ روز)</div><div class="olist">${vs.map((v) => row(v, v.o30 == null ? 'نامشخص' : `${fa(v.o30)} سفارش`)).join('') || '<div>فروشگاهی پیدا نشد</div>'}</div>`;
    }
    if (t === 'psp') {
      chart = `<div class="stack" style="height:22px">${STG.map((s) => (c.x[s[0]] ? `<i style="width:${(c.x[s[0]] / c.n) * 100}%;background:${s[2]}"></i>` : '')).join('')}</div><table class="cmpt" style="margin-top:12px"><tr><th>مرحله</th><th>پرونده</th><th>سهم</th></tr>${Object.keys(c.x).sort((a, b) => c.x[b] - c.x[a]).map((k) => { const s = STG.find((z) => z[0] === k) || [k, k, '#999']; return `<tr><td><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${s[2]};margin-left:6px"></i>${s[1]}</td><td>${fa(c.x[k])} پرونده</td><td>${fa((c.x[k] / c.n) * 100, 1)} درصد</td></tr>`; }).join('')}<tr><td><b>جمع</b></td><td><b>${fa(c.n)} پرونده</b></td><td>۱۰۰ درصد</td></tr></table><div class="leg">منبع: قیف جذب (پرونده‌های ثبت‌شده)</div>`;
      list = `<div class="olist-h">تعریف‌ها</div><div class="olist"><div><b>بررسی‌شده توسط PSP</b><span>فعال + غیرفعال + رد = ${fa(rev(c.x))} پرونده</span></div><div><b>نرخ رد</b><span>${rev(c.x) ? `${fa(((c.x.psp_reject || 0) / rev(c.x)) * 100, 1)} درصد` : 'نامشخص'}</span></div><div><b>در انتظار</b><span>بی‌پاسخ ${fa(c.x.no_resp || 0)} + ارسال‌نشده ${fa(c.x.not_sent || 0)} پرونده</span></div></div>`;
    }
    if (t === 'ply') {
      const ring = c.ring; const la = ring.map((r) => r[0]), ln = ring.map((r) => r[1]); const a1 = Math.max(...la), n0 = Math.min(...ln); const k = Math.cos((35.7 * Math.PI) / 180), W = 560, H = 260; const s = Math.min((W - 20) / ((Math.max(...ln) - n0) * k), (H - 20) / (a1 - Math.min(...la))); const ox = (W - (Math.max(...ln) - n0) * k * s) / 2, oy = (H - (a1 - Math.min(...la)) * s) / 2; const P = (a, b) => [ox + (b - n0) * k * s, oy + (a1 - a) * s];
      chart = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;background:#eef2ea;border-radius:4px" role="img" aria-label="نقشهٔ پلیگان"><polygon points="${ring.map((r) => P(r[0], r[1]).join(',')).join(' ')}" fill="rgba(47,125,79,.08)" stroke="#4d6b52" stroke-dasharray="4 3"/>${c.s.L.map((v) => { const [x, y] = P(v.lat, v.lon); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="${VST[D.st(v)][1]}"/>`; }).join('')}</svg><div class="leg">● سبز: با تراکنش ۳۰ روز · ● قرمز: بدون تراکنش ۳۰ روز · ● خاکستری: در BI نیست · مسئول: ${esc(c.own) || 'تعیین نشده'}</div>`;
      const off = c.s.L.filter((v) => D.st(v) !== 'on').sort((a, b) => (b.idle ?? 1e9) - (a.idle ?? 1e9));
      list = `<div class="olist-h">بدون تراکنش ۳۰ روز (همه، ${fa(off.length)} پذیرنده)</div><div class="olist">${off.map((v) => row(v, v.idle == null ? 'بدون تراکنش در BI' : `${fa(v.idle)} روز از آخرین تراکنش`)).join('') || '<div>همهٔ پذیرنده‌ها تراکنش دارند</div>'}</div>`;
    }
    const tip = D.tips[t + ':' + c.id] || ''; const offB = t === 'ply' ? c.s.L.filter((v) => D.st(v) !== 'on' && v.bid).length : 0;
    ov.className = 'ov on'; ov.setAttribute('aria-hidden', 'false');
    ov.innerHTML = `<div class="ocard" role="dialog" aria-label="${esc(c.name)}"><button type="button" class="ox" data-act="close" aria-label="بستن">×</button><span class="pin ${TN[t][2]}"></span>
      <div class="ic-top"><span class="ic-ty">${TN[t][1]} · ${TN[t][0]}</span><span style="color:#b5352f;font-weight:700;font-size:12px">رتبهٔ ${fa(rk)} از ${fa(R.length)} · ${metFor(t)[1]}</span></div>
      <h2 style="margin:4px 0 2px">${esc(c.name)}</h2><div style="font-size:13px;margin-bottom:12px"><b>${fmtv(c)}</b> · ${sub(c)}</div>
      <div class="ogrid"><div>${chart}</div><div>${list}</div></div>
      <div class="oact">${t === 'ply' ? `<button type="button" class="btn ac" data-act="route" ${offB ? '' : 'disabled'}>بفرست برای مسیر بازدید · ${fa(offB)} پذیرندهٔ بدون تراکنش</button>` : ''}<button type="button" class="btn" data-act="goto">پرونده ← ${GOTO[t][1]}</button><button type="button" class="btn" data-act="pin">سنجاق به اتاق بررسی</button><span class="cx-msg" style="font-size:12px;color:#2f7d4f;align-self:center"></span></div>
      <div class="sn y gold"><span class="k">نکتهٔ طلایی · خودتان می‌نویسید · ذخیره می‌شود</span><div contenteditable="true" class="gn" data-ph="نکتهٔ این کارت را بنویسید…">${esc(tip)}</div></div></div>`;
  }
  function closeCard() { openKey = null; const ov = root && root.querySelector('.ov'); if (ov) { ov.className = 'ov'; ov.innerHTML = ''; ov.setAttribute('aria-hidden', 'true'); } }
  const msg = (t) => { const m = root.querySelector('.cx-msg'); if (m) m.textContent = t; };
  function act(a) {
    if (!openKey) return; const [t, id] = openKey; const c = D.CARDS.find((x) => x.t === t && String(x.id) === id); if (!c) return;
    if (a === 'close') return closeCard();
    if (a === 'goto') { closeCard(); if (typeof setTab === 'function') { setTab(GOTO[t][0]); window.scrollTo({ top: 0 }); } return; }
    if (a === 'route') { if (!window.FIELDV || !window.FIELDV.addMany) return msg('صف بازدید میدانی در دسترس نیست'); const ids = c.s.L.filter((v) => D.st(v) !== 'on' && v.bid).map((v) => v.bid); const n = window.FIELDV.addMany(ids, 'کارت‌ها · ' + c.name); return msg(`${fa(n)} پذیرندهٔ تازه به صف بازدید میدانی اضافه شد (${fa(ids.length - n)} پذیرنده از قبل در صف بود)`); }
    if (a === 'pin') { const text = `📌 ${TN[t][0]} · ${c.name}: ${fmtv(c).replace(/<[^>]+>/g, '')}`; const notes = (D.notes || []).concat([{ id: 'n' + Date.now().toString(36), text }]); D.notes = notes; chrome.storage.local.set({ boardNotes: notes }); return msg('روی تختهٔ اتاق بررسی به‌صورت یادداشت سنجاق شد'); }
  }
  function bind() {
    root.addEventListener('click', (e) => {
      const q = e.target.closest('[data-q]'); if (q && window.FIELDV) { e.stopPropagation(); window.FIELDV.toggleQ(q.dataset.q, 'کارت‌ها'); const on = window.FIELDV.inQ(q.dataset.q); q.textContent = on ? '✓' : '+'; q.title = on ? 'در صف بازدید میدانی' : 'افزودن به صف بازدید میدانی'; return; }
      const a = e.target.closest('[data-act]'); if (a) return act(a.dataset.act);
      if (e.target.classList && e.target.classList.contains('ov')) return closeCard();
      const sg = e.target.closest('.seg[data-k] button'); if (sg) { const k = sg.parentElement.dataset.k, v = sg.dataset.v; if (k === 'ty') UI.TY = v; if (k === 'dir') UI.DIR = +v; if (k === 'pri') UI.PRI = v; return draw(); }
      const mo = e.target.closest('[data-more]'); if (mo) { UI.EXP[mo.dataset.more] = !UI.EXP[mo.dataset.more]; return draw(); }
      const cd = e.target.closest('.icard, .pcard'); if (cd && cd.dataset.id != null) openCard(cd.dataset.t, cd.dataset.id);
    });
    root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && openKey) return closeCard(); if (e.key === 'Enter') { const cd = e.target.closest && e.target.closest('.icard, .pcard'); if (cd && cd.dataset.id != null) openCard(cd.dataset.t, cd.dataset.id); } });
    root.addEventListener('change', (e) => { const k = e.target.dataset && e.target.dataset.k; if (k === 'src') { UI.SRC = e.target.value; draw(); } if (k === 'met') { UI.MK[e.target.dataset.t] = e.target.value; draw(); } });
    root.addEventListener('input', (e) => {
      if (e.target.dataset && e.target.dataset.k === 'q') { UI.Q = e.target.value.trim(); const pos = e.target.selectionStart; draw(); const i = root.querySelector('input[data-k="q"]'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (x) { /* */ } } return; }
      if (e.target.classList && e.target.classList.contains('gn') && openKey) { const key = openKey[0] + ':' + openKey[1]; const txt = e.target.textContent.trim(); clearTimeout(tipT); tipT = setTimeout(() => { if (txt) D.tips[key] = txt; else delete D.tips[key]; chrome.storage.local.set({ cardTips: D.tips }); }, 500); }
    });
    root.addEventListener('mouseover', (e) => { const cd = e.target.closest('.icard'); threads(cd); });
    root.addEventListener('mouseleave', () => threads(null));
  }
  async function render() {
    const host = document.getElementById('cards-root'); if (!host) return;
    if (root !== host) { root = host; bind(); }
    if (openKey && root.querySelector('.ov.on')) { const s = await chrome.storage.local.get(KEYS); const nd = build(s); nd.tips = D.tips; D = nd; return; } // پرونده باز است: فقط داده تازه می‌شود
    const s = await chrome.storage.local.get(KEYS); D = build(s); draw();
  }
  window.CARDSX = { render, _build: build, _ui: UI };
})();
