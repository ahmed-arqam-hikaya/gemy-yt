'use strict';
const root=document.querySelector('#app');
let data, channel=0, expanded=null, mode='home', freshness='saved', generation=0;
const cacheId='gemy-public-live-v1';
const icons={home:'M3 12l9-8 9 8v8H3z M9 20v-6h6v6',analytics:'M4 20h16 M7 16v-4 M12 16V7 M17 16v-7',play:'M8 5l12 7-12 7z',chevron:'M9 18l6-6-6-6',lock:'M7 11V8a5 5 0 0110 0v3 M5 11h14v10H5z',eye:'M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z M12 10v4',heart:'M12 20l-7-7a4 4 0 017-4 4 4 0 017 4z'};
function icon(name){ const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');const p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('d',icons[name]);s.append(p);return s; }
function tab(name,label){const b=el('button','studio-tab');b.type='button';b.setAttribute('aria-pressed',mode===name);b.append(icon(name),document.createTextNode(label));b.onclick=()=>{mode=name;render()};return b;}
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
const num=(n)=>n==null?'غير متاح':n.toLocaleString('ar-EG');
const day=new Intl.DateTimeFormat('ar-EG',{dateStyle:'medium',timeZone:'Africa/Cairo'});
function render(){
 const rail=el('nav','studio-rail');rail.setAttribute('aria-label','أقسام التطبيق');rail.append(tab('home','المحتوى'),tab('analytics','الإحصاءات'));
 if(mode==='analytics'){const panel=el('section','studio-panel');root.replaceChildren(rail,panel);window.QanatyAnalytics.mount(panel,data.channels);return;}
 const nav=el('nav','filters'); nav.setAttribute('aria-label','اختيار القناة');
 data.channels.forEach((c,i)=>{const b=el('button','chip',c.name);b.type='button';b.setAttribute('aria-pressed',channel===i);b.onclick=()=>{channel=i;expanded=null;render();navFocus(i)};nav.append(b)});
 const c=data.channels[channel];const top=el('section','section public-intro');top.append(el('p','public-kicker','لوحة القنوات'),el('h2','public-title','أحدث الفيديوهات'),el('p','note','أرقام عامة من يوتيوب. الجدولة وإحصاءات الاستوديو مش موجودة هنا.'),nav);
 const head=el('div','public-channel');const title=el('h2','section-title',c.name);title.prepend(icon('play'));const source=el('a','channel-link','افتح القناة ↗');source.href='https://www.youtube.com/'+c.handle;source.target='_blank';source.rel='noreferrer';head.append(title,source);
 const list=el('ul','video-list card');
 c.published.forEach((v)=>{const li=el('li','video');const bt=el('button','video-title public-video',v.title);bt.type='button';bt.prepend(icon('play'));bt.append(icon('chevron'));bt.setAttribute('aria-expanded',expanded===v.id);bt.onclick=()=>{expanded=expanded===v.id?null:v.id;render();document.getElementById('v-'+v.id)?.focus({preventScroll:true})};bt.id='v-'+v.id;li.append(bt,el('div','video-meta',day.format(new Date(v.date))+(v.type?' · '+(v.type==='short'?'شورت':'فيديو'):'')));
 const nums=el('div','video-nums');[[v.views,' مشاهدة','eye'],[v.likes,' إعجاب','heart'],[v.comments,' تعليق',null]].forEach(([n,label,key])=>{if(n==null)return;const s=el('span');if(key)s.append(icon(key));s.append(el('b',null,num(n)),document.createTextNode(label));nums.append(s)});if(nums.children.length)li.append(nums);
 if(expanded===v.id){const call=el('div','public-detail');call.append(el('p','note','الأرقام المتاحة هنا هي الأرقام الظاهرة للناس على يوتيوب.'));const a=el('a','open-video','شاهد على يوتيوب ↗');a.href=v.url;a.target='_blank';a.rel='noreferrer';call.append(a);li.append(call)}list.append(li)});
 root.replaceChildren(rail,top,head,list,el('p','footer',freshness==='live'?'آخر تحديث من يوتيوب: '+day.format(new Date(data.asOf))+'.':'لقطة محفوظة من '+day.format(new Date(data.asOf))+'، مش تحديث مباشر.'));
}
function navFocus(i){root.querySelectorAll('nav button')[i]?.focus()}
async function load(){
 const ticket=++generation;
 try{if(!data){let saved;try{saved=JSON.parse(localStorage.getItem(cacheId)||'null')}catch{};if(saved?.channels?.length===2&&Number.isFinite(Date.parse(saved.asOf))){data=saved;render()}}
 const r=await fetch('./data.json',{cache:'no-cache'});if(r.ok&&ticket===generation){const snap=await r.json();if(!data||Date.parse(snap.asOf)>Date.parse(data.asOf)){data=snap;freshness='saved';render()}}}catch{}
 if(ticket!==generation)return;
 if(!data){root.replaceChildren(el('p','callout','الفيديوهات مش متاحة دلوقتي. جرّب تفتح Gemy yt بعد ما النت يرجع.'));return;}
 document.querySelector('#updated').textContent='نسخة محفوظة من فيديوهات يوتيوب';
 if(!navigator.onLine||!window.GEMY_YOUTUBE_BROWSER_KEY)return;
 document.querySelector('#updated').textContent='بنحدّث من يوتيوب…';
 try{const latest=await window.GemyPublicYouTube.load(data,AbortSignal.timeout(6000));if(ticket!==generation)return;
  data=latest;freshness='live';try{localStorage.setItem(cacheId,JSON.stringify(latest))}catch{};
  document.querySelector('#updated').textContent='اتحدّث من يوتيوب';if(mode!=='analytics')render();
 }catch{if(ticket===generation){freshness='saved';document.querySelector('#updated').textContent='التحديث ماكملش · دي النسخة المحفوظة';if(mode!=='analytics')render();}}
}
document.querySelector('#refresh').onclick=load; window.addEventListener('online',load);load();setTimeout(()=>document.querySelector('#splash').classList.add('hidden'),240);
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').then(()=>document.documentElement.dataset.sw='registered').catch(()=>{});

const install=document.querySelector('#install');
let pendingInstall;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();pendingInstall=e;install.hidden=false;});
install.onclick=async()=>{const prompt=pendingInstall;if(!prompt)return;pendingInstall=null;install.hidden=true;try{await prompt.prompt();}catch{}};
window.addEventListener('appinstalled',()=>{pendingInstall=null;install.hidden=true;});
function showConnection(){document.body.classList.toggle('is-offline',!navigator.onLine);}
window.addEventListener('online',showConnection);window.addEventListener('offline',showConnection);showConnection();
