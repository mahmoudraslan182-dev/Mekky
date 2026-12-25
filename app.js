const VER='2.0.0',KEY='masar-v1',$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let CFG,S,tab='today',installEvt=null,broken=false,plan=false,waiting=null,asked=false,timer=+localStorage.getItem('masar-timer')||0;
const blank=()=>({name:'',phone:'',weeks:{},cfg:null,log:[],khatm:false,wed:''});
function load(){S=blank();const raw=localStorage.getItem(KEY);if(!raw){S.schema=2;return}
 try{const o=JSON.parse(raw);if(!o.weeks)throw 0;if(!(o.schema>=2))localStorage.setItem(KEY+'-backup-v1',raw);S=migrate(Object.assign(S,o))}catch(e){broken=true}}
function save(){if(broken)return;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('تعذّر الحفظ: مساحة الجهاز ممتلئة أو التخزين محظور. صدّر نسخة احتياطية الآن.')}}
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(t.h);t.h=setTimeout(()=>t.hidden=true,5000)}
const cfg=()=>S.cfg||CFG,now=()=>cairo();
const curKey=()=>ensureWeek(S,cfg(),now());
const when=k=>new Date(k+'T12:00').toLocaleDateString('ar-EG',{day:'numeric',month:'long'});
const stamp=t=>cairo(t).toLocaleString('ar-EG',{weekday:'long',hour:'numeric',minute:'2-digit'});
const late=(k,id,t)=>isLate(k,id,t,S.wed);
const left=ms=>{const m=Math.max(0,ms/6e4|0),d=m/1440|0,h=(m%1440)/60|0;return d?`${d} يوم و${h} ساعة`:h?`${h} ساعة و${m%60} دقيقة`:`${m} دقيقة`};
function task(k,id,label,off,note){const w=S.weeks[k],t=w.c[id];const info=t&&/mem$/.test(id)?(late(k,id,t)?'متأخر: ':'في الموعد: ')+stamp(t):note||'';
 return `<button class="task${t?' on':''}" data-k="${k}" data-id="${id}" aria-pressed="${!!t}" ${off||w.ok?'disabled':''}><i></i><span>${label}<small>${info}</small></span><b>${ptsOf(w,id)||''}</b></button>`}
const plain=(k,id,label)=>{const on=!!S.weeks[k].x?.[id];return `<button class="task${on?' on':''}" data-x="${id}" data-k="${k}" aria-pressed="${on}"><i></i><span>${label}<small>بلا نقاط</small></span></button>`};
const wird=(k,d,off)=>task(k,`d${d}n`,'ورد الجديد',off,esc(cfg().new))+task(k,`d${d}r`,'ورد المراجعة',off,esc(cfg().review));
const sess=(k,n,ids,d)=>ITEMS.filter(i=>ids.includes(i[0])).map(([id,l])=>{const off=IN_CLASS.includes(id)&&d<SDAY[n];return task(k,`s${n}${id}`,l,off,off?'تُفتح يوم الحلقة':'')}).join('');
const tell=n=>`<button class="btn" data-a="tell" data-n="${n}">جهّز رسالة تأكيد الحفظ للمعلم</button>`;
const STEPS=['أستمع للوجهين مرة','أقرأ المقطع الأول خمس مرات نظرًا','أحفظ ثلاثة أسطر وأسمّعها غيبًا','أربط المقاطع ببعضها','أسمّع الوجهين كاملين قبل النوم'];
const steps=(k,n)=>`<details data-o="st${n}"><summary>خطوات صغيرة للحفظ والتثبيت</summary>${STEPS.map((s,i)=>plain(k,`st${n}${i}`,s)).join('')}</details>`;
function dayTasks(k,d,today){const n=d<4?0:1,prep=['taf','near','far'];
 if(d===0||d===4)return plain(k,'start'+n,'أبدأ حفظ الوجهين الجديدين')+steps(k,n);
 if(d===1||d===5)return sess(k,n,['mem'],today)+plain(k,'tell'+n,'أرسلتُ التأكيد للمعلم')+tell(n)+steps(k,n);
 if(d===2)return plain(k,'rev','مراجعة الجديد وتثبيته');
 return sess(k,n,[...prep,...IN_CLASS],today)}
