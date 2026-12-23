/* منبع دادهٔ پرسه: گوگل‌شیت، با نسخهٔ پشتیبان.
   ۱) اپ فوراً با آخرین دادهٔ سالم باز می‌شود (نسخهٔ همین دستگاه، وگرنه data/*.json).
   ۲) در پس‌زمینه شیت خوانده و بررسی می‌شود. فقط اگر هر چهار برگه سالم باشند جایگزین می‌شود.
   ۳) اگر شیت در دسترس نباشد یا خراب باشد، دادهٔ سالم قبلی می‌ماند و دلیلش در صفحهٔ «من» دیده می‌شود.
   اینجا هیچ رمز یا کلیدی نیست: شیت با «هرکس لینک دارد، فقط ببیند» خوانده می‌شود؛ پس اطلاعات خصوصی در آن ننویسید. */
window.ParsehData=(()=>{
const SHEET='1w4GQ1wtraVDP0DXnK-CF6p9cHkk2Le9n2dIxN1l-EEU';
/* برگه‌ها با شناسهٔ ثابت خوانده می‌شوند، نه نام؛ تغییر نام برگه اتصال را نمی‌شکند */
const TABS={places:{gid:0,need:['id','name','cat','sub','lat','lng','open','close','price','moods','with','why','demo','status']},
 events:{gid:1,need:['id','name','sub','place','times','days','price','moods','with','why','demo','status']},
 sirs:{gid:2,need:['id','name','with','slot','story','cost','demo','status']},
 sir_stops:{gid:3,need:['sir_id','order','ref','at','stay','note','next_min','next_by']}};
const KEY='parseh-sheet-v1',TIMEOUT=9000,MAX_AGE=7*864e5;
const CATS=['cafe','food','event','art','walk','shop','family','night'],MOODS=['food','calm','thrill','art','shop','walk','new'],WITH=['solo','duo','friends','family'];
const url=t=>`https://docs.google.com/spreadsheets/d/${SHEET}/export?format=csv&gid=${TABS[t].gid}`;

function csv(t){const o=[];let r=[],c='',q=false;for(let i=0;i<t.length;i++){const x=t[i];if(q){if(x==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=x}else if(x==='"')q=true;else if(x===','){r.push(c);c=''}else if(x==='\n'){r.push(c);o.push(r);r=[];c=''}else if(x!=='\r')c+=x}if(c||r.length){r.push(c);o.push(r)}return o}
const lat=s=>String(s??'').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace('٫','.').trim();
const num=(v,d=null)=>{const s=lat(v);if(s==='')return d;const n=Number(s);return Number.isFinite(n)?n:d};
/* متن‌ها داخل صفحه چاپ می‌شوند؛ علامت‌های HTML همین‌جا برداشته می‌شود */
const txt=s=>String(s??'').replace(/[<>"`]/g,'').trim();
const list=(v,ok)=>String(v??'').split(/[;؛]/).map(x=>x.trim()).filter(x=>ok.includes(x));
const yes=v=>['TRUE','1','YES'].includes(String(v??'').trim().toUpperCase());
/* سه وضعیت: demo نمونه، verified واقعی و تأییدشده، review واقعی و نیازمند بررسی. خانهٔ خالی یعنی review */
const state=(demo,v)=>demo?'demo':String(v??'').trim().toLowerCase()==='verified'?'verified':'review';
const okId=s=>/^[\w-]+$/.test(s||'');

function table(name,text){
 if(/^\s*</.test(text))throw Error(`برگهٔ ${name} به‌جای داده، صفحهٔ ورود یا خطا برگرداند`);
 const r=csv(text),h=(r[0]||[]).map(x=>x.trim()),miss=TABS[name].need.filter(k=>!h.includes(k));
 if(miss.length)throw Error(`در برگهٔ ${name} این ستون‌ها نیست: ${miss.join('، ')}`);
 return r.slice(2).map(l=>Object.fromEntries(h.map((k,i)=>[k,(l[i]??'').trim()]))).filter(d=>d.id||d.sir_id)}

function build(T){
 const warn=[],seen=new Set(),live=d=>d.status.toLowerCase()==='published';
 const fresh=(d,k)=>{if(!okId(d.id)){warn.push(`${k}: شناسهٔ نامعتبر «${txt(d.id)}»`);return false}if(seen.has(d.id)){warn.push(`${k} ${d.id}: شناسهٔ تکراری`);return false}seen.add(d.id);return true};
 const places=[];
 for(const d of T.places.filter(live)){
  if(!fresh(d,'مکان'))continue;
  const la=num(d.lat),ln=num(d.lng),o=num(d.open),c=num(d.close);
  if(!txt(d.name)||!CATS.includes(d.cat)){warn.push(`مکان ${d.id}: نام یا دسته درست نیست`);continue}
  if(!(la>35.2&&la<36.1&&ln>50.8&&ln<52)){warn.push(`مکان ${d.id}: مختصات نیست یا بیرون از تهران است`);continue}
  const h=o!=null&&c!=null&&o>=0&&c>o&&c<=30?[o,c]:null;if(!h&&(d.open||d.close))warn.push(`مکان ${d.id}: ساعت کاری نامعتبر است`);
  const bf=num(d.best_from),bt=num(d.best_to),demo=yes(d.demo);
  const p={id:d.id,name:txt(d.name),cat:d.cat,sub:txt(d.sub),lat:la,lng:ln,h,best:bf!=null&&bt!=null?[bf,bt]:h||[0,24],price:num(d.price),moods:list(d.moods,MOODS),with:list(d.with,WITH),why:txt(d.why),art:txt(d.art)||'roof',demo,verify:state(demo,d.verify)};
  if(d.teaser)p.teaser=txt(d.teaser);places.push(p)}
 const P=Object.fromEntries(places.map(p=>[p.id,p])),events=[];
 for(const d of T.events.filter(live)){
  if(!fresh(d,'رویداد'))continue;const pl=P[d.place],times=String(d.times).split(/[;؛]/).map(x=>num(x)).filter(x=>x!=null&&x>=0&&x<=30);
  if(!pl||!times.length){warn.push(`رویداد ${d.id}: مکان یا ساعت اجرا درست نیست`);continue}
  const demo=yes(d.demo)||pl.demo,e={id:d.id,name:txt(d.name),cat:CATS.includes(d.cat)?d.cat:'event',sub:txt(d.sub),place:d.place,lat:pl.lat,lng:pl.lng,times,days:num(d.days,1),price:num(d.price),moods:list(d.moods,MOODS),with:list(d.with,WITH),why:txt(d.why),art:txt(d.art)||'theatre',demo,verify:state(demo,d.verify)};
  if(/^https:\/\//.test(d.source_url||''))e.source_url=txt(d.source_url);events.push(e)}
 const sirs=[];
 for(const d of T.sirs.filter(live)){
  if(!fresh(d,'سیر'))continue;
  const st=T.sir_stops.filter(s=>s.sir_id===d.id).sort((a,b)=>num(a.order,0)-num(b.order,0)),bad=st.filter(s=>!P[s.ref]&&!events.some(e=>e.id===s.ref));
  if(!st.length||bad.length){warn.push(`سیر ${d.id}: ${st.length?'مرحلهٔ '+bad.map(s=>txt(s.ref)).join('، ')+' پیدا نشد':'مرحله ندارد'}`);continue}
  const demo=yes(d.demo);
  sirs.push({id:d.id,name:txt(d.name),art:txt(d.art)||'roof',with:list(d.with,WITH),slot:d.slot==='day'?'day':'evening',story:txt(d.story),cost:txt(d.cost),demo,verify:state(demo,d.verify),stops:st.map(s=>({ref:s.ref,at:num(s.at,12),stay:num(s.stay,45),note:txt(s.note),next_min:num(s.next_min,0),next_by:txt(s.next_by)}))})}
 return{places,events,sirs,warn}}

const real=d=>d.places.filter(p=>!p.demo).length;
async function get(u,opt={}){const c=new AbortController(),t=setTimeout(()=>c.abort(),TIMEOUT);try{const r=await fetch(u,{cache:'no-store',signal:c.signal,...opt});if(!r.ok)throw Error('پاسخ '+r.status);return r}catch(e){throw e.name==='AbortError'?Error('پاسخی در زمان مقرر نیامد'):e.name==='TypeError'?Error('شیت در دسترس نیست (اینترنت، فیلتر یا بسته بودن دسترسی)'):e}finally{clearTimeout(t)}}
const readLocal=()=>{try{const x=JSON.parse(localStorage.getItem(KEY)||'null');return x&&x.data&&Array.isArray(x.data.places)&&x.data.places.length&&Date.now()-x.at<MAX_AGE?x:null}catch(e){return null}};

/* شروع سریع: نسخهٔ سالم همین دستگاه، وگرنه فایل پشتیبان */
async function start(){
 const l=readLocal();if(l)return{...l,source:'device'};
 const [places,events,sirs]=await Promise.all(['places','events','sirs'].map(async n=>(await get('data/'+n+'.json')).json()));
 for(const o of[...places,...events,...sirs])o.verify=o.verify||(o.demo?'demo':'review');
 return{data:{places,events,sirs,warn:[]},at:null,source:'backup'}}

/* خواندن شیت؛ base آخرین دادهٔ سالم است */
async function refresh(base){
 const names=Object.keys(TABS),texts=await Promise.all(names.map(async n=>(await get(url(n),{credentials:'omit'})).text()));
 const d=build(Object.fromEntries(names.map((n,i)=>[n,table(n,texts[i])])));
 /* سپر پاک‌شدن اتفاقی: اگر بیش از ۲۰ درصد مکان‌های واقعی یا نیمی از سیرها یک‌باره کم شود، نمی‌پذیریم */
 if(base){if(real(d)<real(base)*.8)throw Error(`مکان‌های واقعی از ${real(base)} به ${real(d)} رسیده؛ برای احتیاط پذیرفته نشد`);
  if(d.sirs.length<base.sirs.length*.5)throw Error(`سیرها از ${base.sirs.length} به ${d.sirs.length} رسیده؛ برای احتیاط پذیرفته نشد`)}
 const at=Date.now();try{localStorage.setItem(KEY,JSON.stringify({at,data:d}))}catch(e){}
 return{data:d,at,source:'sheet'}}
return{start,refresh,build,table,csv}})();
