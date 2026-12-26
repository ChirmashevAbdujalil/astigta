// Hisob va saqlash. Server orqali ochilsa: ro'yxatdan o'tish shart, natijalar bazaga yoziladi. Serversiz (demo): faqat shu brauzerda saqlanadi.
const $=i=>document.getElementById(i),KEY='talaba-andijon',SRV=!!document.querySelector('meta[name=backend]');
const ls={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
let me=null,Q=[],busy=null,sec=0;const subs=[],changed=()=>subs.forEach(f=>f());
export const call=async(p,b,x={})=>{let r;try{r=await fetch('/api/'+p,b?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b),...x}:{})}catch{throw Error('Server bilan aloqa yo‘q. Internetni tekshirib, qayta urinib ko‘ring.')}const d=await r.json().catch(()=>null);if(!r.ok)throw Object.assign(Error(d?.error??'Serverda xato.'),{code:r.status});return d};
const qk=()=>'talaba-q-'+me.id,add=(k,d)=>{if(!me)return;if(k=='save'){me.save=d;Q=Q.filter(i=>i.k!='save')}Q.push({id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12),k,d});ls.set(qk(),Q);flush()};
const flush=(x)=>busy??=(async()=>{await null;const u=me;try{while(u&&u===me&&(Q.length||sec>=5)){const I=Q.slice(0,50),s=Math.round(sec);sec=0;try{await call('sync',{items:I,play:s},x)}catch(e){sec+=s;if(e.code==401&&u===me){me=null;changed();show('Kirish muddati tugagan. Qayta kiring, natijalaring saqlanib turibdi.','in')}break}if(u!==me)break;const ids=new Set(I.map(i=>i.id));Q=Q.filter(i=>!ids.has(i.id));ls.set(qk(),Q)}}finally{busy=null}})();
const login=u=>{me=u;Q=ls.get(qk())??[];const s=Q.findLast(i=>i.k=='save');if(s)me.save=s.d;sec=0;show();changed();flush()};
function show(msg='',tab){if(!SRV)return;const a=!me;$('auth').hidden=!a;$('acc').hidden=a;$('play').hidden=a;if(me){$('an').textContent=`${me.name}${me.grp?', '+me.grp:''}`;$('ad').hidden=me.role!='admin'}if(tab)mode(tab=='in');$('ae').textContent=msg}
const mode=i=>{$('t1').setAttribute('aria-pressed',!i);$('t2').setAttribute('aria-pressed',i);$('reg').hidden=i;$('reg').disabled=i;$('as').textContent=i?'Kirish':'Ro‘yxatdan o‘tish';$('af').pass.autocomplete=i?'current-password':'new-password';$('ae').textContent=''};
export const N={server:SRV,get user(){return me},get ok(){return!SRV||!!me},onchange(f){subs.push(f)},
save(d){SRV?add('save',d):ls.set(KEY,d)},load:()=>SRV?me?.save:ls.get(KEY),log(k,d){if(SRV)add(k,d)},tick(dt){if(me)sec+=dt},
async init(){if(!SRV)return;$('play').hidden=true;$('t1').onclick=()=>mode(false);$('t2').onclick=()=>mode(true);mode(false);
$('af').onsubmit=async e=>{e.preventDefault();const f=e.target,i=$('reg').hidden,b={login:f.login.value,pass:f.pass.value};if(!i)Object.assign(b,{name:f.name.value,faculty:f.faculty.value,grp:f.grp.value,course:+f.course.value,phone:f.phone.value,agree:f.agree.checked});$('as').disabled=true;$('ae').textContent='';try{const u=await call(i?'login':'register',b);f.reset();login(u)}catch(x){$('ae').textContent=x.message}$('as').disabled=false};
$('ao').onclick=async()=>{await flush();try{await call('logout',{});me=null;Q=[];changed();show('','in')}catch(e){$('an').textContent=e.message}};
setInterval(()=>flush(),30000);addEventListener('pagehide',()=>{busy=null;flush({keepalive:true})});addEventListener('online',()=>flush());
try{const u=await call('me');u?login(u):show()}catch(e){show(e.message)}}};
