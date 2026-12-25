const KEY='masar-v1',$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let CFG,S,tab='today',timer=null,installEvt=null,broken=false;
function load(){const raw=localStorage.getItem(KEY);S={name:'',phone:'',weeks:{},cfg:null,log:[],khatm:false};if(raw)try{Object.assign(S,JSON.parse(raw))}catch(e){broken=true}}
function save(){if(broken)return;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){alert('تعذّر الحفظ على الجهاز. صدّر نسخة احتياطية.')}}
const cfg=()=>S.cfg||CFG;
const cur=()=>S.weeks[ensureWeek(S,cfg(),new Date())];
const when=k=>new Date(k+'T12:00').toLocaleDateString('ar-EG',{day:'numeric',month:'long'});
function task(k,id,label,off,note){const w=S.weeks[k],on=!!w.c[id];return `<button class="task${on?' on':''}" data-k="${k}" data-id="${id}" aria-pressed="${on}" ${off||w.ok?'disabled':''}><i></i><span>${label}<small>${note||(on&&isLate(k,id,w.c[id])?'سُجّل بعد الموعد، والقرار للمعلم':'')}</small></span><b>${ptsOf(w,id)||''}</b></button>`}
const plain=(k,id,label)=>{const on=!!S.weeks[k].x?.[id];return `<button class="task${on?' on':''}" data-x="${id}" data-k="${k}" aria-pressed="${on}"><i></i><span>${label}<small>خطوة متابعة بلا نقاط</small></span></button>`};
const wird=(k,d,off)=>task(k,`d${d}n`,'ورد الجديد',off,esc(cfg().new))+task(k,`d${d}r`,'ورد المراجعة',off,esc(cfg().review));
const sess=(k,n,ids,d)=>ITEMS.filter(i=>ids.includes(i[0])).map(([id,l])=>{const off=IN_CLASS.includes(id)&&d<SDAY[n];return task(k,`s${n}${id}`,l,off,off?'تُفتح يوم الحلقة':'')}).join('');
function dayTasks(k,d,now){const n=d<4?0:1,prep=['taf','near','far'];
 if(d===0||d===4)return plain(k,'start'+n,'أبدأ حفظ الوجهين الجديدين');
 if(d===1||d===5)return sess(k,n,['mem'],now)+plain(k,'tell'+n,'أكدتُ الإنجاز للمعلم');
 if(d===2)return plain(k,'rev','مراجعة الجديد وتثبيته');
 return sess(k,n,[...prep,...IN_CLASS],now)}
const PLAN=['بداية حفظ الوجهين','إتمام الوجهين وتأكيدهما للمعلم مساءً','مراجعة الجديد وتثبيته','التفسير والماضي القريب والبعيد، ثم الحلقة','بداية الوجهين التاليين','الإتمام قبل الظهر، وقبل الحلقة بـ24 ساعة، ثم التأكيد','التفسير والماضي القريب والبعيد، ثم الحلقة'];
const card=(h,b)=>`<section class="card"><h2>${h}</h2>${b}</section>`;
function hero(w,d){const s=score(w),t=w.rules.target;
 const dots=DAYS.map((n,i)=>{const c=!!w.c[`d${i}n`]+!!w.c[`d${i}r`];return `<li class="${c===2?'full':c?'half':''}${i===d?' now':''}"><i></i>${n.replace('ال','')}</li>`}).join('');
 return `<div class="hero${eligible(w)?' won':''}"><p>${S.name?'أهلًا '+esc(S.name):'أهلًا بك'}</p><div class="score"><strong>${s}</strong> من 17 نقطة</div><div class="bar"><u style="width:${Math.min(100,s/17*100)}%"></u><em style="right:${t/17*100}%"></em></div><p>${eligible(w)?'✨ بلغت هدف المكافأة'+(w.ok?'':' مبدئيًا'):'باقٍ '+(t-s)+' للوصول إلى '+t}</p><ol class="path">${dots}</ol></div>`}
