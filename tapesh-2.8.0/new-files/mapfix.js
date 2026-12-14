// تپش — mapfix.js (v2.8.0): رفع خالی ماندن مرز پلیگان‌ها و نقطهٔ وندورها روی نقشه.
// علت: کیت نشان بعد از ساختن نقشه لایه‌ها را برمی‌دارد و تپش دوباره اضافه‌شان می‌کند. Leaflet موقع برداشتن
// لایهٔ بوم (Canvas) درخواست رسم بعدی را لغو می‌کند ولی پاکش نمی‌کند؛ بعد از اضافه شدن دوباره، دیگر هیچ رسمی انجام نمی‌شود.
// این‌جا فقط همان درخواست ماندهٔ قدیمی پاک می‌شود تا رسم دوباره کار کند. منطق و دادهٔ نقشه دست نمی‌خورد.
(() => {
  [window.L, window.NL].forEach((LL) => {
    if (!LL || !LL.Canvas || LL.Canvas.prototype.__tpFix) return;
    const P = LL.Canvas.prototype; const on = P.onAdd, off = P.onRemove;
    P.onRemove = function () { const r = off.apply(this, arguments); this._redrawRequest = null; this._redrawBounds = null; return r; };
    P.onAdd = function () { this._redrawRequest = null; const r = on.apply(this, arguments); try { if (this._ctx) this._redraw(); } catch (e) { /* */ } return r; };
    P.__tpFix = true;
  });
})();