const PLAN=['بداية حفظ الوجهين','إتمام الوجهين قبل الجمعة 9 مساءً','مراجعة الجديد وتثبيته','التفسير والماضي، ثم الحلقة','بداية الوجهين التاليين','الإتمام قبل الظهر وقبل الحلقة بـ24 ساعة','التفسير والماضي، ثم الحلقة'];
const card=(h,b)=>`<section class="card"><h2>${h}</h2>${b}</section>`;
const bar=(v,max)=>`<div class="bar" role="img" aria-label="${v} من ${max}"><u style="width:${Math.min(100,v/max*100)}%"></u></div>`;
function nextUp(k,w,d){const t=now();let name,go='today';
 const n=[0,1].find(i=>!w.c[`s${i}mem`]&&deadline(k,i,S.wed)>t);
 if(!w.c[`d${d}n`])name='ورد الجديد';else if(!w.c[`d${d}r`])name='ورد المراجعة';
 else if((d===3||d===6)&&['taf','near','far'].some(i=>!w.c[`s${d===3?0:1}${i}`])){name='التحضير لحلقة اليوم';go='halaqa'}
 else if(n!==undefined){name='إتمام حفظ وجهي '+(n?'الأربعاء':'الأحد');go='halaqa'}else name='أتممت مهامك العاجلة، بارك الله فيك';
 return `<button class="next" data-tab="${go}"><small>خطوتك التالية</small><b>${name}</b><small>باقٍ على نهاية اليوم ${left(new Date(t.getFullYear(),t.getMonth(),t.getDate()+1)-t)}${n!==undefined?`<br>باقٍ على موعد حفظ وجهي ${n?'الأربعاء':'الأحد'} ${left(deadline(k,n,S.wed)-t)}`:''}</small></button>`}
function hero(w,d){const s=score(w),t=w.rules.target;
 const dots=DAYS.map((n,i)=>{const c=!!w.c[`d${i}n`]+!!w.c[`d${i}r`];return `<li class="${c===2?'full':c?'half':''}${i===d?' now':''}"><i></i>${n.replace('ال','')}</li>`}).join('');
 return `<div class="hero${eligible(w)?' won':''}"><p>${S.name?'أهلًا '+esc(S.name):'أهلًا بك'}</p><p class="muted">هدفي: حفظ متقن، وإجازة، وتدبر، وتعلّم القراءات</p><div class="score"><strong>${s}</strong> من 17 نقطة مبدئية</div>${bar(s,17)}<p>${eligible(w)?'✨ بلغت هدف المكافأة مبدئيًا':'باقٍ '+(t-s)+' للوصول إلى '+t}</p><ol class="path">${dots}</ol></div>`}
function report(k){const w=S.weeks[k],h=w.h||{};const n=['n','r'].map(t=>Object.keys(w.c).filter(i=>i[0]==='d'&&i[2]===t).length);
 const ses=[0,1].map(s=>{const x=h[s]||{},ids=ITEMS.filter(i=>w.c[`s${s}${i[0]}`]),m=w.c[`s${s}mem`];
  return [`حلقة ${s?'الأربعاء':'الأحد'}`,`المطلوب: الوجهان: ${x.pages||'لم يُحدد'}، القريب: ${x.near||'لم يُحدد'}، البعيد: ${x.far||'لم يُحدد'}`,`المنجز: ${ids.map(i=>i[1]).join('، ')||'لا شيء بعد'}`,`الحفظ: ${m?(late(k,`s${s}mem`,m)?'متأخر':'في الموعد')+' ('+stamp(m)+')':'لم يُسجل'}`].join('\n')});
 return [`التقرير الأسبوعي ${S.name}`.trim(),`أسبوع ${when(k)} (الخميس إلى الأربعاء)`,`النقاط المبدئية: ${score(w)} من 17، وحد المكافأة ${w.rules.target}`,typeof w.approved==='number'?`اعتماد المعلم كما سُجل في التطبيق (غير موثق): ${w.approved}`:'الاعتماد: بانتظار المعلم',`الورد المطلوب يوميًا: ${cfg().new}؛ ${cfg().review}`,`المنجز: الجديد ${n[0]} من 7، المراجعة ${n[1]} من 7`,...ses].join('\n\n')}