const views={
today(k,w,d){const late=new Date().getHours()>=11&&!(w.c[`d${d}n`]&&w.c[`d${d}r`]);
 return hero(w,d)+(late?'<p class="nudge">فوات الصباح لا يعني ضياع اليوم كله. ابدأ الآن ولو بآيات قليلة.</p>':'')+card('ورد اليوم',wird(k,d)+'<p class="muted">الأفضل بعد الفجر، والبديل قبل الظهر أو بعده.</p>')+card('مهمة '+DAYS[d],dayTasks(k,d,d))},
plan(k,w,d){return card('خطة الأسبوع',DAYS.map((n,i)=>`<details ${i===d?'open':''}><summary>${n}<small>${PLAN[i]}</small></summary>${wird(k,i,i>d)}${i>d?'':dayTasks(k,i,d)}</details>`).join(''))},
halaqa(k,w,d){return [0,1].map(n=>card(n?'حلقة الأربعاء':'حلقة الأحد',sess(k,n,ITEMS.map(i=>i[0]),d))).join('')},
wins(k,w){const all=Object.entries(S.weeks).sort().reverse(),el=all.filter(e=>eligible(e[1])),c=cfg();
 const badge=[['أول ورد',all.some(e=>Object.keys(e[1].c).some(i=>i[0]==='d'))],['أسبوع الورد الكامل',all.some(e=>Object.keys(e[1].c).filter(i=>i[0]==='d').length===14)],['فارس الحلقتين',all.some(e=>Object.keys(e[1].c).filter(i=>i[0]==='s').length===14)],['بلغ الهدف',el.length>0],['أربعة مستحقة',el.length>=c.cycle]].map(([n,y])=>`<li class="${y?'got':''}"><i></i>${n}</li>`).join('');
 return card('أوسمتي',`<ul class="badges">${badge}</ul>`)+card('المكافآت',`<p>أسابيع مستحقة في الدورة الحالية: ${el.length%c.cycle} من ${c.cycle}</p><p>دورات مكتملة: ${Math.floor(el.length/c.cycle)} (قيمة الدورة ${c.reward*c.cycle} ج)</p><p>معتمد لم يُصرف: ${el.filter(e=>e[1].ok&&!e[1].paid).reduce((s,e)=>s+e[1].rules.reward,0)} ج</p><button data-a="khatm" class="btn">${S.khatm?'✓ ':''}ختم البقرة: ${c.khatm} ج</button>`)
 +card('أرشيف الأسابيع',all.map(([key,x])=>`<div class="row"><span>أسبوع ${when(key)}<small>${score(x)} / 17 ${x.ok?'معتمد':'مبدئي'}</small></span><button data-a="ok" data-k="${key}">${x.ok?'إلغاء الاعتماد':'اعتماد المعلم'}</button>${x.ok&&eligible(x)?`<button data-a="paid" data-k="${key}">${x.paid?'✓ صُرفت':'تسجيل الصرف'}</button>`:''}</div>`).join(''))
 +card('مشاركة وجزاءات','<button class="btn gold" data-a="share">أرسل تقرير الأسبوع على واتساب</button><button class="btn" data-a="pen">تسجيل جزاء متفق عليه</button>'+S.log.map(l=>`<p class="muted">${esc(l)}</p>`).join(''))},
niyya(k,w){return card('نيتي هذا الأسبوع',`<p>لماذا تحفظ؟ إتقان، وإجازة، وتدبر، وتعلّم للقراءات. جدّد نيتك لله.</p><textarea id="intent" rows="8" placeholder="اكتب ما في قلبك. لا يُحتسب ولا يُشارَك في التقرير.">${esc(w.intent)}</textarea>`)},
focus(){return card('ابدأ بخطوة صغيرة',`<p class="muted">ضع الهاتف على وضع عدم الإزعاج، وافتح مصحفك.</p><div class="clock" id="clock">00:00</div><div class="chips">${[5,15,25].map(m=>`<button data-a="t" data-m="${m}">${m} دقيقة</button>`).join('')}<button data-a="t" data-m="0">إيقاف</button></div>`)},
set(){const c=cfg(),f=(id,l,v)=>`<label>${l}<input id="${id}" value="${esc(v)}"></label>`;
 return card('الإعدادات',f('name','اسم الطالب (يبقى على هذا الجهاز)',S.name)+f('phone','واتساب المعلم مع رمز الدولة (اختياري)',S.phone)+f('new','مقدار الجديد',c.new)+f('review','مقدار المراجعة',c.review)+'<button class="btn gold" data-a="saveSet">حفظ</button>')
 +card('بياناتي','<button class="btn" data-a="export">تصدير نسخة احتياطية</button><label class="btn">استرجاع نسخة<input type="file" id="imp" hidden></label><label class="btn">استيراد ملف إعدادات<input type="file" id="impc" hidden></label>'+(installEvt?'<button class="btn gold" data-a="install">تثبيت التطبيق</button>':''))}};
