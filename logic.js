const DAYS=['الخميس','الجمعة','السبت','الأحد','الاثنين','الثلاثاء','الأربعاء'];
const ITEMS=[['mem','حفظ الوجهين قبل الموعد'],['taf','تحضير التفسير'],['near','تجهيز الماضي القريب'],['far','تجهيز الماضي البعيد'],['qnew','جودة تسميع الجديد'],['qold','جودة تسميع الماضي'],['disc','مناقشة التفسير']];
const IN_CLASS=['qnew','qold','disc'],SDAY=[3,6];
const iso=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-');
const weekKey=d=>iso(new Date(d.getFullYear(),d.getMonth(),d.getDate()-(d.getDay()+3)%7));
const dayIndex=d=>(d.getDay()+3)%7;
function ensureWeek(S,cfg,d){const k=weekKey(d);if(!S.weeks[k])S.weeks[k]={c:{},rules:{pts:{...cfg.pts},target:cfg.target,reward:cfg.reward},intent:'',ok:false,paid:false};return k}
const ptsOf=(w,id)=>w.rules.pts[id[0]==='d'?'wird':id.slice(2)]||0;
const score=w=>Object.keys(w.c).reduce((s,id)=>s+ptsOf(w,id),0);
const eligible=w=>score(w)>=w.rules.target;
function toggle(w,id,now){if(w.ok)return false;if(w.c[id])delete w.c[id];else w.c[id]=now||Date.now();return true}
/* الموعد: الجمعة 9 مساءً للأحد، والثلاثاء 12 ظهرًا للأربعاء */
function isLate(k,id,t){if(!/^s\dmem$/.test(id))return false;const [y,m,d]=k.split('-').map(Number);return t>+new Date(y,m-1,d+(id[1]==='0'?1:5),id[1]==='0'?21:12)}
function validBackup(o){const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);return obj(o)&&o.app==='masar'&&obj(o.data)&&obj(o.data.weeks)&&Object.entries(o.data.weeks).every(([k,w])=>/^\d{4}-\d\d-\d\d$/.test(k)&&obj(w)&&obj(w.c)&&obj(w.rules)&&obj(w.rules.pts))}
function validConfig(c){return !!c&&c.schema===1&&['target','reward','cycle','khatm'].every(x=>Number.isFinite(c[x])&&c[x]>0)&&!!c.pts&&['wird',...ITEMS.map(i=>i[0])].every(x=>Number.isFinite(c.pts[x])&&c.pts[x]>=0)&&typeof c.new==='string'&&typeof c.review==='string'}
if(typeof module!=='undefined')module.exports={weekKey,dayIndex,ensureWeek,score,eligible,toggle,isLate,validBackup,validConfig};