const views={
today(k,w,d){const t=now(),missed=t.getHours()>=11&&!(w.c[`d${d}n`]&&w.c[`d${d}r`]);
 return hero(w,d)+nextUp(k,w,d)+(missed?'<p class="nudge">فوات الصباح لا يعني ضياع اليوم كله.</p>':'')+`<button class="btn" data-a="plan">فاتني وقت الفجر</button>`+(plan?card('خطتك البديلة','<p>الآن: اقرأ خمسة أسطر من الجديد. ثم أكمل الربع قبل الظهر أو بعده، واجعل المراجعة على دفعتين: بعد العصر وبعد المغرب.</p><button class="btn gold" data-tab="focus">ابدأ بخمس دقائق</button>'):'')+card('ورد اليوم',wird(k,d))+card('مهمة '+DAYS[d],dayTasks(k,d,d))},
plan(k,w,d){return card('خطة الأسبوع',DAYS.map((n,i)=>`<details data-o="d${i}" ${i===d?'open':''}><summary>${n}<small>${PLAN[i]}</small></summary>${wird(k,i,i>d)}${i>d?'':dayTasks(k,i,d)}</details>`).join(''))},
halaqa(k,w,d){const f=(n,id,l)=>`<label>${l}<input data-h="${n}.${id}" value="${esc(w.h?.[n]?.[id])}"></label>`;
 return [0,1].map(n=>card(n?'حلقة الأربعاء':'حلقة الأحد',f(n,'pages','الوجهان المقرران')+f(n,'near','مقدار الماضي القريب')+f(n,'far','مقدار الماضي البعيد')+bar(ITEMS.filter(i=>w.c[`s${n}${i[0]}`]).length,7)+sess(k,n,ITEMS.map(i=>i[0]),d)+steps(k,n)+tell(n))).join('')},
wins(k){const all=Object.entries(S.weeks).sort().reverse(),c=cfg(),pre=all.filter(e=>eligible(e[1])),ap=all.filter(e=>approvedOk(e[1])),sum=a=>a.reduce((s,e)=>s+e[1].rules.reward,0);
 const badge=[['أول ورد',all.some(e=>Object.keys(e[1].c).some(i=>i[0]==='d'))],['أسبوع الورد الكامل',all.some(e=>Object.keys(e[1].c).filter(i=>i[0]==='d').length===14)],['بلغ الهدف',pre.length>0],['أربعة معتمدة',ap.length>=c.cycle]].map(([n,y])=>`<li class="${y?'got':''}"><i></i>${n}</li>`).join('');
 return card('المكافآت',`<p>أسابيع مستحقة مبدئيًا: ${pre.length}</p><p>أسابيع سُجل اعتمادها: ${ap.length} (${sum(ap)} ج)</p>${bar(ap.length%c.cycle,c.cycle)}<p class="muted">الدورة الحالية ${ap.length%c.cycle} من ${c.cycle}. الـ${c.reward*c.cycle} ج هي مجموع أربع مكافآت وليست إضافة.</p><button class="btn" data-a="khatm">${S.khatm?'✓ سُجّل: ':''}ختم البقرة ${c.khatm} ج</button><ul class="badges">${badge}</ul>`)
 +card('تقرير الأسبوع',`<pre>${esc(report(k))}</pre><button class="btn" data-a="copy" data-k="${k}">نسخ التقرير</button><button class="btn gold" data-a="share" data-k="${k}">مشاركة على واتساب</button>`)
 +card('الأرشيف','<p class="muted">الاعتماد يتم عند المعلم خارج التطبيق. ما يُكتب هنا نقل لرده، وليس توثيقًا، ولا توجد حماية تمنع تعديله.</p>'+all.map(([key,x])=>`<div class="row"><span>أسبوع ${when(key)}<small>مبدئي ${score(x)}، ${typeof x.approved==='number'?'رد المعلم '+x.approved:'بانتظار المعلم'}${x.paid?'، استُلمت':''}</small></span><button data-a="appr" data-k="${key}">سجّل رد المعلم</button>${approvedOk(x)?`<button data-a="paid" data-k="${key}">${x.paid?'إلغاء الاستلام':'استلمتُها'}</button>`:''}<button data-a="rep" data-k="${key}">نسخ تقريره</button></div>`).join(''))
 +card('جزاءات بعد مراجعة المعلم وولي الأمر','<p class="muted">لا يُطبق شيء تلقائيًا، وتُراعى الأعذار.</p><button class="btn" data-a="pen">تسجيل قرار متفق عليه</button>'+S.log.map(l=>`<p>${esc(l)}</p>`).join(''))},
niyya(k,w){return card('نيتي هذا الأسبوع',`<p>لماذا أحفظ؟ جدّد نيتك لله.</p><textarea id="intent" rows="8" placeholder="خاصة بك، لا تدخل في النقاط ولا التقرير.">${esc(w.intent)}</textarea>`)},
focus(){return card('ابدأ بخطوة صغيرة',`<p class="muted">فعّل عدم الإزعاج وافتح مصحفك. لا يصلك تنبيه والتطبيق مغلق.</p><div class="clock" id="clock">00:00</div><div class="chips">${[5,15,25].map(m=>`<button data-a="t" data-m="${m}">${m} دقيقة</button>`).join('')}<button data-a="t" data-m="0">إيقاف</button></div>`)},
set(){const c=cfg(),f=(id,l,v,t='text')=>`<label>${l}<input id="${id}" type="${t}" value="${esc(v)}"></label>`;
 return card('الإعدادات',f('name','اسم الطالب (على هذا الجهاز فقط)',S.name)+f('phone','واتساب المعلم مع رمز الدولة',S.phone,'tel')+f('new','مقدار الجديد',c.new)+f('review','مقدار المراجعة',c.review)+f('wed','موعد حلقة الأربعاء (توقيت القاهرة)',S.wed,'time')+'<button class="btn gold" data-a="saveSet">حفظ</button>')
 +card('بياناتي','<button class="btn" data-a="export">تصدير نسخة احتياطية</button><label class="btn">استرجاع نسخة<input type="file" id="imp" hidden></label><label class="btn">استيراد ملف إعدادات<input type="file" id="impc" hidden></label>'+(installEvt?'<button class="btn gold" data-a="install">تثبيت التطبيق</button>':'')+`<p class="muted">الإصدار ${VER}</p>`)}};
