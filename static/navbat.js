// Shaxobchalardagi jonli navbat va mashinaning yoqilg'i baki.
// Eng yaqin shaxobchada mashinalar navbatda turadi, quydiradi, ketadi, o'rniga yangisi keladi. O'yinchi navbatga qo'shiladi, haydovchilar bilan
// gaplashib yoki tortishib oldinroqqa o'tadi. Smenalar (quyish.js) shu navbatni O orqali boshqaradi.
import {SHOX,NASOS,ODIM,TOK,eng} from './shoxobcha.js';
import {city} from './city.js';
const PI=Math.PI,R=Math.random,pick=a=>a[R()*a.length|0],D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),som=n=>String(n).replace(/\B(?=(\d{3})+$)/g,' ')+' so‘m';
const KIND=[['cobalt',0xf4f5f3],['nexia',0x20252c],['damas',0xf4f5f3],['gentra',0x8b8f94],['matiz',0xe7d9a8],['nexia',0xf4f5f3],['labo',0xf4f5f3],['cobalt',0xf2c21b,{taxi:1}],['spark',0x7fae3a],['cobalt',0x16181d],['damas',0x9fc3d8],['gentra',0xf4f5f3],['nexia3',0xe9ebec],['onix',0x9a2033]];
// ---- yoqilg'i turlari. narx — to'la bak, km — bir foizga necha metr, kuch — tezlik va tortish kuchi
export const YOQ={metan:{n:'Metan',narx:30000,m:420,kuch:.96},gaz:{n:'Propan',narx:45000,m:480,kuch:1},b92:{n:'AI-92',narx:70000,m:520,kuch:1.05},b95:{n:'AI-95',narx:95000,m:520,kuch:1.13},tok:{n:'Batareya',narx:30000,m:450,kuch:1.08}};
const TOKLI=new Set(['eko','han','song','yuan','chazor']);
// ---- haydovchilar fe'li: f — nimaga ko'nishi (0 iltimos, 1 hazil, 2 bahs)
const FEL=[
{f:0,g:['Assalomu alaykum. Ha, navbat sekin-da bugun.','Shoshmang, hammamiz kutyapmiz. Tinchlikmi o‘zi?','Bolalarni olib kelishim kerak edi, turibman mana.'],ha:'Shunday chiroyli so‘raganda yo‘q deyish uyat. O‘ting, ukam.'},
{f:1,g:['Bu navbatda soqolim o‘sib ketdi, ishonasizmi?','Navbatda turaverib qo‘shnilar bilan quda bo‘ladigan bo‘ldik!','Mashinam metanda, o‘zim choyda yuraman, ha-ha!'],ha:'Ha-ha-ha! Shu hazilingiz uchun o‘ting, rozi bo‘ling!'},
{f:2,g:['Nima gap? Tezroq ayt, asabim joyida emas!','Yana bittasi keldi! Hamma shoshadi, men shoshmaymanmi?','Navbatni ko‘ryapsanmi o‘zing?'],ha:'Bo‘pti-bo‘pti, baqirma! O‘t, lekin tez quydir!'}];
const GAP=[['Iltimos, uyda bemor kutyapti, o‘tkazib yuboring','Aka, juda shoshib turibman, bir yordam bering'],['Navbat shunaqa uzunki, oxiri Samarqandda!','O‘tkazsangiz, to‘yimda karnay chaldiraman!'],['Men sizdan oldin kelganman! Odamlar guvoh','Navbatni ro‘yxatdan tekshiraylik, qani!']],YOQ_JAVOB=['Yo‘q, bu gap menga o‘tmaydi. Navbat navbat-da!','Boshqa bahona topmadingmi? O‘tkazmayman.','Hammaning ishi bor. Kutasan!'];
const LUQMA=['Pastda bosim kam emish, sekin quyyapti.','Kecha uch soat turdim, bugun baxtim chopdi.','Benzin qimmat, metan navbat. Eshak minsam bo‘ladi.','Choyxonada kutsak bo‘lardi-ya…','Navbatni buzganga gapirib qo‘yish kerak!','Ballonni ko‘rikdan o‘tkazdingizmi? Muddati muhim.','Quyayotganda telefonda gaplashmang, xavfli.'];
export function makeNavbat({body,scrap,tun,man,drop,pose,lod,say,beep,S,me,level,car,own,pul,tola,erkin,wp,bak,jim}){
const list=[],odam=[];let W=null,q=[],nasos=[null,null,null],ochiq=true,soat=0,kel=0,KIR=null,CHIQ=null,PL=null,yangi=0,men=null,kutdi=0,yetdi=null,gapT=0,O=null,ros=0;
const yol=P=>{const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+D(P[i],P[i-1]));return{P,L,n:L.at(-1)}},nuq=(p,s,o)=>{const{P,L}=p;s=cl(s,0,p.n-.01);let i=o.i??1;if(i>=L.length)i=1;while(i<L.length-1&&L[i]<s)i++;while(i>1&&L[i-1]>s)i--;o.i=i;const a=P[i-1],b=P[i],l=L[i]-L[i-1]||1,t=(s-L[i-1])/l;return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,(b[0]-a[0])/l,(b[1]-a[1])/l]};
const yaqinS=(p,x)=>{let b=0,d=1e9;for(let s=0;s<p.n;s+=1){const e=D(nuq(p,s,{}),x);if(e<d){d=e;b=s}}return b};
// shaxobchaning yo'llari: ko'chadan kirish + ilon izi + kolonka + ko'chaga chiqish
function qur(w){if(w.p)return w.p;const kocha=(x,sgn)=>{const g=w.w(x,20),r=city.road(...g,r=>r.k>2&&r.k<9&&!r.kop,2),L=[];if(!r)return L;const[lx]=[Math.cos(w.yaw)*r.dx-Math.sin(w.yaw)*r.dz],d=lx<0?1:-1,o=r.r.one?r.r.w*.45:Math.min(r.r.w*.5,2.6);for(let t=8;t<=70;t+=6){const s=r.s+d*t*sgn;if(s<1||s>r.r.L-1)break;const[X,Z,a,b]=city.point(r.r,s);L.push([X-b*d*o,Z+a*d*o])}return L};
const a=kocha(24,-1).reverse(),b=kocha(-25,1),P=NASOS.map(p=>yol([...a,...p.map(q=>w.w(...q)),...b])),k=a.length,N=NASOS[0].findIndex(q=>q[0]==9&&q[1]==5.5);return w.p={P,F:P[0].L[k+N],G:P[0].L[k],S:NASOS.map((p,i)=>P[i].L[k+p.findIndex(q=>q[0]==0)]),bosh:Math.max(0,P[0].L[k]-62)}}
const joy=i=>PL.F-i*ODIM,sigim=()=>Math.min([8,11,13][level()],O?.n??13);
function qosh(s,v=0){const f=KIND[yangi++%KIND.length],[g,h]=body(...f);tun(g);const c={k:f[0],c:f[1],g,h,r:1,s,v,yon:0,p:0,x:0,z:0,yaw:0,fel:R()*3|0,t:0,rad:0};list.push(c);qoy(c,9);return c}
const och=c=>{let i=list.indexOf(c);if(i>=0)list.splice(i,1);i=q.indexOf(c);if(i>=0)q.splice(i,1);nasos=nasos.map(o=>o===c?null:o);if(c.od)odamOch(c);if(!c.men)scrap(c.g)};
const odamOch=c=>{const i=odam.indexOf(c.od);if(i>=0)odam.splice(i,1);drop(c.od);c.od=null};
function qoy(c,dt){const a=nuq(PL.P[c.p],c.s,c),y=Math.atan2(a[2],a[3]);let x=a[0]-a[3]*c.yon,z=a[1]+a[2]*c.yon;if(c.d){const k=c.d[2]=Math.max(0,c.d[2]-dt*.9),e=k*k*(3-2*k);x+=c.d[0]*e;z+=c.d[1]*e;if(!k)c.d=null}c.x=x;c.z=z;c.yaw+=Math.atan2(Math.sin(y-c.yaw),Math.cos(y-c.yaw))*(1-Math.exp(-dt*7));const o=c.men??c;if(c.men)Object.assign(o,{x,z,yaw:c.yaw,v:0});o.g.position.set(x,.02,z);o.g.rotation.set(0,c.yaw-PI/2,0)}
function yop(){if(men)chiqar();while(list.length)och(list[0]);q=[];nasos=[null,null,null];W=null;PL=null;yetdi=null}
function chiqar(){const c=men;men=null;yetdi=null;if(c)och(c)}
function boshla(w,o){yop();W=w;PL=qur(w);const n=Math.min(sigim(),o?.n??Math.round(w.t.q[0]+R()*(w.t.q[1]-w.t.q[0])));ochiq=o?.ochiq??(w.tur!='metan'||R()<.6);soat=ochiq?70:28;kel=6;for(let i=0;i<n;i++)q.push(qosh(joy(i)));if(ochiq||o?.toliq)for(let i=0;i<3;i++){const c=qosh(PL.S[i]);c.p=i;c.st='quy';c.t=w.t.t*(.3+R()*.7);nasos[i]=c}}
const oldi=()=>men&&!men.st?q[q.indexOf(men)-1]??null:null,otsa=(c,i)=>{const j=q.indexOf(c);if(j<0||i<0||i===j)return;q.splice(j,1);q.splice(Math.min(i,q.length),0,c);c.otadi=1};
function yur(c,dt,p){let max=7,tox=null;const i=q.indexOf(c);
if(i>=0){tox=joy(i);const o=q.slice(0,i).reverse().find(o=>o!==c&&!(o.otadi&&o.yon>1.4));if(o&&!c.otadi)tox=Math.min(tox,o.s-ODIM+.5);
// navbat almashganda: o'tayotgan mashina yonga chiqib o'tadi, qolganlari joy beradi
const tosiq=c.otadi&&q.some(o=>o!==c&&Math.abs(o.s-c.s)<5.3);c.yon+=cl((tosiq?2.75:0)-c.yon,-1.7*dt,1.7*dt);if(c.otadi&&tosiq&&c.yon<1.9&&Math.abs(tox-c.s)>.4)tox=c.s;if(c.otadi&&!tosiq&&Math.abs(tox-c.s)<.6&&c.yon<.1)c.otadi=0}
else if(c.st=='bor'){tox=PL.S[c.p];if(tox-c.s<.35){c.st='quy';c.v=0;c.t=c.men?1e9:W.t.t*(.8+R()*.5);if(c.men){yetdi=c;beep(660,880)}}}
else if(c.st=='quy'){c.v=0;tox=c.s;if(O?.qol&&!c.men){c.kut=1;if(c.bitdi)c.st='ket'}else if((c.t-=dt)<0)c.st='ket'}
else if(c.st=='ket'){if(nasos[c.p]===c&&c.s>PL.S[c.p]+7.5)nasos[c.p]=null;const q0=PL.P[c.p].n-c.s;for(const o of list)if(o!==c&&o.st=='ket'&&o.p!=c.p&&PL.P[o.p].n-o.s<q0){const X=o.x-c.x,Z=o.z-c.z;if(Math.hypot(X,Z)<7&&X*Math.sin(c.yaw)+Z*Math.cos(c.yaw)>0)max=0}if(q0<40)max=10;if(q0<1)return och(c)}
if(c.men&&car()!==c.men)tox=c.s;// egasi mashinada bo'lmasa, siljimaydi
if(tox!=null){const e=tox-c.s;max=e>=0?Math.min(max,Math.sqrt(2*3*e)):e<-.4?-Math.min(c.otadi?3.4:2.4,-e*1.5):0}
// oldida odam yoki o'yinchining mashinasi tursa to'xtaydi
if(!c.men&&max>0)for(const b of[men&&car()===men.men?null:p,men||car()===own()?null:own()]){if(!b||max==0)continue;const f=[Math.sin(c.yaw),Math.cos(c.yaw)],X=b.x-c.x,Z=b.z-c.z,o=X*f[0]+Z*f[1];if(o>0&&o<(b!==p||car()?6:4.2)+c.v*.6&&Math.abs(X*f[1]-Z*f[0])<1.4){max=0;c.tosq=(c.tosq??0)+dt;if(c.tosq>5){c.tosq=-6;beep(320,320);say('— Yo‘lni bo‘shating!')}}}
c.v+=cl(max-c.v,-9*dt,3.2*dt);c.s+=c.v*dt;c.jim=Math.abs(c.v)<.05?(c.jim??0)+dt:0;qoy(c,dt)}
const N={list,ol(c){c.g={removeFromParent(){},traverse(){}};och(c)},get W(){return W},get men(){return men},get pompada(){return yetdi},get orni(){return men&&!men.st?q.indexOf(men)+1:0},get ochiq(){return ochiq},get q(){return q},get nasos(){return nasos},odam,
get me(){return !!men&&car()===men.men},
och(v=true){ochiq=v;soat=v?90:30},
// smena uchun: navbat shu joyda qo'l bilan boshqariladi. o: n — mashina, ochiq, qol — NPC ga operator (o'yinchi) quyadi, qotgan — ochilib-yopilmaydi
tayyorla(w,o={}){O={w,...o};boshla(w,o)},ozod(){if(O){O=null;yop()}else if(men)chiqar()},
qoshil(){if(!W||men)return;const c=own();if(!c||car()!==c)return;const s0=yaqinS(PL.P[0],[c.x,c.z]),ox=q.at(-1);const m={men:c,g:c.g,k:c.skin?.k??c.k,s:Math.min(s0,joy(q.length)+2,ox?ox.s-ODIM+.5:1e9,PL.F),v:0,yon:0,p:0,yaw:c.yaw,x:c.x,z:c.z,fel:0};const a=nuq(PL.P[0],m.s,m);m.d=[c.x-a[0],c.z-a[1],1];q.push(m);list.push(m);men=m;kutdi=0;beep(520,660);say(q.length>1?`Navbatga turding: ${q.length}-chisan`:'Navbat yo‘q, darrov quydirasan')},
chiq(){if(!men)return;chiqar();say('Navbatdan chiqding')},
boshat(){// quyib bo'lindi: mashina o'yinchining ixtiyorida, kolonka u ketguncha band
const c=men;if(!c)return;const i=c.p;men=null;yetdi=null;list.splice(list.indexOf(c),1);nasos[i]={band:c.men,at:[c.x,c.z]}},
// oldingi haydovchi yaqindami
suhbat(){if(car())return null;let b=null,d=2.6;for(const c of q)if(!c.men&&c.od){const e=Math.hypot(c.od.x-me.x,c.od.z-me.z);if(e<d){d=e;b=c}}return b},
oldi,otsa,yaqinHaydovchi:()=>{const c=oldi();return c&&(c.od?[c.od.x,c.od.z]:[c.x,c.z])},
// navbat so'rash yoki tortishish. true — oldinga o'tding
async janjal(k,c){jim();if(c.yoq>1){await k.say('Haydovchi','Gapni ko‘paytirma, ikki marta aytdim: o‘tkazmayman!',['Bo‘pti']);return false}const f=FEL[c.fel];c.gap??=pick(f.g);const L=[pick(GAP[0]),pick(GAP[1]),pick(GAP[2]),'Yelka bilan surib o‘tish'],bor=pul()>=10000;if(bor)L.push('Choy puliga 10 000 so‘m');const i=await k.say('Oldingdagi haydovchi',c.gap,L);let ha=i==f.f&&(c.yoq?R()<.8:true),t=f.ha;
if(i==3){const n=await k.timing('Turtishuv','Uni surib o‘tmoqchisan. Kuchni yashil joyda ber!','Itar',3,1.35);if(n<2){c.yoq=9;const j=q.indexOf(men);if(men&&j>=0&&j<q.length-1)otsa(men,j+1);beep(200,150);await k.say('Navbatdagilar','Hoy, uyat emasmi! Ajratib qo‘yinglar! Janjal ko‘targan orqaga o‘tsin!',['Uzr, qizishib ketdim']);return false}ha=true;t='Voy, kuching bor ekan! Bo‘pti, o‘t, lekin janjal bilan ish bitmaydi.'}
else if(i==4){tola(-10000);ha=c.fel!=0||R()<.6;t=ha?'Rahmat, choy ichamiz. O‘ting.':'Pulingizni oling, kerak emas. Mayli, o‘taqoling, o‘zi shunday.';ha=true}
else if(i==2&&f.f==2){const n=await k.timing('Tortishuv','Ovozing uning gapini bosib ketsin!','Gapir',3,1.1);ha=n>1}
if(!ha||!men||men.st||!q.includes(c)){if(!ha){c.yoq=(c.yoq??0)+1;beep(260,190);await k.say('Oldingdagi haydovchi',pick(YOQ_JAVOB),['Tushunarli'])}return false}
beep(660,880);await k.say('Oldingdagi haydovchi',t,['Rahmat!']);if(men&&!men.st&&q.includes(c)){otsa(men,q.indexOf(c));men.otdi=(men.otdi??0)+1;return true}return false},
almash(c,k,rang,o){scrap(c.g);[c.g,c.h]=body(k,rang,o);tun(c.g);c.k=k;c.c=rang;qoy(c,9)},
// navbatga suqilmoqchi bo'lgan mashina (smenada): oxiridan i-o'ringa intiladi
suqil(i){const c=q.at(-1);if(!c||c.men)return null;c.suq=1;otsa(c,i);return c},
haydab(c){c.suq=0;otsa(c,q.length)},
tick(dt,p,on){gapT-=dt;const w=O?.w??(on?eng([p.x,p.z])[0]:null),d=w?Math.hypot(w.x-p.x,w.z-p.z):1e9;if(W&&(w!==W||!on||d>210&&!O||d>420))yop();if(!W){if(w&&d<(O?300:165))boshla(w,O);else return}
if(d>330){for(const c of list)c.g.visible=false;return}
if(men){const c=men.men;if(own()!==c||Math.hypot(c.x-men.x,c.z-men.z)>3.5||c.g!==men.g)chiqar()}
for(let i=0;i<3;i++){const b=nasos[i];if(b?.band&&(Math.hypot(b.band.x-b.at[0],b.band.z-b.at[1])>6.5||own()!==b.band))nasos[i]=null}
// bosim tushib-chiqib turadi: metan yopilganda navbat to'planadi
if(W.tur=='metan'&&!O?.qotgan&&(soat-=dt)<0){ochiq=!ochiq;soat=ochiq?65+R()*50:20+R()*18;if(d<60&&!S.job)say(ochiq?'Metan keldi! Navbat siljiyapti':'Bosim tushib ketdi: metan vaqtincha to‘xtadi')}
if(ochiq&&q.length){const c=q[0],j=nasos.findIndex(o=>!o);if(j>=0&&PL.F-c.s<1.2&&!c.otadi&&!(c.men&&car()!==c.men)&&!(O?.qol&&nasos.filter(Boolean).length>=(O.pomp??1))){q.shift();c.p=j;c.st='bor';nasos[j]=c}}
// yangi kelganlar
if((kel-=dt)<0){kel=W.tur=='metan'?5+R()*7:9+R()*12;const n=q.length,ox=q.at(-1);if(n<Math.min(sigim(),O?.n??W.t.q[1])&&!(O?.yopiq)&&(!ox||ox.s>PL.bosh+9)&&!(car()&&D([p.x,p.z],nuq(PL.P[0],PL.bosh,{}))<12))q.push(qosh(PL.bosh,5))}
// o'yinchi piyoda yurib, oldi ochilib qolsa, orqadagi haydovchi aylanib o'tadi
if(men&&!men.st&&car()!==men.men){const j=q.indexOf(men);if(ochiq&&joy(j)-men.s>5){kutdi+=dt;if(kutdi>11){kutdi=0;const c=q[j+1];if(c&&!c.men){otsa(c,j);beep(330,330,330);say('Kutib o‘tirmadi: orqangdagi oldinga o‘tib ketdi!')}}}else kutdi=0}
for(const c of [...list])yur(c,dt,p);
// haydovchilar mashinasi yonida turadi
ros-=dt;const max=[3,5,7][level()],me2=[p.x,p.z];for(const c of [...list])if(c.od&&(c.jim<=0||D([c.x,c.z],me2)>34))odamOch(c);if(ros<0&&odam.length<max&&d<60){const c=list.filter(c=>!c.men&&!c.od&&c.jim>1.2&&(c.st!='ket')&&D([c.x,c.z],me2)<26&&D([c.x,c.z],me2)>(car()?0:1)).sort((a,b)=>D([a.x,a.z],me2)-D([b.x,b.z],me2))[0];if(c){ros=.25;const f=[Math.sin(c.yaw),Math.cos(c.yaw)],h=.7,x=c.x+f[1]*1.55+f[0]*h,z=c.z-f[0]*1.55+f[1]*h;c.od=man(x,z,c.k=='matiz'||c.k=='spark'?{f:1}:{f:0,hat:R()<.35?'doppi':''});c.od.yaw=c.yaw+PI*(R()<.5?.5:.8);c.od.yaw0=c.od.yaw;odam.push(c.od)}}
for(const m of odam){const e=Math.hypot(m.x-p.x,m.z-p.z);m.yaw=e<3.2?Math.atan2(p.x-m.x,p.z-m.z):m.yaw0;m.odat??=pick(['telefon','qol','gap','tur','yoq']);m.act=S.dlg&&e<3?'gap':null;pose(m,0,dt);lod(m,e<9?0:1)}
for(const c of list)if(!c.men)c.g.visible=Math.abs(c.x-p.x)+Math.abs(c.z-p.z)<340;
if(!S.job&&!S.dlg&&on&&gapT<0&&W&&!ochiq&&d<26&&!N.suhbat()){gapT=24;say('— '+pick(LUQMA))}},
// ---- erkin sayrdagi tugma va suhbatlar
tugma(){if(S.job||!erkin())return null;const c=car(),o=own();
if(c&&c===o&&bak.on()){if(!bak.v())return{t:'Yordam chaqirish (5 litr)',f:yordam};if(!men){if(W&&Math.abs(c.v)<7){const[a,b]=W.l(c.x,c.z);if(W.tur=='benzin'&&bak.tokli()&&Math.hypot(a-TOK[0],b-TOK[1])<7)return Math.abs(c.v)<1.5?{t:'Quvvatlash',f:()=>S.erkin(quvvatla)}:null;const zona=Math.abs(a)<30&&b>-19&&b<27||D([c.x,c.z],W.kir)<14;if(zona&&!nasos.some(n=>n?.band)&&!bak.tokli())return{t:'Navbatga turish',f:()=>N.qoshil()}}if(bak.v()<=15&&!wp())return{t:'Shaxobchani ko‘rsat',f:korsat}}}
if(yetdi&&(c===o||!c&&Math.hypot(o.x-me.x,o.z-me.z)<7))return{t:'Quydirish',f:()=>S.erkin(quydir)};
if(c&&men&&c===men.men)return{t:'Navbatdan chiqish',f:()=>N.chiq()};
const h=N.suhbat();if(h)return h===oldi()?{t:'Navbat so‘rash',f:()=>S.erkin(()=>N.janjal(S.kit,h))}:{t:'Haydovchi bilan gaplashish',f:()=>S.erkin(()=>jim()??S.kit.say('Navbatdagi haydovchi',men?pick(LUQMA):pick([...LUQMA,FEL[h.fel].g[0]]),['Sabr bering!']))};
return null},
matn(){if(!men)return'';if(yetdi)return'Kolonka oldidasan: «Quydirish»ni bos';if(men.st)return'Kolonkaga boryapsan';const n=q.indexOf(men);return car()===men.men?`Navbatda ${n+1}-chisan. ${n?'Mashinadan tushib, oldingdagi bilan gaplashsang bo‘ladi':ochiq?'Hozir navbating keladi':'Bosim chiqishini kutyapmiz'}`:joy(n)-men.s>5&&ochiq?'Navbat siljidi! Mashinangga o‘tir':`Navbatda ${n+1}-chisan. ${n?'Oldingdagi haydovchidan navbat so‘ra':'Mashinangga o‘tir, navbating keldi'}`}};
const korsat=()=>{const[w,d]=eng([me.x,me.z],w=>!bak.tokli()||w.tur=='benzin');bak.yol({t:w.n,go:w.kir});say(`Ko‘k ustun: ${w.n}`)};
const yordam=()=>S.erkin(async()=>{const bor=pul()>=20000,i=await S.kit.say('Yordam xizmati',bor?'Yo‘lda qoldingmi? Besh litr yoqilg‘i olib boramiz, 20 000 so‘m.':'Puling ham yo‘qmi? Mayli, yo‘l-yo‘lakay ozgina quyib ketamiz.',[bor?'Olib kelinglar':'Rahmat, aka!','Kerak emas']);if(i)return;if(bor)tola(-20000);await S.kit.fade('Yordam yetib keldi',()=>bak.quy(bak.tokli()?'tok':'b92',bor?25:12));beep(420,560,700)});
async function quydir(){jim();const t=W.tur,k=S.kit,b=bak.v(),kam=100-b;if(kam<2){await k.say('Operator','Bakingiz to‘la-ku! Joyni bo‘shating, navbat kutyapti.',['Xo‘p']);return N.boshat()}
let y=t=='benzin'?'b92':t;if(t=='benzin')y=['b92','b95'][await k.say('Operator','Assalomu alaykum! Qaysi biridan quyamiz? 95 da mashina kuchliroq yuradi.',['AI-92','AI-95'])];const f=YOQ[y],to=Math.max(1000,Math.round(f.narx*kam/100/1000)*1000),L=[],P=[];if(pul()>=to){L.push(`To‘la · ${som(to)}`);P.push([to,100])}for(const n of[10000,20000,40000])if(n<to&&pul()>=n&&L.length<4){L.push(som(n)+'lik');P.push([n,b+n/f.narx*100])}L.push('Quydirmayman');
const i=await k.say('Operator',`Bakda ${Math.round(b)} foiz bor. Qancha quyay?`,L);if(!P[i])return N.boshat();if(!men||!yetdi)return;if(await k.say('Operator',t=='benzin'?'Dvigatelni o‘chiring, chekmang.':'Hamma mashinadan tushsin, dvigatel o‘chsin. Shlangni ulayapman.',['O‘chirdim','Vaqtim yo‘q, quyavering']))await k.say('Operator','Qoida hammaga bir xil, birodar. O‘chirmasangiz quymayman.',['Uzr, o‘chirdim']);
await k.pass(t=='metan'?6:3,t=='metan'?'Bosim ko‘tarilyapti: 200 bar…':'Quyilyapti…');tola(-P[i][0]);bak.quy(y,P[i][1]-b);beep(520,700,880);N.boshat();say(`${f.n}: bakda ${Math.round(bak.v())}%. ${f.kuch>1?`Kuch +${Math.round((f.kuch-1)*100)}%`:'Oq yo‘l!'}`)}
async function quvvatla(){const k=S.kit,b=bak.v(),n=Math.round(YOQ.tok.narx*(100-b)/100/1000)*1000;if(b>97)return void await k.say('Quvvatlagich','Batareya to‘la.',['Yaxshi']);if(pul()<n)return void await k.say('Quvvatlagich',`To‘la quvvatlash ${som(n)}. Puling yetmaydi.`,['Tushunarli']);if(await k.say('Quvvatlagich',`Batareyada ${Math.round(b)} foiz. To‘la quvvatlash: ${som(n)}. Bu yerda navbat yo‘q!`,['Ulayman','Keyinroq']))return;await k.fade('Quvvatlanyapti…',()=>bak.quy('tok',100));tola(-n);beep(520,700,880)}
return N}
// ---- yoqilg'i baki: faqat erkin sayrda, o'z mashinangda sarflanadi. Ish va missiyalarda yoqilg'i hisoblanmaydi
export function makeBak({PR,own,car,erkin,say,beep,el,saqla,yol}){let px,pz,sak=0,ogoh=0;const B={
get b(){return PR.bak??={k:'b92',v:70}},v:()=>B.b.v,tokli:()=>TOKLI.has(own().skin?.k),on:()=>car()===own()&&!own().skin?.slot&&own().skin?.k!='ot'&&erkin(),
tur(){const k=B.b.k;return B.tokli()?'tok':k=='tok'?'b92':k},kuch(c){if(c!==own()||!B.on())return 1;return B.b.v<=0?0:YOQ[B.tur()].kuch},
quy(k,n){PR.bak={k,v:Math.round(cl(B.b.v+n,0,100)*10)/10};ogoh=0;saqla()},yol,
tick(dt){const c=car(),on=B.on();el.hidden=!on;if(!on){px=undefined;return}if(px!==undefined){const d=Math.hypot(c.x-px,c.z-pz);if(d<4&&B.b.v>0&&Math.abs(c.v)>.3){PR.bak={k:B.b.k,v:Math.max(0,B.b.v-d/YOQ[B.tur()].m)};sak+=d;if(sak>400){sak=0;saqla()}}}px=c.x;pz=c.z;const v=B.b.v;if(v<=15&&ogoh<1){ogoh=1;say('Yoqilg‘i oz qoldi: shaxobchaga bor');beep(330,260)}if(v<=0&&ogoh<2){ogoh=2;say('Yoqilg‘i tugadi! Mashina zo‘rg‘a sudralyapti');beep(260,200,150)}
el.firstElementChild.textContent=YOQ[B.tur()].n;const i=el.lastElementChild.firstElementChild;i.style.width=v+'%';i.style.background=v<=15?'#ff5a4a':v<40?'#ffc23a':'#7be07b'}};return B}
