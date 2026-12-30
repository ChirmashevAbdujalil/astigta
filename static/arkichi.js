// Andijon eski shahri, ikkinchi qism: Bobur uy-muzeyi, Jome masjidining uzun ayvoni, majmua hovlisi va madrasa oldidagi xiyobon.
// O'rni va asosiy o'lchami OpenStreetMap'dan. Ayvon, panjarali ravoqlar, peshtoq va qizil-kulrang yo'lak Wikimedia Commons hamda uzbekistan.travel suratlariga qarab (surat ko'chirilmagan).
// Taxminiy: uy-muzeyning ko'rinishi (yozma ta'rifga ko'ra: pishiq g'isht, xonalar kichik hovli atrofida, orqada ayvon), hovlidagi favvora, darvoza va hunarmandlar rastasi.
import {PI,joyi,joyla,qism} from './shahrixon.js';import {sotuvchi_} from './eskishahar.js';
const MY=.7216,mw=joyi(-734.45,-1625.5,MY),T='Andijon shahri',O={muz:[-734,-1319.4,0],mas:[-734.45,-1625.5,MY],may:[...mw(0,72),MY],xiy:[-642.4,-1627.9,Math.atan2(.763,-.646)]},J=joyla(O,T);
export const JOYLAR=[J('muz','Bobur uy-muzeyi','Dam olish',[0,-15.9],[0,25],'gilam'),J('mas','Andijon Jome masjidi','Masjid',[-18,4.7],[-18,17],'masjid'),J('may','Hunarmandlar rastasi (Jome maydoni)','Dam olish',[6.5,46],[6.5,60])];
// maydon o'rtasiga kirgan berk xizmat yo'li chizilmaydi (boshlanish nuqtasi, city.js)
export const YOPIQ=[[-629.2,-1512.6]];
export function arkichi(Q){const{SUVOQ,GISHT,SHISHA,KOSHIN,METAL,GUMBAZ,PANJARA,YOGOCH,TOSH,CHIM,NUR,YOL,MAYSA}=Q,out=[],A=qism(Q),sotuvchi=sotuvchi_(SUVOQ),G=0xd6bd90,G2=0xb99a68,KOK=0x24407f,FER=0x1f8f96,TAXTA=0x6b4226,PLITA=0xb3a793,QIZIL=0xa8584a;
const add=(k,n,r,o)=>out.push({n,x:O[k][0],z:O[k][1],yaw:O[k][2],r,...o});
// o'yma yog'och ustun: tosh taglik, ko'za, ingichka tana, kengayib boruvchi boshcha
const ustun=(b,x,z,h,c=0x7a4a2c)=>{b.box(.62,.35,.62,TOSH,0xa79c89,x,0,z);b.lathe([[.27,0],[.3,.12],[.2,.3],[.3,.62],[.29,.85],[.15,1.12],[.2,1.2],[.18,h*.55],[.13,h-1.15],[.2,h-1.1],[.15,h-1],[.24,h-.75],[.36,h-.45],[.4,h-.38]],YOGOCH,c,x,.35,z,10);b.box(.95,.3,.5,YOGOCH,c,x,h-.05,z);b.box(1.7,.22,.42,YOGOCH,c,x,h+.22,z)};
const skameyka=(b,x,z,ry=0)=>b.at(x,0,z,ry,()=>{for(let i=0;i<3;i++)b.box(1.9,.05,.13,YOGOCH,0x9a6236,0,.44,-.16+i*.16);for(let i=0;i<2;i++)b.box(1.9,.13,.05,YOGOCH,0x9a6236,0,.62+i*.2,-.27);for(const s of[-1,1]){b.box(.07,.44,.44,METAL,0x23272a,s*.8,0,0);b.box(.07,.5,.06,METAL,0x23272a,s*.8,.44,-.3)}});
// katta sharli chiroq: Jome majmuasi suratlaridagi oq sharlar
const shar=(b,x,z,h=3.6)=>{b.cyl(.05,.09,h,METAL,0x3b4046,x,0,z,7);b.cyl(.17,.22,.4,METAL,0x3b4046,x,0,z,8);for(const[a,c,e]of[[-.42,0,0],[.42,0,0],[0,0,.42]]){if(a)b.box(.44,.05,.05,METAL,0x3b4046,x+a/2,h-.08,z);b.sph(.23,.23,.23,NUR,0xf6efe0,x+a+c,h+e+.12,z,[0,0,0],7)}};
const bordyur=(b,x0,x1,z0,z1)=>{const w=x1-x0,d=z1-z0,x=(x0+x1)/2,z=(z0+z1)/2;b.flat(w,d,MAYSA,0x55692f,x,z);for(const s of[-1,1]){b.box(w+.2,.14,.2,TOSH,0xc3bcb0,x,0,z+s*d/2);b.box(.2,.14,d,TOSH,0xc3bcb0,x+s*w/2,0,z)}};
// ravoqli tokcha: ram, ichida deraza yoki eshik
const ravoq=(b,x,y,z,w,h,t)=>{if(t=='eshik'){b.fan({x:0,y:0,w,h},YOGOCH,TAXTA,x,y,z);b.box(.06,h*.72,.05,YOGOCH,0x3f2614,x,y,z+.02)}else if(t=='panjara'){b.fan({x:0,y:0,w,h},SUVOQ,0x4a4238,x,y,z-.04);b.fan({x:0,y:0,w,h},PANJARA,0xe9dfc8,x,y,z)}else b.win(w,h,x,y,z,0,1);b.hoshiya({x:0,y:0,w,h},.16,.09,t=='panjara'?GISHT:YOGOCH,t=='panjara'?G2:0x8a5a34,x,y,z)};
// ---- Bobur uy-muzeyi: bir qavatli g'isht bino, ichida hovli. +z — ko'cha tomon
add('muz','Bobur uy-muzeyi',38,{d:[[0,-1,30,23]],old:[[0,-2,26,23.4]],c:[...[-1,1].flatMap(s=>[[s*12.4,15.9,21.6,6.6,5],[s*20.2,-4.6,5.6,35,4.6]]),[0,-20,46,5.8,5],[0,1,5.4,5.4,.6],...[-15,-10,-5,5,10,15].map(x=>[x,-12.4,.6,.6,4]),...[-1,1].map(s=>[s*12.6,7.6,3,2.2,.5])],make(b){
b.flat(52,47,YOL,0xb09a7a,0,0);b.flat(52,3.2,YOL,PLITA,0,21);
for(const s of[-1,1]){b.box(18.4,4.6,6,GISHT,G,s*13.7,0,16);b.box(18.6,.6,6.2,TOSH,0x9c8f7a,s*13.7,0,16);b.box(18.8,.3,6.8,GISHT,G2,s*13.7,4.6,16);b.box(18.6,.5,.4,GISHT,G,s*13.7,4.9,19);b.pane(18.2,.62,KOSHIN,KOK,s*13.7,3.9,19.42);
const H=Array.from({length:5},(_,i)=>({x:(i-2)*3.6,y:.75,w:2.1,h:2.9}));b.wall(18.4,4.6,.4,H,GISHT,G,s*13.7,0,19.4);for(const q of H){ravoq(b,s*13.7+q.x,1.05,19.06,1.25,2.2,'oyna');b.hoshiya(q,.12,.06,KOSHIN,FER,s*13.7,0,19.4)}
// ichki tomoni
b.at(s*13.7,0,13,PI,()=>{for(let i=0;i<4;i++)ravoq(b,(i-1.5)*3.2-s*1.2,i%2?.05:1,.04,i%2?1.15:1.1,i%2?2.5:1.9,i%2?'eshik':'oyna')});
// yon qanotlar: hujralar qatori
b.box(5.6,4.3,35,GISHT,G,s*20.2,0,-4.6);b.box(6.1,.3,35.4,GISHT,G2,s*20.2,4.3,-4.6);b.at(s*17.4,0,-2.4,-s*PI/2,()=>{for(let i=0;i<7;i++){const x=(i-3)*3.9;b.box(.35,4.3,.3,GISHT,G2,x-1.95,0,.1);ravoq(b,x,i%2?.05:.9,.05,i%2?1.2:1.3,i%2?2.6:2.1,i%2?'eshik':'oyna')}b.pane(27.6,.5,KOSHIN,FER,0,3.55,.1)})
// peshtoqning ikki biqini va burchak guldastalari
b.box(2.9,8.4,6.2,GISHT,G,s*3.05,0,15.6);b.lathe([[.62,0],[.62,.5],[.5,.6],[.46,7.8],[.62,8.1],[.62,8.6]],GISHT,G2,s*4.9,0,19.7,12);b.cyl(.5,.5,.7,KOSHIN,KOK,s*4.9,8.6,19.7,12);b.dome(.56,.7,GUMBAZ,0x2f9fae,s*4.9,9.3,19.7,14,.12,12);
b.pane(1.1,5.2,KOSHIN,KOK,s*3.65,1,20.24);shar(b,s*7,21.4,3.4)}
b.box(3.3,4,6.2,GISHT,G,0,4.4,15.6);b.wall(9.6,8.4,1.4,[{x:0,y:.02,w:5,h:6}],GISHT,G,0,0,20.2);b.hoshiya({x:0,y:0,w:5,h:6},.34,.1,KOSHIN,FER,0,0,20.2);b.pane(8.6,.8,KOSHIN,KOK,0,7.4,20.24);b.box(10.2,.35,7.2,GISHT,G2,0,8.4,16.8);
for(const[f,z]of[[0,18.72],[PI,12.48]])b.at(0,0,z,f,()=>b.hoshiya({x:0,y:0,w:3.1,h:4.3},.24,.12,YOGOCH,TAXTA,0,0,0));for(const s of[-1,1])b.at(s*1.55,0,18.4,-s*1.75,()=>{b.box(1.5,3.5,.1,YOGOCH,TAXTA,s*.75,.05,0);for(const y of[.3,1.4,2.5])b.box(1.1,.8,.13,YOGOCH,0x50301a,s*.75,y,0)});
b.text('BOBUR UY-MUZEYI',.62,'#5a3318',0,6.56,20.26,0,6);b.text('ZAHIRIDDIN MUHAMMAD BOBUR',.26,'#e7c77a',0,5,18.84,0,3.4);b.nuqta(0,4.1,17);
// orqa bino va ayvon
b.box(46,4.8,5.6,GISHT,G,0,0,-20);b.box(46.6,.3,6.2,GISHT,G2,0,4.8,-20);b.box(34.6,.13,5.4,TOSH,0xa79c89,0,0,-14.5);for(let i=0;i<9;i++)ravoq(b,(i-4)*3.7,i%2?1:.14,-17.14,i%2?1.3:1.5,i%2?2.2:2.9,i%2?'oyna':'eshik');
for(const x of[-15,-10,-5,5,10,15])ustun(b,x,-12.4,3.9);for(const x of[-17.1,17.1])ustun(b,x,-12.4,3.9);b.box(34.8,.4,.45,YOGOCH,0x8a4a2c,0,4.3,-12.4);b.box(34.8,.1,5.6,PANJARA,0x3f7a60,0,4.72,-14.6);for(let i=0;i<18;i++)b.box(.16,.2,5.6,YOGOCH,i%2?0x8a4a2c:0x2f6a52,-17+i*2,4.52,-14.6);b.box(35.4,.18,6.6,METAL,0x7f8a8c,0,4.95,-14.4,.05);b.box(35.4,.4,.08,YOGOCH,0x9a5a34,0,4.55,-11.1);
for(const x of[-11,0,11])b.nuqta(x,3.9,-14);
// hovli: to'rt bo'lak gulzor, sakkiz qirrali hovuz, so'rilar, ruboiy bitilgan tosh
for(const s of[-1,1])for(const[z0,z1]of[[-9.6,-2.6],[4.6,11.4]]){bordyur(b,s>0?4.6:-14.4,s>0?14.4:-4.6,z0,z1);b.bed(5,1,s*9.5,z0<0?-9:10.6)}
b.cyl(2.7,2.8,.5,TOSH,0xcfc6b2,0,0,1,8);b.cyl(2.35,2.35,.03,SHISHA,0x2f7f96,0,.5,1,8);b.cyl(.14,.3,.8,TOSH,0xe4dccb,0,.5,1,8);b.cyl(.7,.2,.22,TOSH,0xe4dccb,0,1.25,1,12);
for(const s of[-1,1]){b.at(s*12.6,0,7.6,0,()=>{b.box(3,.4,2.2,YOGOCH,TAXTA,0,.1,0);b.box(2.8,.09,2,SUVOQ,s>0?0xa8324a:0x2f5f9c,0,.5,0);for(const x of[-1.45,1.45])for(const z of[-1.05,1.05])b.box(.1,.95,.1,YOGOCH,TAXTA,x,0,z);b.box(3,.09,.07,YOGOCH,TAXTA,0,.9,-1.05);b.box(.9,.24,.6,YOGOCH,0x8a5a34,0,.59,0);b.sph(.11,.1,.11,SUVOQ,0xf2f2ee,.15,.93,0,[0,0,0],6);b.cyl(.08,.05,.07,SUVOQ,0x2f5fa8,-.2,.83,.1,8)});b.daraxt('tut',s*8,-6,.62);b.daraxt(s>0?'chinor':'tut',s*7.4,7,.6);shar(b,s*4,-3.2,3);shar(b,s*4,5.2,3);skameyka(b,s*3.6,-7,-s*PI/2)}
b.box(1.9,2.1,.35,TOSH,0x8a7a68,-9.5,0,-3.6);b.box(1.6,1.6,.06,TOSH,0x4a4038,-9.5,.35,-3.4);b.text('HAR KIMKI VAFO QILSA,',.17,'#e7c77a',-9.5,1.45,-3.34,0,1.4);b.text('VAFO TOPQUSIDUR',.17,'#e7c77a',-9.5,1.15,-3.34,0,1.4);b.text('BOBUR',.15,'#e7c77a',-9.5,.7,-3.34,0,1)}});
// ---- Jome masjidi: 120 metrlik xona va uzun ustunli ayvon. x — bo'yi, +z — hovli tomon
const US=Array.from({length:17},(_,i)=>-57.4+i*5);
add('mas','Andijon Jome masjidi',68,{d:[[0,0,8,5],[0,8,58,4]],old:[[0,8.6,61,10]],c:[[0,0,120,6.8,6],[46,5,3.6,4,13],[31.6,3.6,18,1.4,6],...[41.4,50.6].map(x=>[x,8.8,2.6,2.4,13]),...US.map(x=>[x,12,.6,.6,5])],make(b){
b.box(120,6.3,6.8,GISHT,0xe0cba0,0,0,0);b.box(120.4,.5,7.2,TOSH,0xa79c89,0,0,0);b.box(121,.3,7.8,GISHT,G2,0,6.3,0);b.flat(122,3,YOL,0xaaa294,0,-5);b.flat(122,5,YOL,PLITA,0,16.2);b.flat(38,12,YOL,PLITA,43,9);
b.at(0,0,-3.42,PI,()=>{for(let i=0;i<20;i++)ravoq(b,(i-9.5)*6,1.2,.03,1.4,2.7,'oyna')});
// ayvon: -60 dan 24 gacha
const x0=-18,w=84;b.box(w+1,.14,9.6,TOSH,0xa39d92,x0,0,8.2);b.box(w+1,.07,1.2,TOSH,0xc4bba8,x0,0,13.5);
for(let i=0;i<21;i++){const x=-58+i*4;ravoq(b,x,i%2?1:.15,3.45,i%2?1.35:1.5,i%2?2.6:3.1,i%2?'oyna':'eshik')}
for(const x of US){ustun(b,x,12,5.2);b.box(.26,.34,8.8,YOGOCH,0x7a3a26,x,5.62,7.8)}for(let i=0;i<US.length;i+=2)ustun(b,US[i],7.6,5.2);
b.box(w,.42,.5,YOGOCH,0x8a4a2c,x0,5.6,12);b.box(w,.34,.4,YOGOCH,0x8a4a2c,x0,5.62,7.6);b.box(w+.4,.1,10.4,PANJARA,0x2f6f58,x0,6.24,8.2);for(let i=0;i<42;i++)b.box(.14,.2,10,YOGOCH,i%3?0x2f6a52:0xa83a2c,x0-w/2+1+i*2,6.03,8.2);
b.box(w+1,.55,.1,YOGOCH,0x9a5432,x0,5.95,13.45);b.box(w+1.4,.2,11.4,METAL,0x8d9596,x0,6.75,8.1,.06);for(let i=0;i<7;i++)b.nuqta(-54+i*12,5.3,9);
// panjarali ravoqlar, peshtoq, yog'och darvozali devor (Registon tomoni)
b.box(17.6,6,1.4,GISHT,0xdcc79c,31.6,0,3.6);for(let i=0;i<4;i++){const x=25.4+i*4.1;ravoq(b,x,1.1,4.4,2.1,3.8,'panjara');b.box(.4,6,.3,GISHT,G2,x-2.05,0,4.4)}b.box(18,.35,2,GISHT,G2,31.6,6,3.6);
b.box(13,.5,8.4,TOSH,0xd2cabb,46,0,7.2);for(let i=0;i<3;i++)b.box(12-i*.4,.17,.9-i*.28,TOSH,0xd2cabb,46,i*.17,11.8);
b.box(11.6,12.6,4,GISHT,0xdcc79c,46,0,5);b.wall(11.6,12.6,2.6,[{x:0,y:.5,w:5.4,h:8}],GISHT,0xdcc79c,46,0,10);b.hoshiya({x:0,y:.5,w:5.4,h:8},.4,.12,KOSHIN,FER,46,0,10);ravoq(b,46,.5,7.06,2.8,5,'panjara');for(const s of[-1,1]){b.pane(1.5,3.4,KOSHIN,KOK,46+s*4.3,8,10.05);b.pane(1.5,4.6,PANJARA,0xefe6d0,46+s*4.3,2,10.05)}b.pane(9.6,1.7,KOSHIN,KOK,46,10,10.05);b.box(12.2,.4,7.4,GISHT,G2,46,12.6,6.6);
b.box(8,5.6,1.2,GISHT,0xdcc79c,56,0,3.4);ravoq(b,56,.05,4.04,4,4.4,'eshik');b.box(8.3,.3,1.8,GISHT,G2,56,5.6,3.4);for(let i=0;i<8;i++)b.box(.08,.7,.08,METAL,0x7f7a70,52.5+i,5.9,3.4);b.box(8,.07,.07,METAL,0x7f7a70,56,6.6,3.4)}});
// ---- Majmua hovlisi: madrasa bilan masjid orasi, o'rtada minora. +z — Cho'lpon shoh ko'chasi tomon
const RASTA=[['SOPOL','kulol'],['DO‘PPI','doppi'],['ATLAS','atlas'],['PICHOQ','pichoq'],['SUZANI','suzani'],['BESHIK','yogoch']];
add('may','Jome maydoni',84,{d:[[0,0,58,50]],old:[[0,5,62,62],[6.5,62,11,10]],c:[[6.5,28,10.4,10.4,1],...[-1,1].map(s=>[6.5+s*5.6,56,1.7,1.7,5.4]),...RASTA.map((_,i)=>[6.5+(i%2?1:-1)*8.4,37+(i>>1)*6.2,2.2,4.2,2.6])],make(b){
b.flat(123,7.4,YOL,PLITA,0,-51);b.flat(123,8,YOL,PLITA,0,54);for(const s of[-1,1])b.flat(7.2,112,YOL,PLITA,s*58.4,1);b.flat(32,122,YOL,PLITA,6.5,3);b.flat(16,9,YOL,PLITA,6.5,68);b.flat(123,10.6,YOL,PLITA,0,-13.6);b.flat(123,5,YOL,PLITA,0,17.8);for(const s of[-1,1]){b.flat(1.5,122,YOL,QIZIL,6.5+s*2.6,3);b.flat(123,1.3,YOL,QIZIL,0,-13.6+s*2.4)}
b.disc(14,YOL,0xc3b89f,6.5,-13.6);b.disc(14,YOL,QIZIL,6.5,-13.6,13);b.disc(11,YOL,0xc3b89f,6.5,28);b.disc(11,YOL,QIZIL,6.5,28,10.2);
const M=[[-55,-8.6,-47.4,-18.8],[21.6,55,-47.4,-18.8],[-55,-9.5,-8.4,15.5],[22.5,55,-8.4,15.5],[-55,-6,20,50],[19,55,20,50]];for(const[x0,x1,z0,z1]of M){bordyur(b,x0,x1,z0,z1);const w=x1-x0,n=Math.round(w/8.5);for(let i=0;i<n;i++){const x=x0+(i+.5)*w/n;b.daraxt(['chinor','tut','oqqaragay'][(i+(z0>0?1:0))%3],x,z0+3.4,.62+i%3*.07);b.daraxt(['tut','archa','chinor'][(i+(x0>0?1:0))%3],x+1.4,z1-3.4,i%3==1?.4:.6)}b.bed(Math.min(14,w*.45),1.6,(x0+x1)/2,(z0+z1)/2);if(z1-z0>20)for(let i=0;i<4;i++)b.archa(x0+w*(i+1)/5,(z0+z1)/2+3.4,1.7)}
// favvora: sakkiz qirrali, koshinli
b.cyl(5.2,5.3,.75,KOSHIN,FER,6.5,0,28,8);b.cyl(5.45,5.45,.12,TOSH,0xe4dccb,6.5,.75,28,8);b.cyl(4.75,4.75,.02,SHISHA,0x2f7f96,6.5,.872,28,8);b.lathe([[.5,0],[.32,.4],[.28,1.1],[1.7,1.5],[1.8,1.62],[.25,1.6],[.2,2.3],[.8,2.6],[.84,2.68],[.02,2.66]],TOSH,0xe9e2d2,6.5,.75,28,16);for(let i=0;i<8;i++){const a=i*PI/4;b.cyl(.03,.05,1.1,NUR,0xdff1f6,6.5+Math.cos(a)*3.4,.87,28+Math.sin(a)*3.4,5)}
for(const z of[-44,-31,2,13,50])for(const s of[-1,1])shar(b,6.5+s*6.3,z);for(const x of[-52,-36,-20,26,40,54])for(const s of[-1,1])shar(b,x,-13.6+s*4.7);for(const x of[-46,-26,30,48])shar(b,x,51);
for(const s of[-1,1]){for(const z of[-38,7])skameyka(b,6.5+s*5.6,z,-s*PI/2);for(const x of[-44,-28,32,46])skameyka(b,x,-13.6+s*4.6,s>0?PI:0)}
// ko'cha tomondagi kirish
for(const s of[-1,1]){b.box(1.7,5.2,1.7,GISHT,G,6.5+s*5.6,0,56);b.box(1.9,.7,1.9,TOSH,0x9c8f7a,6.5+s*5.6,0,56);b.box(2.1,.3,2.1,GISHT,G2,6.5+s*5.6,5.2,56);for(const f of[-1,1])b.pane(1.1,3,KOSHIN,KOK,6.5+s*5.6,1.4,56+f*.87,f<0?PI:0);b.dome(.75,.9,GUMBAZ,0x2f9fae,6.5+s*5.6,5.5,56,16,.12,14)}
b.box(9.6,1.15,.8,GISHT,G,6.5,4,56);for(const f of[0,PI])b.at(6.5,0,56,f,()=>{b.pane(9.4,.2,KOSHIN,FER,0,4.92,.42);b.text('JOME MAJMUASI',.62,'#5a3a1c',0,4.2,.44,0,7.4)});
// hunarmandlar rastasi
RASTA.forEach(([t,k],i)=>b.at(6.5+(i%2?1:-1)*8.4,0,37+(i>>1)*6.2,i%2?-PI/2:PI/2,()=>{for(const x of[-2,2])for(const z of[-1,1])b.box(.12,2.5,.12,YOGOCH,TAXTA,x,0,z);b.box(4.7,.1,2.9,YOGOCH,0x8a5a34,0,2.5,.1,.12);b.box(4.3,.82,.8,YOGOCH,0x9a6a3e,0,0,.75);b.box(4.4,.05,.95,YOGOCH,TAXTA,0,.82,.75);b.box(4.2,1.7,.06,SUVOQ,[0xd9c9a4,0x7a2f3a,0x2f4a6a][i%3],0,.8,-1);b.box(2.6,.44,.06,YOGOCH,TAXTA,0,2.62,1.42);b.text(t,.3,'#f2e6c4',0,2.7,1.47,0,2.3);sotuvchi(b,.9,-.2,[0x2f5a8a,0x7a5a8a,0x4a6a3a,0x3a3f48,0x8a3a3a,0xb07a3a][i],0,i%2);b.nuqta(0,2.3,.4);
const y=.87;if(k=='kulol')for(let j=0;j<9;j++){const x=-1.9+j*.46;j%3==2?b.lathe([[.06,0],[.15,.1],[.16,.24],[.07,.36],[.1,.44]],SUVOQ,0x2f7fae,x,y,.75,9):b.cyl(.2,.1,.07,SUVOQ,j%2?0x2f6fb0:0xf0ece0,x,y,.7+(j%2)*.2,10)}
if(k=='doppi')for(let j=0;j<12;j++){const x=-1.85+(j%6)*.55,z=.6+(j/6|0)*.36;b.cyl(.09,.15,.13,SUVOQ,j%4==3?0x7a1f2f:0x16181c,x,y,z,4,{ry:PI/4});b.cyl(.02,.1,.02,SUVOQ,0xf4f4f0,x,y+.13,z,4)}
if(k=='atlas')for(let j=0;j<7;j++){b.box(.42,1.5,.04,SUVOQ,[0xc8324a,0xe0b52c,0x2f8a5a,0x6a3a9a,0xe07a2a,0x2f6fb0,0xd84a8a][j],-1.75+j*.58,.95,-.94);b.cyl(.09,.09,.7,SUVOQ,[0xe0b52c,0x2f8a5a,0xc8324a][j%3],-1.7+j*.56,y+.09,.45,7,{rx:PI/2})}
if(k=='pichoq')for(let j=0;j<9;j++){b.box(.05,.015,.3,METAL,0xdfe3e6,-1.8+j*.44,y,.62);b.box(.055,.03,.17,YOGOCH,j%2?0x4a2c18:0xe8e2d0,-1.8+j*.44,y,.86)}
if(k=='suzani'){for(let j=0;j<3;j++){const x=-1.3+j*1.3;b.box(1.15,1.4,.04,SUVOQ,0xf2ead6,x,.98,-.94);for(const[r,c]of[[.42,0xa82a3a],[.28,0x23305a],[.15,0xd8a02a]])b.cyl(r,r,.02,SUVOQ,c,x,1.68,-.915+(.42-r)*.05,14,{rx:PI/2})}for(let j=0;j<4;j++)b.box(.7,.12,.5,SUVOQ,[0xa82a3a,0xf2ead6,0x23305a,0xd8a02a][j],-1.5+j,y,.75)}
if(k=='yogoch')for(let j=0;j<4;j++){const x=-1.5+j;b.box(.62,.26,.4,YOGOCH,[0xb8432a,0x2f7a5a,0xd0902c,0x2f5f9c][j],x,y,.75);b.box(.66,.04,.44,YOGOCH,0xe0b86a,x,y+.26,.75);b.cyl(.03,.03,.5,YOGOCH,0xe0b86a,x-.25,y+.45,.75,6,{rz:PI/2})}}))}});
// ---- madrasa oldi: qizil-kulrang yo'lak, o'rtada doira gulzor
add('xiy','Jome madrasasi xiyoboni',60,{x:O.xiy[0]+Math.sin(O.xiy[2])*47,z:O.xiy[1]+Math.cos(O.xiy[2])*47,d:[[0,0,34,20]],old:[[0,0,36,23]],c:[[0,-2,7,7,.7]],make(b){
b.box(10,.05,46,YOL,PLITA,0,0,0);for(const s of[-1,1]){b.box(1.9,.06,46,YOL,QIZIL,s*3.1,0,0);b.box(.3,.35,16,TOSH,QIZIL,s*5.2,0,-15)}b.cyl(10,10,.065,YOL,QIZIL,0,0,-2,40);b.cyl(9.2,9.2,.07,YOL,PLITA,0,0,-2,40);b.cyl(3.6,3.7,.5,TOSH,0xcfc6b2,0,0,-2,20);b.cyl(3.35,3.35,.12,CHIM,0x4a6b2a,0,.48,-2,20);for(let i=0;i<34;i++){const a=i*2.4,r=.45*Math.sqrt(i);b.sph(.17,.17,.17,SUVOQ,[0xc8364a,0xe8b53a,0xf0e8da,0xd86a9a][i%4],Math.cos(a)*r,.68,-2+Math.sin(a)*r,[0,0,0],3)}
for(const s of[-1,1]){const x0=s>0?11.5:-34,x1=s>0?34:-11.5;bordyur(b,x0,x1,-21,20);for(let i=0;i<3;i++){b.daraxt('oqqaragay',s*(15+i*7.5),-14+i%2*3,.55);b.daraxt(i%2?'tut':'chinor',s*(15.5+i*7.5),13,.62)}for(let i=0;i<4;i++)b.archa(s*13.2,-17+i*4,1.6);b.bed(12,1.6,s*22,0);for(const z of[-20,-13,10,18])shar(b,s*6.6,z);skameyka(b,s*7.6,5,-s*PI/2);skameyka(b,s*8.4,-9.4,-s*PI/2)}}});
return out}