function render(){const k=curKey();save();const open={};document.querySelectorAll('details').forEach(x=>open[x.dataset.o]=x.open);
 $('#view').innerHTML=(broken?'<p class="nudge">تعذّرت قراءة البيانات المحفوظة، ولن أكتب فوقها. استرجع نسخة احتياطية من الإعدادات.</p>':'')+views[tab](k,S.weeks[k],dayIndex(now()));
 document.querySelectorAll('details').forEach(x=>{if(x.dataset.o in open)x.open=open[x.dataset.o]});
 document.querySelectorAll('nav button,#gear').forEach(b=>b.classList.toggle('sel',b.dataset.tab===tab));tick()}
function tick(){const c=$('#clock'),s=timer?Math.max(0,Math.ceil((timer-Date.now())/1000)):0;if(c)c.textContent=String(s/60|0).padStart(2,'0')+':'+String(s%60).padStart(2,'0');if(timer&&!s){timer=0;localStorage.removeItem('masar-timer');navigator.vibrate?.(400);toast('أحسنت! انتهت جلسة التركيز.')}}
const copy=t=>navigator.clipboard.writeText(t).then(()=>toast('نُسخ التقرير'),()=>toast('تعذّر النسخ. حدّد النص وانسخه يدويًا.'));
const wa=t=>{if(!navigator.onLine)toast('لا يوجد اتصال. أرسل الرسالة عند عودة الإنترنت.');open('https://wa.me/'+S.phone.replace(/\D/g,'')+'?text='+encodeURIComponent(t),'_blank')};
const act={
plan(){plan=!plan},
tell(b){const k=curKey(),n=+b.dataset.n,w=S.weeks[k],m=w.c[`s${n}mem`];if(!m)return toast('علّم «حفظ الوجهين» أولًا.');wa(`السلام عليكم، أتممت حفظ ${w.h?.[n]?.pages||'الوجهين المقررين'} لحلقة ${n?'الأربعاء':'الأحد'}، ${late(k,`s${n}mem`,m)?'بعد الموعد':'في الموعد'} (${stamp(m)}).`)},
copy(b){copy(report(b.dataset.k))},rep(b){copy(report(b.dataset.k))},share(b){wa(report(b.dataset.k))},
appr(b){const w=S.weeks[b.dataset.k],v=prompt('اكتب النقاط كما أرسلها المعلم (0 إلى 17)، أو اتركها فارغة للمسح:',w.approved??'');if(v===null)return;const n=Number(v.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace('٫','.'));
 if(v.trim()===''){delete w.approved;w.paid=false;w.ok=false}else if(n>=0&&n<=17){w.approved=n;if(!approvedOk(w))w.paid=false}else toast('أدخل رقمًا من 0 إلى 17.')},
paid(b){const w=S.weeks[b.dataset.k];w.paid=!w.paid},
khatm(){if(confirm(S.khatm?'إلغاء تسجيل الختم؟':'هل اعتمد المعلم والأسرة ختم البقرة؟'))S.khatm=!S.khatm},
pen(){const t=prompt('القرار المتفق عليه بعد مراجعة الأعذار:');if(t)S.log.push(iso(now())+': '+t)},
t(b){timer=+b.dataset.m?Date.now()+b.dataset.m*6e4:0;localStorage.setItem('masar-timer',timer)},
saveSet(){for(const i of['name','phone','wed'])S[i]=$('#'+i).value.trim();S.cfg={...cfg(),new:$('#new').value,review:$('#review').value};toast('تم الحفظ')},
export(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'masar',data:S})],{type:'application/json'}));a.download='masar-backup-'+iso(now())+'.json';a.click()},
install(){installEvt.prompt();installEvt=null},
update(){asked=true;waiting?.postMessage('update')}};
addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.tab)tab=d.tab;else if(d.id)toggle(S.weeks[d.k],d.id);else if(d.x){const w=S.weeks[d.k];w.x??={};w.x[d.x]=!w.x[d.x]}else if(d.a)act[d.a](b);
 const y=scrollY;render();scrollTo(0,d.tab?0:y)});
