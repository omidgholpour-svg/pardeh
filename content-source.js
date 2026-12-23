/* محتوای پرسه: مطالب، سیرهای پیاده‌گردی، ایستگاه‌ها، محله‌ها و ارتباط‌ها.
   این داده جدا از مکان‌ها، رویدادها و سیرهای شیت است و هیچ‌کدام را تغییر نمی‌دهد.
   تا تعیین مجوز انتشار فقط در نسخهٔ خصوصی هست: اگر PARSEH_CONFIG.content روشن نباشد، اپ دقیقاً مثل قبل کار می‌کند. */
window.ParsehContent=(()=>{
const FILES=['stories','routes','stations','venues','hoods','images','links'];
const norm=s=>String(s??'').replace(/[\u200c\u200e\u200f\u00a0]/g,' ').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/\s+/g,' ').trim();
/* نسخهٔ خوانده‌شده برای وقتی که اینترنت نیست، روی همین دستگاه نگه داشته می‌شود */
const keep=(u,r)=>{try{caches.open('parseh-content').then(c=>c.put(u,r)).catch(()=>{})}catch(e){}};
async function load(){
 if(!(window.PARSEH_CONFIG||{}).content)return null;
 try{const d=await Promise.all(FILES.map(async n=>{const u='content/'+n+'.json',r=await fetch(u);if(!r.ok)throw Error(n+' '+r.status);keep(u,r.clone());return r.json()}));
  const c=Object.fromEntries(FILES.map((n,i)=>[n,d[i]]));c.by={};
  for(const n of FILES.slice(0,6))for(const x of c[n]){if(c.by[x.id])throw Error('شناسهٔ تکراری '+x.id);c.by[x.id]=x}
  /* ارتباط‌ها دوطرفه خوانده می‌شوند */
  c.near={};for(const l of c.links){(c.near[l.from]=c.near[l.from]||[]).push([l.to,l.type,l]);(c.near[l.to]=c.near[l.to]||[]).push([l.from,l.type,l])}
  c.of=(id,...t)=>[...new Set((c.near[id]||[]).filter(x=>t.includes(x[1])).map(x=>x[0]))];
  for(const s of c.stories)s._text=norm([s.title,...s.categories,...s.tags,c.by[s.hood]?.title||'',...s.credits.map(x=>x.name),...s.blocks.map(b=>b.t||'')].join(' '));
  return c}
 catch(e){console.warn('محتوا خوانده نشد:',e.message);return null}}
return{load,norm}})();
