// Yoqilg'i shaxobchalari: metan, propan gaz va benzin (elektromobil quvvatlagichi bilan). Joyi, binosi va navbat yo'lagi.
// Navbatning o'zi — navbat.js da, missiyalari — quyish.js da. Yettitasi xaritadagi haqiqiy shaxobchalar yonida, qolganlari yo'l bo'yidagi
// bo'sh joylarga qo'yilgan; nomlari umumiy (brend yo'q). Yangi shaxobcha: SHOX ga bitta qator (x, z — maydon markazi, yaw — ko'chaga qaragan tomoni).
const PI=Math.PI;
export const TUR={
metan:{n:'Metan',r:0x1f6fb5,css:'#1f6fb5',y:[['METAN',3300]],q:[8,12],t:12,izoh:'arzon, lekin navbati uzun'},
gaz:{n:'Propan gaz',r:0xd8761a,css:'#d8761a',y:[['PROPAN',6200]],q:[4,7],t:10,izoh:'o‘rtacha narx, o‘rtacha navbat'},
benzin:{n:'Benzin',r:0x1f8a4a,css:'#1f8a4a',y:[['AI-92',12500],['AI-95',14500]],q:[2,5],t:9,izoh:'qimmat, lekin mashina kuchli yuradi'}};
const S=(id,tur,joy,tum,x,z,yaw)=>({id,tur,joy,tum,x,z,yaw});
export const SHOX=[
S('m_dalvarzin','metan','Dalvarzin','Oltinko‘l tumani',-1443.4,4816.9,-2.1349),S('m_yassaviy','metan','Ahmad Yassaviy','Andijon tumani',3786.2,-2954,-2.5122),S('m_obod','metan','Obod mahallasi','Andijon shahri',-2856.7,-779.4,-.7453),
S('m_izboskan','metan','Izboskan','Paxtaobod tumani',-21154.9,-20412.9,2.1191),S('m_poytug','metan','Poytug‘','Izboskan tumani',-13938.1,-4237.5,.1135),S('m_asaka','metan','Asaka','Asaka tumani',2150.1,14178.3,1.5985),S('m_marhamat','metan','Marhamat','Marhamat tumani',20884.4,18508.2,-1.2034),
S('m_boston','metan','Bo‘ston','Bo‘ston tumani',-14012.1,31249.6,2.5428),S('m_ulugnor','metan','Ulug‘nor','Ulug‘nor tumani',-32536.8,43155.9,2.2364),S('m_baliqchi','metan','Baliqchi','Baliqchi tumani',-36980.6,22806.6,-.3111),S('m_oltinkol','metan','Oltinko‘l','Oltinko‘l tumani',-11106.8,9085.6,2.8793),
S('m_paxtaobod','metan','Paxtaobod','Paxtaobod tumani',-4124.8,-22879.7,-.2958),S('m_kuyganyor','metan','Kuyganyor','Andijon tumani',-9229.8,-5982.1,2.3226),S('m_shahrixon','metan','Shahrixon','Shahrixon tumani',-9092.5,23004,-.5009),S('m_buloqboshi','metan','Buloqboshi','Buloqboshi tumani',20636,2620.7,-.9781),
S('m_xojaobod','metan','Xo‘jaobod','Xo‘jaobod tumani',21166,-8157.5,-2.624),S('m_xonobod','metan','Xonobod','Xonobod shahri',35038,-41899.8,.6732),S('m_qorgontepa','metan','Qo‘rg‘ontepa','Qo‘rg‘ontepa tumani',25425.6,-23060.3,-2.6402),S('m_jalaquduq','metan','Jalaquduq','Jalaquduq tumani',20536,-14203.8,1.2482),
S('b_osh','benzin','O‘sh ko‘chasi','Andijon shahri',3830.6,-1550.6,-2.8015),S('b_halqa','benzin','Halqa yo‘li','Andijon tumani',6163.4,2826.7,.6201),S('b_chinobod','benzin','Chinobod ko‘chasi','Oltinko‘l tumani',330.4,3099.5,.555),S('b_nayman','benzin','Nayman ko‘chasi','Andijon shahri',-1705.3,-2924.5,-.837),
S('b_poytug','benzin','Poytug‘','Izboskan tumani',-15911.3,-3715.7,.0849),S('b_asaka','benzin','Asaka','Asaka tumani',3700,17355.2,-2.1336),S('b_marhamat','benzin','Marhamat','Marhamat tumani',22556.4,21562.6,2.3489),S('b_boston','benzin','Bo‘ston','Bo‘ston tumani',-17454.1,30575.3,2.7904),
S('b_ulugnor','benzin','Ulug‘nor','Ulug‘nor tumani',-33529,41818.1,-.9043),S('b_baliqchi','benzin','Oqqo‘rg‘on','Baliqchi tumani',-36589.3,17810.2,-2.7313),S('b_oltinkol','benzin','Oltinko‘l','Oltinko‘l tumani',-12969.8,8047.5,-1.0591),S('b_paxtaobod','benzin','Paxtaobod','Paxtaobod tumani',-1788.1,-20713.9,2.6545),
S('b_zavroq','benzin','Zavroq','Andijon tumani',9830.7,-2160.7,1.5138),S('b_shahrixon','benzin','Shahrixon','Shahrixon tumani',-12971.1,22480.8,.149),S('b_buloqboshi','benzin','Buloqboshi','Buloqboshi tumani',20072.5,-7.1,2.5232),S('b_xojaobod','benzin','Xo‘jaobod','Xo‘jaobod tumani',20866.6,-8045.5,.5176),
S('b_xonobod','benzin','Xonobod','Xonobod shahri',35910,-42547.7,.3999),S('b_qorgontepa','benzin','Qo‘rg‘ontepa','Qo‘rg‘ontepa tumani',27498.7,-21165.1,2.5959),S('b_jalaquduq','benzin','Jalaquduq','Jalaquduq tumani',21322.1,-14706.9,-3.0354),
S('g_halqa','gaz','Halqa yo‘li','Oltinko‘l tumani',-4552.3,2397.6,2.3886),S('g_ashurov','gaz','Ergash Ashurov ko‘chasi','Andijon shahri',2408.7,-898,1.3793),S('g_asaka','gaz','Arg‘in','Asaka tumani',-6.6,17702.9,.4744),
S('g_boston','gaz','Bo‘ston','Bo‘ston tumani',-17347.2,33014.4,.9997),S('g_shahrixon','gaz','Kamoltepa','Shahrixon tumani',-10102.1,24623.7,-.239),S('g_qorasuv','gaz','Qorasuv','Qo‘rg‘ontepa tumani',33717.9,-29117.2,-2.3565)];
export const shox=id=>SHOX.find(w=>w.id==id);
// ---- navbat yo'lagi (mahalliy o'q: +z — ko'cha). Kirish o'ngda, chiqish chapda: ikki qator ilon izi bo'lib uchta quyish joyiga boradi
export const YOLAK=[-1.5,-6.5,-11.5],BOSS=[-14,15.4],KASKAD=[20.5,-14.2],TOK=[25.4,-6],ODIM=6;
const yoy=(x,z,r,a,b,n=7)=>Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n;return[x+r*Math.cos(t),z+r*Math.sin(t)]});
const NAVBAT=[[24,20],...yoy(20.5,15.5,3.5,0,-PI/2),...yoy(-17,8.75,3.25,PI/2,PI*1.5),[9,5.5]];
export const NASOS=YOLAK.map(z=>[...NAVBAT,...yoy(13,(5.5+z)/2,(5.5-z)/2,PI/2,-PI/2,9),[0,z],...yoy(-19,z+6,6,-PI/2,-PI,6),[-25,20]]);
for(const w of SHOX){const C=Math.cos(w.yaw),s=Math.sin(w.yaw);w.t=TUR[w.tur];w.n=`${w.t.n} shaxobchasi (${w.joy})`;w.w=(x,z)=>[w.x+x*C+z*s,w.z-x*s+z*C];w.l=(x,z)=>{x-=w.x;z-=w.z;return[x*C-z*s,x*s+z*C]};w.kir=w.w(24,20);w.chiq=w.w(-25,20);w.boss=w.w(...BOSS);w.old=w.w(BOSS[0]+1.7,BOSS[1]+.3)}
export const eng=(p,f=()=>true)=>{let b=null,d=1e9;for(const w of SHOX){const e=Math.hypot(w.kir[0]-p[0],w.kir[1]-p[1]);if(e<d&&f(w)){d=e;b=w}}return[b,d]};
// ---- bino: soyabon, uchta kolonka, operatorxona, narx taxtasi, chiziqlar va turiga xos uskunalar
export function shoxobchalar(M){const{SUVOQ,SHISHA,METAL,TOSH,NUR,ASFALT,GISHT,YOL}=M;return SHOX.map(w=>({n:w.n,x:w.x,z:w.z,yaw:w.yaw,r:34,d:[[0,-1,29,18.4]],old:[[0,1,29.4,20.2]],
c:[[1,-4,7,.9,1.7],[1,-9,7,.9,1.7],[1,-14,7,.8,1.7],[0,-17.3,20.4,3.4,3.7],[20.6,-16.8,12.6,3.2,2.6],[2,16.3,3.6,.6,7],...w.tur=='benzin'?[[27.4,-3.6,.7,.9,1.8],[27.4,-8.4,.7,.9,1.8]]:[]],make(b){const c=w.t.r,W=0xf2f3f0,oq=0xf0f0ea,D=0xe9ecec;
b.flat(58,36,ASFALT,0x6f7073,0,-1);for(const x of[24,-25])b.flat(7,4.6,ASFALT,0x6f7073,x,19);b.flat(22,17,YOL,0xa9aaa6,0,-7);
// chiziqlar: qatorlar orasi, yo'nalish o'qlari, to'xtash chizig'i
for(let i=0;i<13;i++)b.box(1.8,.012,.14,SUVOQ,oq,-15.4+i*2.9,.004,8.75);b.box(41,.012,.12,SUVOQ,0xe9c93a,2.4,.004,14);b.box(28,.012,.12,SUVOQ,0xe9c93a,-3.4,.004,3.2);b.box(.35,.013,2.9,SUVOQ,oq,11.6,.004,5.5);
const oqcha=(x,z,s)=>{b.box(1.5,.013,.16,SUVOQ,oq,x,.004,z);for(const k of[-1,1])b.at(x+s*.62,.004,z+k*.2,k*s*.7,()=>b.box(.75,.013,.16,SUVOQ,oq,0,0,0))};for(const x of[15,2,-11])oqcha(x,12,-1);for(const x of[-11,2])oqcha(x,5.5,1);for(const z of YOLAK)oqcha(-15,z,-1);
// soyabon
b.box(23,.75,17.4,SUVOQ,W,0,5,-6.6);b.box(23.3,.34,17.7,SUVOQ,c,0,5.2,-6.6);b.box(22.4,.06,16.8,SUVOQ,D,0,4.96,-6.6);b.text(w.t.n.toUpperCase(),.62,'#ffffff',0,5.74,2.32);b.box(7.6,.9,.14,SUVOQ,c,0,5.62,2.2);b.text(w.t.n.toUpperCase(),.5,'#ffffff',-11.74,5.13,-6.6,-PI/2);
for(const x of[-6.8,0,6.8])for(const z of[-1.5,-6.5,-11.5]){b.box(1.7,.05,.5,NUR,0xfffbe9,x,4.92,z);b.nuqta(x,4.8,z)}
// orolchalar va kolonkalar
for(const z of[-4,-9,-14]){b.box(8.4,.16,1,TOSH,0xc9c6bd,1,0,z);b.box(8.5,.05,1.06,SUVOQ,0xe9c93a,1,.05,z);for(const x of[-3,5]){b.cyl(.2,.2,4.9,SUVOQ,W,x,.1,z,14);b.cyl(.215,.215,.6,SUVOQ,c,x,1.1,z,14)}
b.box(1.15,1.75,.62,SUVOQ,W,1,.16,z);b.box(1.2,.42,.66,SUVOQ,c,1,1.9,z);for(const s of[-1,1]){b.box(.72,.34,.03,NUR,0x9fe0c4,1,1.42,z+s*.315);b.box(.8,.62,.02,SUVOQ,0x23282e,1,.62,z+s*.315)}
// shlanglar: metan va propanda ingichka po'lat, benzinda to'pponcha
for(const s of w.tur=='benzin'?[-1,0,1]:[-1,1]){const X=1+s*.42;b.cyl(.028,.028,1.25,METAL,0x15171a,X,.5,z+.36,6);b.cyl(.028,.028,.42,METAL,0x15171a,X+.1,.5,z+.36,6,{rz:-PI/2});b.box(.09,.3,.14,SUVOQ,s<0?0x1f8a4a:s?0xc0282b:0x24407f,X,1.18,z+.4,.35)}
b.box(.45,.62,.45,SUVOQ,0x3d5c46,-1.7,.16,z);b.cyl(.09,.09,.5,SUVOQ,0xc62020,-.9,.16,z,10);b.cyl(.03,.06,.12,METAL,0x16181a,-.9,.66,z,8)}
// operatorxona va kichik do'kon
b.box(20.4,3.5,3.4,SUVOQ,W,0,0,-17.3);b.box(20.5,.5,3.5,GISHT,0x6f7478,0,0,-17.3);b.box(20.9,.3,4,SUVOQ,c,0,3.5,-17.2);for(const x of[-8,-5.4,4.6,7.4])b.win(2.1,1.7,x,.95,-15.58);b.box(2,2.4,.08,SHISHA,0x2f5a72,-1.6,.05,-15.58);b.box(.08,2.4,.1,METAL,0xd0d4d6,-1.6,.05,-15.55);b.box(1.05,2.3,.08,METAL,0x5a4a3a,2,.05,-15.58);
b.text('OPERATOR',.4,'#ffffff',2,2.72,-15.5,0,2.3);b.box(2.6,.52,.06,SUVOQ,c,2,2.66,-15.56);b.text('CHOY • NON • SUV',.36,'#ffffff',-5.9,2.8,-15.5,0,5);b.box(5.4,.5,.06,SUVOQ,0x7a3a24,-5.9,2.74,-15.56);b.nuqta(2,2.9,-15);
b.box(1.5,.08,.5,SUVOQ,0x7a5230,9.6,.5,-15);for(const s of[-.6,.6])b.box(.08,.5,.42,METAL,0x4a5056,9.6+s,0,-15);
// narx taxtasi
b.box(3.4,6.6,.34,SUVOQ,W,2,.3,16.3);b.box(3.7,.35,.6,TOSH,0xa9a69c,2,0,16.3);b.box(3.44,1.5,.4,SUVOQ,c,2,5.5,16.3);for(const[s,r]of[[1,0],[-1,PI]]){b.text(w.t.n.toUpperCase(),.62,'#ffffff',2,5.95,16.3+s*.22,r,3);w.t.y.forEach(([t,n],i)=>{b.text(t,.5,'#26313f',2,4.55-i*1.5,16.3+s*.19,r,2.8);b.text(String(n).replace(/\B(?=(\d{3})+$)/g,' '),.56,'#c0282b',2,3.9-i*1.5,16.3+s*.19,r,2.8)});b.text('24/7',.42,'#1f7a3f',2,.95,16.3+s*.19,r)}b.nuqta(2,7.2,16.3);
// old va yon chet: past devorcha, gulzor, chiroqlar
for(const[x,l]of[[-10.4,15],[11.6,15]]){b.box(l,.5,.9,TOSH,0xb9b2a4,x,0,16.5);for(let i=0;i<l*1.4;i++)b.sph(.24,.22,.24,SUVOQ,i%4?0x4a6b2a:[0xc8364a,0xe8b53a,0xf0e8da][i%3],x-l/2+.4+i/1.42,.6,16.5+(i%2-.5)*.3,[0,0,0],4)}
b.box(58,1.7,.2,SUVOQ,D,0,0,-18.9);for(const s of[-1,1]){b.box(.2,1.1,30,SUVOQ,D,s*28.9,0,-4);b.lamp(s*27.8,13.6,5.4);b.nuqta(s*27.8,5.3,13.6)}b.daraxt('tut',-27.2,-15.6,.55);b.daraxt('archa',-23.4,-16.6,.45);
if(w.tur=='metan'){// kompressor va ballonlar kaskadi
b.box(12.6,.2,3.2,TOSH,0xa9a69c,20.6,0,-16.8);b.box(4.2,2.3,2.4,METAL,0x2f5f8a,16.9,.2,-16.8);for(let i=0;i<6;i++)b.box(3.6,.06,.04,METAL,0x16283a,16.9,.6+i*.28,-15.58);b.cyl(.13,.13,1,METAL,0x9aa1a6,18.2,2.5,-17.2,10);b.text('KOMPRESSOR',.3,'#ffffff',16.9,2.14,-15.57);for(let i=0;i<9;i++)for(let j=0;j<2;j++){const x=20.3+i*.72,z=-16.2-j*1.05;b.cyl(.29,.29,2,METAL,0xc0372b,x,.25,z,12);b.sph(.29,.22,.29,METAL,0xc0372b,x,2.25,z,[0,0,0],6);b.cyl(.05,.05,.25,METAL,0xd0b04a,x,2.4,z,6)}b.box(6.6,.08,.08,METAL,0xe0c040,23.2,2.66,-16.2);b.box(6.8,.1,.06,METAL,0x4a5157,23.2,1.2,-15.55)}
else if(w.tur=='gaz'){// yotiq propan sig'imi
b.box(12.6,.2,3.2,TOSH,0xa9a69c,20.6,0,-16.8);b.cyl(1.05,1.05,8.6,METAL,0xeef0ee,15.4,1.75,-16.8,22,{rz:-PI/2});for(const x of[15.4,24])b.sph(.5,1.05,1.05,METAL,0xeef0ee,x,1.75,-16.8,[0,0,0],10);for(const x of[17,22.4])b.box(.5,1.1,1.9,TOSH,0x8d8a82,x,0,-16.8);b.box(8.4,.3,.04,SUVOQ,0xc0282b,19.7,1.6,-15.73);b.text('PROPAN · OLOV YAQINLASHTIRMANG',.26,'#ffffff',19.7,1.66,-15.68,0,8);b.cyl(.06,.06,.9,METAL,0xe0c040,19.7,2.8,-16.8,8)}
else{// benzin sig'imi qopqoqlari va elektromobil quvvatlagichi
b.box(12.6,.35,3.2,TOSH,0xa9a69c,20.6,0,-16.8);for(let i=0;i<4;i++){b.cyl(.55,.55,.1,METAL,[0x1f8a4a,0x24407f,0xc0282b,0x6f777d][i],16.4+i*2.8,.35,-16.8,16);b.cyl(.06,.06,1.7,METAL,0xd0d4d6,17.3+i*2.8,.35,-17.8,8)}
for(const z of[-3.6,-8.4]){b.box(4.6,.013,2.7,SUVOQ,0x2f9a6a,24.6,.004,z);b.box(.62,1.7,.8,SUVOQ,W,27.4,0,z);b.box(.04,.4,.5,NUR,0x3fd6a0,27.08,1.1,z);b.cyl(.03,.03,1,METAL,0x16181d,27.05,.35,z+.36,6)}b.box(.1,.6,3.4,SUVOQ,0x1f8f66,28.6,2.6,-6);b.cyl(.05,.05,2.6,METAL,0x8d9397,28.6,0,-6,8);b.text('QUVVATLASH',.36,'#ffffff',28.52,2.72,-6,-PI/2,3.2)}}}))}
