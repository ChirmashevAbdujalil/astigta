// Erkin sayr: ko'chadagi istalgan mashinani minish va YPX quvg'ini.
// Yulduz (1–5): mashina olib qochish, odam yoki patrulni urish, patrul oldida tez haydash. Ekipajlar yo'l grafigi bo'ylab quvadi, yaqinda to'g'ri yuradi.
// Qutulish: ko'zdan yo'qolib, sanoq tugaguncha berkinish, boshqa mashinaga o'tish, binoga kirish yoki ishxona garajida rangni almashtirish.
import {city} from './city.js';
import {TURGAN} from './hovli.js';
import {yarim,kata} from './mashina.js';
import {JOYLAR,joyi,ichidami} from './garaj.js';
import {FORMA} from './ypx.js';
const PI=Math.PI,R=Math.random,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),pick=a=>a[R()*a.length|0],D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),bur=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
// onlayn: olib ketilgan mashinaning turi va rangi bitta songa joylanadi (100 + tur*8 + rang)
const TUR=['damas','cobalt','matiz','onix','bus','tracker','nexia','gentra','song','labo','malibu','captiva','chazor','spark','nexia3','equinox','isuzu','chayqa','sonet','yuan','yuk','furgon'],RANG=[0xf4f5f3,0x16181d,0x8b8f94,0x9a2033,0x24466f,0xf2c21b,0x62c91f,0x7fae3a];
const eng=c=>{let b=0,d=1e9;RANG.forEach((q,i)=>{const e=Math.hypot((q>>16)-(c>>16),(q>>8&255)-(c>>8&255),(q&255)-(c&255));if(e<d){d=e;b=i}});return b};
export const kod=c=>100+Math.max(0,TUR.indexOf(c.k))*8+eng(c.c),koddan=n=>({k:TUR[n-100>>3]??'cobalt',c:RANG[n-100&7]});
const HAYDOVCHI=['Hoy! Mashinam!','To‘xta! Kredit hali yopilmagan-ku!','Voy-dod, mashinamni olib ketdi!','Uka, hazillashma, bolani bog‘chadan olishim kerak!','YPXga qo‘ng‘iroq qilaman hozir!','Ehtiyot bo‘l, tormozi yaxshi ushlamaydi!'];
export function makeQuvgin({body,scrap,tun,man,drop,pose,lod,push,say,beep,S,me,cars,TR,NV,car,minish,tushish,damas,sayr,level,pul,tola,esda,tezlik,uzoq,joyla,ovoz,yol,som,el,vq,usta}){
const N0=cars.length,list=[],odam=[];let yul=0,iz=0,vaqt=0,eng5=0,ush=0,band=false,oxir=null,kut=0,xabar=null,to=0,rt=0,sov=0,ur=0,avval=null,ket=0,ogoh=0,ton=8,sir=null,yoldan=0;/* yoldan — ekipaj hali yetib kelmagan soniyalar */
const kerak=()=>8+yul*4,kordi=()=>yul>0&&iz<.6;
// ---- olsa bo'ladigan mashinalar: qatnovda, kampus ko'chasida, hovlida turgan, shaxobcha navbatidagi
const near=()=>{if(car()||!sayr()||S.dlg||me.kp)return null;let b=null,d=4.4;const q=(t,c,k)=>{if(Math.abs(c.x-me.x)>12||Math.abs(c.z-me.z)>12)return;const e=uzoq({...c,k,skin:null},me)-(t=='yur'&&Math.abs(c.v)>1?1:0);if(e<d){d=e;b={t,c,k,x:c.x,z:c.z,g:c.g,olish:1}}};
for(const c of TR.list)if(c.g.visible&&!c.kp&&Math.abs(c.v)<9)q('yur',c,c.k);for(const c of cars)if(c.lane&&c.g.visible)q('lane',c,c.k);for(const c of NV.list)if(!c.men&&c.g.visible)q('navbat',c,c.k);
for(let i=TURGAN.length;i--;){const c=TURGAN[i];if(!c.g.parent){TURGAN.splice(i,1);continue}if(c.g.visible)q('hovli',c,c.k)}return b};
const yulduz=(n,gap)=>{if(!sayr()&&!band)return;const o=yul;yul=Math.min(5,yul+n);if(yul>o||!o){iz=0;const p=car()??me;oxir={x:p.x,z:p.z};kut=o?kut:.5;eng5=Math.max(eng5,yul);say(gap??`YPX seni qidiryapti: ${'★'.repeat(yul)}`);beep(900,600,900,600);if(!o){vaqt=0;yoldan=25;const c=TR.list.find(c=>c.ypx&&c.g.visible&&D(c,p)<130);if(c){list.push(ekipaj('cobalt',c.x,c.z,c.yaw));c.r=undefined;c.z=9e5;c.g.visible=false}}}};
// mashina o'yinchiniki bo'ladi: cars ro'yxatiga qo'shiladi, tashlab ketilsa, uzoqda yo'qoladi
const oz=(c,k,rang,o)=>{if(!c.g?.isObject3D)throw Error('mashina');const q={k,c:rang,g:c.g,h:c.h,x:c.x,z:c.z,y:c.y,kp:c.kp,yaw:c.yaw,v:Math.min(3,Math.abs(c.v||0)),max:tezlik(k),big:kata(k),xiz:c.ypx,ogr:1,...o};q.home=[q.x,q.z,q.yaw];cars.push(q);return q};
const chiqdi=(c,xotin)=>{const f=[Math.sin(c.yaw),Math.cos(c.yaw)],m=man(c.x+f[1]*2,c.z-f[0]*2,xotin?{f:1}:{f:0,hat:R()<.3?'doppi':''});push(m,.35);const a=Math.atan2(m.x-me.x,m.z-me.z);m.yaw=a+(R()-.5);odam.push({m,t:0,v:5.4,qor:R()<.3});return m};
async function ol(o){const c=o.c;if(band)return;if(o.t!='hovli'&&!c.qulf&&R()<.16){c.qulf=1;c.wait=0;beep(260,190);return say('Haydovchi eshikni qulflab oldi! Yana bir urin')}
let q;const guvoh=TR.list.some(a=>a.ypx&&a!==c&&a.g.visible&&D(a,me)<60);
if(o.t=='yur'){TR.ol(c);q=oz(c,c.k,c.c)}else if(o.t=='lane'){q=c;c.lane0=c.lane;c.lane=undefined;c.max0=c.max;c.max=tezlik(c.k)}else if(o.t=='navbat'){q=oz(c,c.k,c.c);NV.ol(c)}
else{c.g.visible=false;c.dev.x=1e9;const[g,h]=body(c.k,c.c);tun(g);q=oz({g,h,x:c.x,z:c.z,yaw:c.yaw},c.k,c.c)}
if(o.t!='hovli'){chiqdi(q,q.k=='matiz'||q.k=='spark');say(`— ${pick(HAYDOVCHI)}`)}
almashdi(q);minish(q);beep(180,240);esda('qm',(esda('qm')||0)+1);const ob=vq().ob();if(o.t!='hovli')vq().oz(-7);
if(c.ypx)yulduz(2,'Patrul mashinasini olib qochding! ★★');else if(guvoh)yulduz(1,'Patrulning ko‘z oldida-ya! YPX quvyapti ★');
else if(o.t=='hovli'){if(R()<(ob>=125?.3:.5)){vq().oz(-3);xabar={t:3,n:1,s:'Signalizatsiya YPXga xabar berdi ★'};say('Signalizatsiya ishlab ketdi!');beep(1100,0.01,1100,0.01,1100,0.01,1100)}else say('Jimgina olib chiqding. Hech kim sezmadi')}
else xabar={t:yul?1.5:4.5*(ob>=125?1.8:ob<60?.5:1),n:ob<40?2:1,s:yul?null:'Haydovchi YPXga xabar berdi ★'}}
// ko'rinmay turib boshqa mashinaga o'tilsa, izlash ikki baravar tezlashadi
const almashdi=q=>{if(yul&&avval&&avval!==q&&!kordi()){iz+=kerak()*.5;say('Mashinani almashtirding: YPX chalg‘idi')}avval=q};
// ---- ekipaj
const ekipaj=(k,x,z,yaw,o)=>{const[g,h]=body(k,0xf4f5f3,{ypx:1});tun(g);const u={k,c:0xf4f5f3,g,h,x,z,yaw,v:0,qv:1,chaqna:true,L:null,i:1,rt:0,st:0,rev:0,kr:0,ko:false,...o};g.position.set(x,.02,z);g.rotation.y=yaw-PI/2;return u};
const yop=u=>{const i=list.indexOf(u);if(i>=0)list.splice(i,1);if(u.od){drop(u.od);u.od=null}scrap(u.g)};
const ok=r=>r.k>2&&r.k<=8&&!r.kop;
const chaqir=p=>{const q=city.random(p,105,185,ok);if(!q)return;const s=Math.min(q.r.w*.5,2.4),yaw=Math.atan2(q.dx,q.dz),x=q.x-q.dz*s,z=q.z+q.dx*s;if(D({x,z},p)<85||list.some(u=>D(u,{x,z})<9))return;list.push(ekipaj(yul<3?'cobalt':R()<.5?'tracker':'malibu',x,z,yaw))};
// to'siq: 3 yulduzdan boshlab oldinda ikki mashina ko'ndalang turadi, orasidan o'tsa bo'ladi
const tosiq=(p,c)=>{const q=city.road(p.x+Math.sin(c.yaw)*165,p.z+Math.cos(c.yaw)*165,r=>r.k>3&&r.k<=8&&!r.kop&&r.w>3,1);if(!q||q.d>40||D(q,p)<110)return;const yaw=Math.atan2(q.dx,q.dz)+PI/2,o=Math.max(3.6,q.r.w*.62);for(const s of[-1,1])list.push(ekipaj('cobalt',q.x-q.dz*o*s,q.z+q.dx*o*s,yaw,{tosiq:1}));say('Oldinda YPX to‘sig‘i!')};
const ochiq=(a,b)=>{const d=D(a,b),n=Math.ceil(d/3);for(let i=1;i<n;i++)if(city.solid(a.x+(b.x-a.x)*i/n,1.1,a.z+(b.z-a.z)*i/n))return false;return true};
const haydov=(u,p,pv,dt)=>{const d=D(u,p);if((u.kr-=dt)<0){u.kr=.35;u.ko=d<48&&ochiq(u,p)}
let q=[p.x,p.z],bur2=0;const nishon=kordi()?p:u.qid&&D(u,u.qid)>14?u.qid:u.qid=(()=>{const r=city.random(oxir??p,15,90,ok);return r?{x:r.x,z:r.z}:oxir??p})();
if(!kordi())q=[nishon.x,nishon.z];else u.qid=null;
if(kordi()&&u.ko)u.L=null;else if((u.rt-=dt)<0&&rt<=0){rt=.22;u.rt=1.5+R()*.6;u.L=city.route([u.x,u.z],q);u.i=1}
if(u.L){const P=u.L,ora=la=>{let b=1,bk=0,bd=1e9;for(let i=1;i<P.length;i++){const X=P[i][0]-P[i-1][0],Z=P[i][1]-P[i-1][1],k=cl(((u.x-P[i-1][0])*X+(u.z-P[i-1][1])*Z)/(X*X+Z*Z||1),0,1),h=Math.hypot(P[i-1][0]+X*k-u.x,P[i-1][1]+Z*k-u.z);if(h<bd-.01){bd=h;b=i;bk=k}}let a=[P[b-1][0]+(P[b][0]-P[b-1][0])*bk,P[b-1][1]+(P[b][1]-P[b-1][1])*bk];for(let i=b;i<P.length;i++){const s=Math.hypot(P[i][0]-a[0],P[i][1]-a[1]);if(s>la){const k=la/s;return[a[0]+(P[i][0]-a[0])*k,a[1]+(P[i][1]-a[1])*k]}la-=s;a=P[i]}return P.at(-1)};
q=ora(6+Math.abs(u.v)*.5);const w=ora(12+Math.abs(u.v)*1.25);bur2=Math.abs(bur(Math.atan2(w[0]-q[0],w[1]-q[1]),u.yaw))}
const e=bur(Math.atan2(q[0]-u.x,q[1]-u.z),u.yaw),a=Math.max(Math.abs(e),bur2*.8);let max=(yul<3?18:21)+yul*1.5+(d>90?5:0);max=a>1?5:a>.55?8.5:a>.28?14:max;if(kordi()&&d<14)max=Math.min(max,Math.max(d<7?0:5,Math.abs(pv)+(d>7?4:1)));if(!kordi())max=Math.min(max,13);
if(u.rev>0){u.rev-=dt;u.v+=cl(-5-u.v,-12*dt,12*dt);u.yaw-=Math.sign(e)*1.1*dt}else{u.v+=cl(max-u.v,-17*dt,8*dt);u.yaw+=cl(e*3,-2.1,2.1)*Math.min(1,Math.abs(u.v)/5)*dt;const ax=u.ax??u.x,az=u.az??u.z;if((u.at=(u.at??0)+dt)>.5){u.st=max>3&&Math.hypot(u.x-ax,u.z-az)<.7?u.st+u.at:0;u.ax=u.x;u.az=u.z;u.at=0;if(u.st>1.4){u.st=0;u.rev=1.1;u.rt=0;u.qot=(u.qot??0)+1}}}
u.x+=Math.sin(u.yaw)*u.v*dt;u.z+=Math.cos(u.yaw)*u.v*dt;if(push(u,1.15))u.v*=.93**(dt*60);
const c=car();for(const o of[...list,...TR.list,...cars])if(o!==u&&o.g.visible&&Math.abs(o.x-u.x)<4&&Math.abs(o.z-u.z)<4){const l=D(u,o)||1,m=o===c?2.8:2.6;if(l<m){u.x+=(u.x-o.x)/l*(m-l);u.z+=(u.z-o.z)/l*(m-l);u.v*=.9;if(o.r)o.v=0}}};
// piyoda qochilsa, inspektor ham mashinadan tushib yuguradi
const piyoda=(u,p,dt)=>{if(!u.od){const f=[Math.sin(u.yaw),Math.cos(u.yaw)];u.od=man(u.x+f[1]*1.9,u.z-f[0]*1.9,{f:0,...FORMA,uni:'koylak'});push(u.od,.35);beep(500,700)}u.v*=.8;const m=u.od,d=D(m,p),a=Math.atan2(p.x-m.x,p.z-m.z),v=kordi()?d<1.2?0:6.1:0;m.yaw+=bur(a,m.yaw)*(1-Math.exp(-dt*9));m.x+=Math.sin(m.yaw)*v*dt;m.z+=Math.cos(m.yaw)*v*dt;push(m,.35);pose(m,v,dt);lod(m,d<11?0:1);m.g.visible=d<120;return d};
const ovozi=d=>{const v=d<150&&yul?.03*(1-d/150):0;try{if(!sir&&v>0){const a=ovoz(),o=a.createOscillator(),g=a.createGain();o.type='triangle';g.gain.value=0;o.connect(g).connect(a.destination);o.start();sir={o,g,a}}if(sir){sir.o.frequency.value=820+320*Math.sin(to*3.4);sir.g.gain.value=document.hidden?0:v;if(!yul){sir.o.stop();sir=null}}}catch{sir=null}};
document.addEventListener('visibilitychange',()=>{if(sir)sir.g.gain.value=0});
// ---- qo'lga tushish
let yarmi0=1;async function qol(){if(band)return;band=true;ush=0;const n=yul,c=car(),ogr=!!(c?.ogr||c?.lane0);if(c)c.v=0;for(const u of list)u.v=0;beep(330,260,200);
try{await S.erkin(async()=>{const K=S.kit,narx=Math.round(Math.min(pul(),25000*n+(ogr?15000:0))*yarmi0/1000)*1000,yarmi=Math.round(narx/2000)*1000,L=[`Jarimani to‘layman · ${som(narx)}`];if(ogr)L.push(`Uzr so‘rab, egasiga qaytaraman · ${som(yarmi)}`);L.push('Yulqinib qochaman!');
let i=await K.say('YPX inspektori',pick([`To‘xta! Quvlashib charchatding-ku, birodar. ${'★'.repeat(n)} uchun javob beradigan payt keldi.`,'Hujjatlarni ko‘raylik. Yo‘qmi? O‘zim ham shunday deb o‘ylovdim.','Yaxshi haydar ekansan. Shu mahoratni qidiruvga emas, bizga ishga kelib ko‘rsatsang bo‘lardi.']),L);
if(i==L.length-1){const k=await K.timing('Yulqinib chiqish','Inspektor chalg‘igan zahoti bos!','Qoch',3,1.3);if(k>1){qutul=true;return}await K.say('YPX inspektori','Qayoqqa? Endi jarimaga qo‘shimcha ham yozamiz.',['Uzr…']);i=0;tola(-Math.min(pul(),10000))}
const b=i==1&&ogr;if(b)vq().oz(4);tola(-(b?yarmi:narx));await K.fade('YPX bo‘limi',()=>{const c=car();if(c)tushish();if(c?.ogr)olib(c);else if(c?.lane0)qayt(c);const w=joyi('ypx');joyla(w.w(-4,24),w.w(3,24),w.yaw)});say(b?'Egasi mashinasini qaytib oldi. Rahmat ham dedi':'Bo‘shading. Mashinang YPX bo‘limi oldida')})}
finally{band=false;yarmi0=1;if(qutul){qutul=false;for(const u of list){u.rev=2.6;if(u.od){drop(u.od);u.od=null}}ush=-4;yulduz(1,'Yulqinib chiqding! Yugur!')}else tozala()}}let qutul=false;
const olib=c=>{const i=cars.indexOf(c);if(i>=N0)cars.splice(i,1);if(avval===c)avval=null;scrap(c.g)},qayt=c=>{c.lane=c.lane0;c.lane0=0;c.max=c.max0;[c.x,c.z,c.yaw]=c.home;c.v=0};
// yulduzlar o'chadi. hammasi — olib ketilgan mashinalar ham yo'qoladi (missiya yoki yangi o'yin boshlanganda)
const tozala=hammasi=>{yul=iz=ush=vaqt=eng5=0;xabar=null;oxir=null;for(const u of [...list])yop(u);if(hammasi){for(const o of odam.splice(0))drop(o.m);for(const c of [...cars])if(c!==car()){if(c.ogr)olib(c);else if(c.lane0)qayt(c)}}ovozi(1e9);korsat()};
const korsat=()=>{el.hidden=!yul;if(!yul)return;const k=kordi(),s='★'.repeat(yul)+'☆'.repeat(5-yul);if(el.firstElementChild.textContent!=s)el.firstElementChild.textContent=s;const g=k?ush>.3?'Qo‘lga tushyapsan!':yoldan>0?'YPX yo‘lda':'YPX quvyapti':`Berkinib tur: ${Math.max(0,Math.ceil(kerak()-iz))} s`;if(el.lastElementChild.textContent!=g)el.lastElementChild.textContent=g;el.classList.toggle('k',k)};
const Q={taslim(){if(yul){yarmi0=.5;qol()}},yoq(c){if(car()===c)tushish();if(c.ogr)olib(c);else if(c.lane0)qayt(c)},list,near,ol,tozala,yulduz,almashdi,get yul(){return yul},get iz(){return iz},kordi,odam,
// odam urish va patrulga urilish
urdi(v){if(!sayr())return;if(Math.abs(v)>7&&to-ur>6){ur=to;vq().oz(-6);yulduz(1,`Odamga urilding! YPX quvyapti ${'★'.repeat(Math.min(5,yul+1))}`)}},
urildi(v){if(yul&&Math.abs(v)>12&&to-ur>14){ur=to;yulduz(1,`Patrulga urilding: ${'★'.repeat(Math.min(5,yul+1))}`)}},
// binoga kirildi
bino(){if(!yul)return;if(!kordi()||yoldan>0){qutuldi('Binoda berkinding, YPX o‘tib ketdi');return}say('Eshik oldida YPX turibdi: ko‘rib qolishdi')},
tugma(){if(!yul||S.dlg||band)return null;const c=car(),w=c&&JOYLAR.find(w=>w.id!='ypx'&&Math.abs(w.x-c.x)<30&&ichidami(w,c.x,c.z));if(w)return{t:'Rangini almashtirish · 40 000',f:()=>boya(c)};return yol.bor()?null:{t:'Yashirin garajni ko‘rsat',f(){const p=car()??me,w=JOYLAR.filter(w=>w.id!='ypx').sort((a,b)=>D(a,p)-D(b,p))[0];yol({t:'Yashirin garaj: '+w.n,go:w.darvoza});say(`Ko‘k ustun: ${w.n}. Hovlisiga kirib, rangni almashtir`)}}},
matn:()=>!yul?'':kordi()?me.g.visible?'Yaqin mashinaga o‘tir yoki binoga kir!':'Ko‘chalarga burilib, ko‘zdan yo‘qol. To‘xtasang, ushlaydi':'Seni ko‘rishmayapti. Uzoqroqda tur, mashinani almashtir yoki binoga kir',
tick(dt,p){to+=dt;rt-=dt;
for(let i=odam.length;i--;){const o=odam[i],m=o.m;o.t+=dt;const yug=o.t<(o.qor?2:3.2),v=yug?o.v:0;if(yug&&o.qor)m.yaw+=bur(Math.atan2(p.x-m.x,p.z-m.z),m.yaw)*Math.min(1,dt*8);m.x+=Math.sin(m.yaw)*v*dt;m.z+=Math.cos(m.yaw)*v*dt;push(m,.35);if(!yug)m.odat='telefon';pose(m,v,dt);const d=D(m,p);lod(m,d<12?0:1);if(o.t>25||d>130){drop(m);odam.splice(i,1)}}
for(let i=cars.length;i-->0;){const c=cars[i];if(c===car()||!c.ogr&&!c.lane0)continue;if(D(c,p)>(c.ogr?230:175)){if(c.ogr)olib(c);else qayt(c)}}
if(!sayr()){if(!band&&(yul||list.length||xabar))tozala();return}
if(band||S.dlg){for(const u of list)u.v=0;ovozi(1e9);return}
const c=car(),pv=c?.v??0;if(xabar&&(xabar.t-=dt)<0){const x=xabar;xabar=null;yulduz(x.n,x.s??undefined)}
// ruxsatsiz tonirovka
if(!yul&&c?.skin?.tn?.t&&!esda('tnr')&&(ton-=dt)<0){ton=2;if(TR.list.some(a=>a.ypx&&a.g.visible&&D(a,c)<22)){ton=180;tola(-30000);say('YPX: tonirovkaga ruxsatnoma yo‘q! Jarima 30 000');beep(900,600,900,600)}}
// patrul yonida tez haydash
if(!yul&&c&&Math.abs(pv)>21&&!c.skin?.slot){if((ogoh-=dt)<0){const a=TR.list.find(a=>a.ypx&&a.g.visible&&D(a,c)<38);if(a){ogoh=20;yulduz(1,`Patrul radari: ${Math.round(Math.abs(pv)*3.6)} km/soat! To‘xta yoki qoch ★`)}}}
if(!yul){for(const u of [...list]){u.chaqna=false;if(D(u,p)>110||(u.ke=(u.ke??0)+dt)>25)yop(u);else haydov(u,p,0,dt)}ovozi(1e9);joylar();return korsat()}
vaqt+=dt;let kor=false,yaq=1e9,ushl=false;
for(const u of [...list]){const d=D(u,p);yaq=Math.min(yaq,d);if(u.tosiq){if((u.kr-=dt)<0){u.kr=.4;u.ko=d<60&&ochiq(u,p)}if(d<9)u.tegdi=1;if(d>(u.tegdi?26:260)||u.t0&&to-u.t0>30){u.tosiq=0;u.rt=0}u.t0??=to;if(d<60&&u.ko)kor=true;continue}
if(d>300){yop(u);continue}
const pi=!c&&me.g.visible&&(u.od?D(u.od,p)<60&&d<75:d<17&&u.ko);if(pi){const e=piyoda(u,p,dt);if(e<70)kor=true;if(e<1.6)ushl=true}else{if(u.od){drop(u.od);u.od=null}haydov(u,p,pv,dt);if(d<48?u.ko||d<14:d<95&&kordi()&&ochiq(u,p))kor=true;if(c&&d<5.6&&Math.abs(pv)<1.7)ushl=true;if(u.qot>3&&d>45)yop(u)}}
if(kor)yoldan=0;else if(yoldan>0){yoldan-=dt;oxir={x:p.x,z:p.z}}
if(kor){if(iz>=.6)say('YPX seni ko‘rib qoldi!');iz=0;oxir={x:p.x,z:p.z}}else if(yoldan<=0)iz+=dt;
if(ushl&&ush>=0)ush+=dt;else ush=ush<0?Math.min(0,ush+dt):Math.max(0,ush-dt*1.5);if(ush>(c?2.1:.7)){korsat();qol();return}
if(iz>kerak())return qutuldi('YPX izingni yo‘qotdi');
kut-=dt;const n=list.filter(u=>!u.tosiq).length,maxn=Math.min([2,3,4][level()],yul<2?1:yul<3?2:yul<4?3:4);if(kut<0){kut=1.2;if(n<maxn&&iz<4)chaqir(kordi()?p:oxir??p)}
if(yul>2&&c&&Math.abs(pv)>9&&kordi()&&(sov-=dt)<0){sov=22;tosiq(p,c)}
joylar();ovozi(yaq);korsat()}};
const joylar=()=>{for(const u of list){u.g.visible=true;u.g.position.set(u.x,.02+(u.y||0),u.z);u.g.rotation.set(0,u.yaw-PI/2,0)}};
const qutuldi=s=>{const n=eng5,t=Math.round(vaqt),r=esda('qv')||0,x=Math.min(n*15000,Math.floor(t/5)*2000);esda('qq',(esda('qq')||0)+1);if(t>r)esda('qv',t);tola(x);say(`${s}! ${t} soniya qochding${t>r&&r?' — yangi rekord':''}.${x?` +${som(x)}`:''}`);beep(520,700,880,1100);yul=iz=ush=eng5=0;xabar=null;for(const u of [...list])if(u.tosiq)yop(u);korsat()};
async function boya(c){if(kordi()&&yoldan<=0)return say('Avval izingni yo‘qot: ko‘rib turishibdi');if(pul()<40000)return say('Pul yetmaydi: 40 000 so‘m kerak');band=true;c.v=0;try{await S.erkin(()=>S.kit.fade('Rang almashtirilyapti…',()=>{if(c.ogr){const y=pick(RANG.filter(r=>r!=c.c)),g=c.g;[c.g,c.h]=body(c.k,y,c.xiz?{ypx:1}:{});c.c=y;tun(c.g);c.g.position.copy(g.position);scrap(g)}}))}finally{band=false}if(yul){tola(-40000);qutuldi('Mashina tanib bo‘lmas holga keldi')}}
return Q}
