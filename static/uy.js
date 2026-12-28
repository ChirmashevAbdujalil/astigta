// "Mening uyim": o'yinchi o'z uyini xaritada belgilab, devori, darvozasi, tomi va qavatini o'zi tanlaydi.
// Uy joyi haqiqiy manzil bo'lishi mumkin: serverda faqat egasiga, u ruxsat bersa do'stlariga ko'rinadi.
import {N,call} from './net.js';
import {HOUSE,pack} from './bino.js';
const $=i=>document.getElementById(i),KEY='asti-uy',CH=2500;
// turlar soni apps/game/views.py dagi LOOK bilan bir xil bo'lishi kerak
export const TUR={wall:['Oq','Pushti','Yashil','Sariq','Havorang','Och jigarrang','Pishiq g‘isht'],gate:['Yog‘och','Gulli temir','Bo‘yoqli','Zamonaviy'],tint:['1','2','3','4'],roof:['Kulrang','Oq','Qizil','Jigarrang','Yashil','Ko‘k','To‘q kulrang','Sarg‘ish'],floors:['1','2','3']};
const NOM={wall:'Devor',gate:'Darvoza',tint:'Darvoza rangi',roof:'Tom',floors:'Qavat'},TOM=[[.62,.61,.58],[.84,.84,.82],[.62,.20,.15],[.45,.27,.18],[.20,.42,.29],[.20,.36,.58],[.33,.34,.36],[.70,.60,.42]];
let mine=null,friends=[],tanlov=null,saved=0;const qayta=new Map;
// bo'lakdagi binolar ichidan nuqtaga eng yaqini: [raqam, devorgacha masofa]
const eng=(c,x,z,r,ok=()=>true)=>{const B=c.B,X=x-c.x,Z=z-c.z,L=[];for(let i=0;i<B.n;i++){const a=X-B.x[i],b=Z-B.z[i];if(Math.abs(a)>r+60||Math.abs(b)>r+60||B.no[i])continue;const u=Math.abs(a*B.c[i]+b*B.e[i])-B.w[i],v=Math.abs(-a*B.e[i]+b*B.c[i])-B.d[i],d=Math.hypot(Math.max(u,0),Math.max(v,0));if(d<=r&&ok(i))L.push([d,i])}return L.sort((a,b)=>a[0]-b[0])};
// bir hovlining qanotlari: urug'i bir xil, yonma-yon turgan qismlar
const oila=(B,i)=>{const L=[i];for(let j=0;j<B.n;j++)if(j!=i&&B.k[j]==HOUSE&&B.s0[j]==B.s0[i]&&Math.hypot(B.x[j]-B.x[i],B.z[j]-B.z[i])<B.w[i]+B.d[i]+B.w[j]+B.d[j])L.push(j);return L};
export const UY={
get mine(){return mine},get friends(){return friends},
// bo'lak yuklanganda (city.js): shu yerdagi belgilangan uylarni kiyintiradi
kiyim(c){const B=c.B;B.s0??=B.s.slice();if(B.asl){for(const[i,s,h,f,r]of B.asl){B.s[i]=s;B.h[i]=h;B.f[i]=f;B.r[i]=r}}B.asl=[];B.dv=new Map;B.dz=new Map;const L=[];for(const u of[...friends,...mine?[mine]:[]]){if(u.x<c.x||u.z<c.z||u.x>=c.x+CH||u.z>=c.z+CH)continue;const i=eng(c,u.x,u.z,3)[0]?.[1];if(i==null||B.k[i]!=HOUSE)continue;const k=u.look??{};for(const j of oila(B,i)){B.asl.push([j,B.s[j],B.h[j],B.f[j],B.r[j]]);L.push(j);if(k.wall!=null){B.s[j]=k.wall==6?36:30;B.dv.set(j,256*(k.wall+1))}if(k.roof!=null)B.r[j]=pack(...TOM[k.roof],B.r[j]>>14);if(j==i&&k.floors!=null){B.f[j]=k.floors+1;B.h[j]=3*(k.floors+1)+.6}if(k.gate!=null)B.dz.set(j,[k.gate,k.tint??0])}}return L},
holat(){return{x:mine.x,z:mine.z,look:mine.look,start:!!mine.start,shared:!!mine.shared}}};
export function makeUy(A){const city=A.city;let old=[];
const yangila=()=>{const now=[...friends,...mine?[mine]:[]];for(const u of[...old,...now])city.kiyintir(u.x,u.z);old=now.map(u=>({x:u.x,z:u.z}))};
const saqla=()=>{if(!mine)return;if(!N.server){try{localStorage.setItem(KEY,JSON.stringify(UY.holat()))}catch{}return}clearTimeout(saved);saved=setTimeout(()=>call('home/save',UY.holat()).catch(e=>A.say(e.message)),700)};
// uy oldidagi ko'cha cheti: yo'l ko'rsatish va paydo bo'lish joyi
const oldi=u=>{const q=city.road(u.x,u.z,r=>r.k>0&&r.k<=8,3);if(!q)return[u.x,u.z];const a=u.x-q.x,b=u.z-q.z,l=Math.hypot(a,b)||1,o=Math.min(l,q.r.w*.7);return[q.x+a/l*o,q.z+b/l*o]};
const yol=(u,t)=>{$('uy').hidden=true;A.wp({t,go:oldi(u)});A.say(`Ko‘k chiziq: ${t}`)};
const btn=(t,f,on)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;if(on!=null)b.setAttribute('aria-pressed',on);return b};
function chiz(msg){const b=$('uyb');b.textContent='';const p=t=>{const e=document.createElement('p');e.textContent=t;b.append(e)},row=(...L)=>{const d=document.createElement('div');d.className='tb';d.append(...L);b.append(d)},bosh=t=>{const h=document.createElement('h3');h.textContent=t;b.append(h)};if(msg)p(msg);
if(tanlov){const{L,i}=tanlov;p(`Ko‘k ustun turgan uy shumi? (${i+1}/${L.length})`);row(btn('Ha, shu uyim',()=>{mine={...L[i],look:mine?.look??{},start:mine?.start??true,shared:mine?.shared??false};tanlov=null;A.ustun(null);yangila();saqla();chiz('Uying saqlandi. Endi ko‘rinishini o‘zingnikiga o‘xshat.')}),btn('Boshqasi',()=>{tanlov.i=(i+1)%L.length;A.ustun(L[tanlov.i]);chiz()}),btn('Bekor',()=>{tanlov=null;A.ustun(null);chiz()}));return}
if(!mine){p('Uyingni o‘yinga qo‘sh: uni o‘zing topasan va ko‘rinishini o‘zing tanlaysan.');p('1. Xaritada ko‘changni qidir, uying turgan joyni bos va o‘sha yerga bor.');p('2. Uying oldida turib, shu oynada “Uyim shu yerda” tugmasini bos.');row(btn('Xaritani ochish',()=>{$('uy').hidden=true;A.map()}),btn('Uyim shu yerda',top));if(A.bepul())p(`Uyingni topguncha xaritada paydo bo‘lish bepul: yana ${A.bepul()} marta.`)}
else{const h=UY.uymi(city,mine);if(h!==false)for(const k in TUR){bosh(NOM[k]);if(k=='gate'&&!A.level())p('Tanlagan darvozang o‘rta va yuqori grafikada ko‘rinadi.');row(...TUR[k].map((t,i)=>btn(t,()=>{mine.look={...mine.look,[k]:i};if(k=='tint')mine.look.gate??=0;yangila();saqla();chiz()},mine.look?.[k]===i)))}else p('Bu ko‘p qavatli bino, uning ko‘rinishi o‘zgarmaydi. Yo‘l ko‘rsatish va shu yerdan boshlash ishlaydi.');
bosh('Sozlama');row(btn('O‘yinni uyimdan boshlash',()=>{mine.start=!mine.start;saqla();chiz()},!!mine.start),...N.server?[btn('Do‘stlarimga ko‘rsatish',()=>{mine.shared=!mine.shared;saqla();chiz()},!!mine.shared)]:[]);row(btn('Uyimga yo‘l',()=>yol(mine,'Mening uyim')),btn('Boshqa uy tanlash',top),btn('Uyimni o‘chirish',async()=>{clearTimeout(saved);try{if(N.server)await call('home/drop',{});else localStorage.removeItem(KEY)}catch(e){return chiz(e.message)}mine=null;yangila();chiz('Uying o‘chirildi.')}));if(N.server)p(mine.shared?'Uyingni do‘stlaring ko‘radi. Boshqalar ko‘rmaydi.':'Uying joyini faqat o‘zing ko‘rasan.')}
if(friends.length){bosh('Do‘stlarim uyi');row(...friends.map(f=>btn(f.name,()=>yol(f,`${f.name}ning uyi`))))}}
function top(){const e=A.ozod();if(e!==true)return chiz(e);const L=city.uylar(A.pos(),A.yaw());if(!L.length)return chiz('Yaqiningda bino yo‘q. Uying oldiga borib, qayta bos.');tanlov={L,i:0};A.ustun(L[0]);chiz()}
const och=()=>{$('uy').hidden=false;chiz();if(N.server&&N.user)ol()},yop=()=>{$('uy').hidden=true;tanlov=null;A.ustun(null)};$('uyo').onclick=och;$('uyx').onclick=yop;
let kim=null;async function ol(){const u=N.user;if(!u)return;try{const r=await call('home');if(u!==N.user)return;kim=u.id;const oz=mine&&saved;mine=oz&&mine?mine:r.mine;friends=r.friends;saved=0;if(city.ready)yangila();if(!$('uy').hidden&&!tanlov)chiz()}catch{}}
if(N.server)N.onchange(()=>{const y=N.user?.role=='user';$('uyo').hidden=!y;if(!y||kim!=null&&kim!=N.user.id){clearTimeout(saved);saved=0;mine=null;friends=[];kim=null;if(city.ready)yangila()}if(y)ol()});else{$('uyo').hidden=false;try{mine=JSON.parse(localStorage.getItem(KEY))}catch{}}
return{yangila,oldi,get open(){return!$('uy').hidden},belgi:()=>[...mine?[[mine.x,mine.z,'Mening uyim',1]]:[],...friends.map(f=>[f.x,f.z,f.name,0])]}}
UY.uymi=(city,u)=>{const c=city.bolak(u.x,u.z);if(!c)return null;const i=eng(c,u.x,u.z,3)[0]?.[1];return i==null?null:c.B.k[i]==HOUSE};
// turgan joy atrofidagi binolar: avval qarab turgan tomondagilari. Natija: bino markazi
export const atrof=(c,p,yaw)=>{const B=c.B,seen=new Set,L=[];for(const[d,i]of eng(c,p.x,p.z,32,i=>B.k[i]<5)){const x=B.x[i]+c.x,z=B.z[i]+c.z,k=((x-p.x)*Math.sin(yaw)+(z-p.z)*Math.cos(yaw))/(Math.hypot(x-p.x,z-p.z)||1);if(B.k[i]==HOUSE){if(seen.has(i))continue;const O=oila(B,i);O.forEach(j=>seen.add(j));const m=O.reduce((a,b)=>B.w[b]*B.d[b]>B.w[a]*B.d[a]+.5?b:a);L.push([d-k*9,B.x[m]+c.x,B.z[m]+c.z])}else L.push([d-k*9,x,z])}return L.sort((a,b)=>a[0]-b[0]).slice(0,8).map(([,x,z])=>({x:Math.round(x*10)/10,z:Math.round(z*10)/10}))};
