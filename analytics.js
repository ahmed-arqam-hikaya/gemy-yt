'use strict';
window.QanatyAnalytics=(()=>{
 const SCOPES=['https://www.googleapis.com/auth/youtube.readonly','https://www.googleapis.com/auth/yt-analytics.readonly'];
 const TRACKS={RELATED_VIDEO:'فيديوهات مقترحة',YT_SEARCH:'بحث يوتيوب',SHORTS:'خلاصة الشورتس',SUBSCRIBER:'الصفحة الرئيسية والاشتراكات',EXT_URL:'مواقع وتطبيقات خارجية',YT_CHANNEL:'صفحات القنوات',NOTIFICATION:'الإشعارات',NO_LINK_OTHER:'مصادر أخرى'};
 const DAY=86400000;
 let access='', generation=0, expires=0, expiryTimer, current=null, panels=null, activeChannel=null, loading, sdk, latestError='', known=[];
 const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
 const fmt=(n)=>Number(n).toLocaleString('ar-EG',{maximumFractionDigits:1});
 const iso=(time)=>new Date(time).toISOString().slice(0,10);
 function loadGoogle(){return sdk||=(new Promise((resolve,reject)=>{const s=node('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=()=>window.google?.accounts?.oauth2?resolve():reject();s.onerror=reject;document.head.append(s)}));}
 function card(title,body){const e=node('section',null,'studio-card');e.append(node('h3',title));if(body)e.append(node('p',body,'note'));return e}
 function rows(entries){const ul=node('ul',null,'studio-results');for(const [k,v] of entries){const li=node('li');li.append(node('span',k),node('b',v));ul.append(li)}return ul;}
 function draw(){
  if(!current?.isConnected)return;
  const intro=card('إحصاءاتك الخاصة','اقرأ أرقام الاستوديو بحساب القناة. الأرقام مش بتتحفظ في الموقع أو على ملفات الجهاز.');
  const status=node('p',latestError||(!window.QANATY_GOOGLE_CLIENT_ID?'ربط Google لسه مش متفعّل في المعاينة.':access?`القناة المتصلة: ${activeChannel?.name||'جاري التحقق'}`:'اختار حساب Google صاحب القناة.'),'studio-status');status.setAttribute('role','status');
  const b=node('button',access?'اختار حساب تاني':'اتصل بحساب Google','studio-action');b.type='button';b.disabled=!window.QANATY_GOOGLE_CLIENT_ID||!!loading;b.onclick=connect;intro.append(status,b);
  if(access){const s=node('button','إنهاء الجلسة','studio-action secondary');s.type='button';s.onclick=()=>{clear();draw()};intro.append(s)}
  current.replaceChildren(intro);
  if(!panels){current.append(card('بعد الربط','هتشوف المشاهدات والفيديوهات الأعلى، مدة المشاهدة، مصادر الزيارات وكلمات البحث، حسب البيانات اللي يوتيوب بيوفرها.'));return;}
  for(const p of panels){const c=card(p.title,p.note);if(p.entries?.length)c.append(rows(p.entries));current.append(c);}
 }
 function clear(){generation++;access='';expires=0;activeChannel=null;panels=null;latestError='';clearTimeout(expiryTimer);}
 function connect(){
  if(!window.google?.accounts?.oauth2||!window.QANATY_GOOGLE_CLIENT_ID)return;
  clear();const flow=generation;
  const client=google.accounts.oauth2.initTokenClient({client_id:window.QANATY_GOOGLE_CLIENT_ID,scope:SCOPES.join(' '),include_granted_scopes:false,prompt:'select_account',callback:r=>{
   if(flow!==generation)return;
   if(r.error||!r.access_token||!google.accounts.oauth2.hasGrantedAllScopes(r,...SCOPES)){latestError='محتاج توافق على صلاحيات القراءة المطلوبة علشان الإحصاءات تفتح.';draw();return;}
   access=r.access_token;expires=Date.now()+Number(r.expires_in)*1000;
   expiryTimer=setTimeout(()=>{clear();latestError='جلسة Google انتهت. اتصل تاني لو عايز تشوف الإحصاءات.';draw()},Math.max(1,expires-Date.now()));
   draw();read(flow);
  },error_callback:()=>{if(flow===generation){latestError='نافذة Google ما كملتش. افتح التطبيق في Chrome وجرب تاني.';draw()}}});
  client.requestAccessToken({prompt:'select_account'});
 }
 async function get(url,parameters){
  if(!access||Date.now()>=expires)throw Error('expired');
  const u=new URL(url);u.search=new URLSearchParams(parameters);
  const r=await fetch(u,{headers:{Authorization:'Bearer '+access},cache:'no-store',credentials:'omit'});
  if(!r.ok)throw Error(String(r.status));return r.json();
 }
 async function read(flow){
  try{
   const mine=await get('https://www.googleapis.com/youtube/v3/channels',{part:'id',mine:'true',maxResults:50});if(flow!==generation)return;
   activeChannel=known.find(c=>mine.items?.some(m=>m.id===c.id));
   if(!activeChannel){clear();latestError='الحساب ده مش متأكد إنه صاحب أي قناة من القناتين. اختار الحساب صاحب القناة.';draw();return;}
   const c=activeChannel, base={ids:'channel=='+c.id,startDate:iso(Date.now()-28*DAY),endDate:iso(Date.now()-DAY)};
   const query=p=>get('https://youtubeanalytics.googleapis.com/v2/reports',{...base,...p}).then(r=>r.rows||[]);
   const top=query({dimensions:'video',metrics:'views,averageViewDuration,averageViewPercentage,likes,dislikes',sort:'-views',maxResults:'5'});
   const specs=[
    {title:'نظرة عامة · آخر ٢٨ يوم',promise:query({metrics:'views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,likes,dislikes'}),format:a=>a[0]?a[0].map((v,i)=>[['المشاهدات','دقايق المشاهدة','متوسط المشاهدة بالثواني','متوسط النسبة المشاهدة','إعجابات','عدم إعجاب'][i],i===3?fmt(v)+'٪':fmt(v)]):[]},
    {title:'الفيديوهات الأعلى مشاهدة',promise:top,format:a=>a.map(([id,v])=>[c.published.find(x=>x.id===id)?.title||'فيديو '+id,fmt(v)+' مشاهدة'])},
    {title:'مصادر المشاهدة',promise:query({dimensions:'insightTrafficSourceType',metrics:'views',sort:'-views',maxResults:'10'}),format:a=>a.map(([k,v])=>[TRACKS[k]||k,fmt(v)])},
    {title:'كلمات بحث يوتيوب',promise:query({dimensions:'insightTrafficSourceDetail',filters:'insightTrafficSourceType==YT_SEARCH',metrics:'views',sort:'-views',maxResults:'10'}),format:a=>a.map(([k,v])=>[k,fmt(v)])},
    {title:'الاحتفاظ بالمشاهدين · أعلى فيديو',promise:top.then(a=>a.length?query({dimensions:'elapsedVideoTimeRatio',filters:'video=='+a[0][0],metrics:'audienceWatchRatio',sort:'elapsedVideoTimeRatio'}):[]),format:a=>[.5,.99].flatMap(x=>{const t=a.find(([f])=>Math.abs(f-x)<.0001);return t?[[x===.5?'في نص الفيديو':'قرب نهاية الفيديو',fmt(t[1]*100)+'٪']]:[]}),note:'دي نسب مشاهدة للمقاطع، مش أسماء الناس أو نسبة إكمال مميزة لكل شخص. إعادة المشاهدة ممكن ترفع النسبة.'}
   ];
   const done=await Promise.allSettled(specs.map(s=>s.promise));if(flow!==generation)return;
   if(done.some(r=>r.status==='rejected'&&r.reason?.message==='401')){clear();latestError='جلسة Google انتهت. اتصل تاني لو عايز تشوف الإحصاءات.';draw();return;}
   panels=specs.map((s,i)=>{const r=done[i];const entries=r.status==='fulfilled'?s.format(r.value):null;return {title:s.title,entries,note:entries?.length?s.note:r.status==='rejected'?'ماقدرناش نجيب التقرير ده.': 'يوتيوب مرجعش بيانات للتقرير ده في المدة المختارة.'}});
   panels.push({title:'مرات ظهور الصور المصغّرة',note:'مش متاحة في الاتصال الحالي. بتحتاج تقرير وصول منفصل من YouTube Reporting.'});draw();
  }catch(e){if(flow===generation){clear();latestError='ماقدرناش نتحقق من القناة. اتأكد إن الحساب صاحب القناة وإن صلاحيات القراءة متاحة.';draw()}}
 }
 function mount(e,channels){current=e;known=channels;draw();if(window.QANATY_GOOGLE_CLIENT_ID&&!window.google?.accounts?.oauth2&&!loading){loading=true;draw();loadGoogle().catch(()=>{latestError='خدمة تسجيل الدخول من Google ما فتحتش.'}).finally(()=>{loading=false;draw()});}}
 return {mount};
})();