addEventListener('input',e=>{const t=e.target;if(t.id!=='intent'&&!t.dataset.h)return;const w=S.weeks[curKey()];if(t.id==='intent')w.intent=t.value;else{const [n,f]=t.dataset.h.split('.');((w.h??={})[n]??={})[f]=t.value}save()});
addEventListener('change',async e=>{const t=e.target;if(t.type!=='file'||!t.files[0])return;try{const o=JSON.parse(await t.files[0].text());
 if(t.id==='imp'){if(!validBackup(o))throw 0;if(!confirm('ستحل هذه النسخة محل البيانات الحالية. متابعة؟'))return;S=migrate(Object.assign(blank(),o.data));broken=false}
 else{if(!validConfig(o))throw 0;S.cfg=o;const w=S.weeks[curKey()];if(!w.ok)w.rules={pts:{...o.pts},target:o.target,reward:o.reward}}
 render();toast('تم الاستيراد')}catch(x){toast('الملف غير صالح، ولم يتغير شيء.')}t.value=''});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e});
addEventListener('visibilitychange',()=>{if(!document.hidden&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){render();reg?.update().catch(()=>{})}});
let reg;const offer=w=>{waiting=w;$('#upd').hidden=false};
if('serviceWorker'in navigator){navigator.serviceWorker.register('service-worker.js').then(r=>{reg=r;if(r.waiting&&navigator.serviceWorker.controller)offer(r.waiting);r.onupdatefound=()=>{const w=r.installing;w.onstatechange=()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)offer(w)}};r.update().catch(()=>{})}).catch(()=>toast('تعذّر تجهيز العمل دون إنترنت. أعد فتح التطبيق مع الاتصال.'));
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(asked)location.reload()})}
navigator.storage?.persist?.();
fetch('settings.json').then(r=>r.json()).then(c=>{CFG=c;load();render();setInterval(tick,500);setInterval(()=>{if(tab==='today'&&!document.hidden)render()},6e4)}).catch(()=>{$('#view').innerHTML='<p class="nudge">تعذّر تحميل التطبيق. اتصل بالإنترنت ثم أعد فتحه. سجلاتك لم تُمس.</p>'});