function render(){const k=ensureWeek(S,cfg(),new Date());save();$('#view').innerHTML=(broken?'<p class="nudge">تعذّرت قراءة البيانات المحفوظة. لن أكتب فوقها؛ استرجع نسخة احتياطية.</p>':'')+views[tab](k,S.weeks[k],dayIndex(new Date()));document.querySelectorAll('nav button,#gear').forEach(b=>b.classList.toggle('sel',b.dataset.tab===tab));tick()}
function tick(){const c=$('#clock');const left=timer?Math.max(0,Math.ceil((timer-Date.now())/1000)):0;if(c)c.textContent=String(left/60|0).padStart(2,'0')+':'+String(left%60).padStart(2,'0');if(timer&&!left){timer=null;navigator.vibrate?.(400);alert('أحسنت! انتهت جلسة التركيز.')}}
function report(){const k=weekKey(new Date()),w=cur();const n=['n','r'].map(t=>Object.keys(w.c).filter(i=>i[0]==='d'&&i[2]===t).length);
 return [`التقرير الأسبوعي ${S.name}`,`أسبوع ${when(k)}`,`النقاط: ${score(w)} / 17 (${w.ok?'معتمدة':'مبدئية'})`,`ورد الجديد ${n[0]}/7، المراجعة ${n[1]}/7`,...[0,1].map(s=>`${s?'الأربعاء':'الأحد'}: `+(ITEMS.filter(i=>w.c[`s${s}${i[0]}`]).map(i=>i[1]+(isLate(k,`s${s}${i[0]}`,w.c[`s${s}${i[0]}`])?' (متأخر)':'')).join('، ')||'لا يوجد'))].join('\n')}
const act={
ok(b){const w=S.weeks[b.dataset.k];if(confirm(w.ok?'إلغاء الاعتماد؟':'هذا للمعلم: هل راجعت النقاط وتعتمدها؟ (للتعديل ألغِ الاعتماد)'))w.ok=!w.ok},
paid(b){const w=S.weeks[b.dataset.k];w.paid=!w.paid},
khatm(){if(confirm('تغيير حالة ختم البقرة (بالاتفاق الأسري)؟'))S.khatm=!S.khatm},
pen(){const t=prompt('الجزاء المتفق عليه بين المعلم والوالد:');if(t)S.log.push(iso(new Date())+': '+t)},
share(){open('https://wa.me/'+S.phone.replace(/\D/g,'')+'?text='+encodeURIComponent(report()),'_blank')},
t(b){timer=+b.dataset.m?Date.now()+b.dataset.m*6e4:null},
saveSet(){S.name=$('#name').value.trim();S.phone=$('#phone').value.trim();S.cfg={...cfg(),new:$('#new').value,review:$('#review').value};alert('تم الحفظ')},
export(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'masar',data:S})],{type:'application/json'}));a.download='masar-backup-'+iso(new Date())+'.json';a.click()},
install(){installEvt.prompt();installEvt=null}};
addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.tab)tab=d.tab;else if(d.id)toggle(S.weeks[d.k],d.id);else if(d.x){const w=S.weeks[d.k];w.x??={};w.x[d.x]=!w.x[d.x]}else if(d.a)act[d.a](b);
 const open=[...document.querySelectorAll('details')].map(x=>x.open),y=scrollY;render();if(!d.tab){document.querySelectorAll('details').forEach((x,i)=>x.open=open[i]);scrollTo(0,y)}else scrollTo(0,0)});
addEventListener('input',e=>{if(e.target.id==='intent'){cur().intent=e.target.value;save()}});
addEventListener('change',async e=>{const t=e.target;if(t.type!=='file'||!t.files[0])return;try{const o=JSON.parse(await t.files[0].text());
 if(t.id==='imp'){if(!validBackup(o))throw 0;if(!confirm('ستحل هذه النسخة محل البيانات الحالية. متابعة؟'))return;S={name:'',phone:'',cfg:null,log:[],khatm:false,...o.data};broken=false}
 else{if(!validConfig(o))throw 0;S.cfg=o;const w=cur();if(!w.ok)w.rules={pts:{...o.pts},target:o.target,reward:o.reward}}
 render();alert('تم الاستيراد')}catch(x){alert('الملف غير صالح، ولم يتغير شيء.')}});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e});
addEventListener('visibilitychange',()=>{if(!document.hidden&&document.activeElement.tagName!=='TEXTAREA')render()});
if('serviceWorker'in navigator)navigator.serviceWorker.register('service-worker.js');
navigator.storage?.persist?.();
fetch('settings.json').then(r=>r.json()).then(c=>{CFG=c;load();render();setInterval(tick,500)});
