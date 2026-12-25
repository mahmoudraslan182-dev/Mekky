const DAYS=['الخميس','الجمعة','السبت','الأحد','الاثنين','الثلاثاء','الأربعاء'];
const ITEMS=[['mem','حفظ الوجهين قبل الموعد'],['taf','تحضير التفسير'],['near','تجهيز الماضي القريب'],['far','تجهيز الماضي البعيد'],['qnew','جودة تسميع الجديد'],['qold','جودة تسميع الماضي'],['disc','مناقشة التفسير']];
const IN_CLASS=['qnew','qold','disc'],SDAY=[3,6];
const fmt=new Intl.DateTimeFormat('en-US',{timeZone:'Africa/Cairo',hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'});
/* تاريخ يحمل حقوله ساعةَ القاهرة */
function cairo(t=Date.now()){const p={};for(const x of fmt.formatToParts(new Date(t)))p[x.type]=+x.value;return new Date(p.year,p.month-1,p.day,p.hour,p.minute)}
const iso=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-');
const weekKey=d=>iso(new Date(d.getFullYear(),d.getMonth(),d.getDate()-(d.getDay()+3)%7));
const dayIndex=d=>(d.getDay()+3)%7;
function ensureWeek(S,cfg,d){const k=weekKey(d);if(!S.weeks[k])S.weeks[k]={c:{},rules:{pts:{...cfg.pts},target:cfg.target,reward:cfg.reward},intent:'',ok:false,paid:false};return k}
const ptsOf=(w,id)=>w.rules.pts[id[0]==='d'?'wird':id.slice(2)]||0;
const score=w=>Object.keys(w.c).reduce((s,id)=>s+ptsOf(w,id),0);
const eligible=w=>score(w)>=w.rules.target;
const approvedOk=w=>typeof w.approved==='number'&&w.approved>=w.rules.target;
function toggle(w,id,now){if(w.ok)return false;if(w.c[id])delete w.c[id];else w.c[id]=now||Date.now();return true}
/* n=0: الجمعة 21:00. n=1: الأبكر من الثلاثاء 12:00 ومن (موعد حلقة الأربعاء - 24 ساعة) */
function deadline(k,n,wed){const [y,m,d]=k.split('-').map(Number);if(!n)return new Date(y,m-1,d+1,21);const a=new Date(y,m-1,d+5,12),[h,mi]=String(wed||'').split(':').map(Number);if(!Number.isFinite(mi))return a;const b=new Date(y,m-1,d+5,h,mi);return b<a?b:a}
const isLate=(k,id,t,wed)=>/^s\dmem$/.test(id)&&cairo(t)>deadline(k,+id[1],wed);
function migrate(S){if(S.schema>=2)return S;for(const w of Object.values(S.weeks))if(w.ok&&w.approved===undefined)w.approved=score(w);S.schema=2;return S}
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
function validBackup(o){return !!(obj(o)&&o.app==='masar'&&obj(o.data)&&obj(o.data.weeks)&&Object.entries(o.data.weeks).every(([k,w])=>/^\d{4}-\d\d-\d\d$/.test(k)&&obj(w)&&obj(w.c)&&obj(w.rules)&&obj(w.rules.pts)))}
function validConfig(c){return !!c&&c.schema===1&&['target','reward','cycle','khatm'].every(x=>Number.isFinite(c[x])&&c[x]>0)&&!!c.pts&&['wird',...ITEMS.map(i=>i[0])].every(x=>Number.isFinite(c.pts[x])&&c.pts[x]>=0)&&typeof c.new==='string'&&typeof c.review==='string'}
if(typeof module!=='undefined')module.exports={cairo,weekKey,dayIndex,ensureWeek,score,eligible,approvedOk,toggle,deadline,isLate,migrate,validBackup,validConfig};
