// Mashrab ko'chasi, O'rikzor mahallasi: ekobog' yonidagi 24/7 gastronomik ko'cha (xalq orasida "Kibr ko'cha").
// O'rni OpenStreetMap'dan. Ko'rinishi 2026-yil sentabrdagi yangilik suratlariga qarab (surat ko'chirilmagan): oq bir qavatli kafelar qatori, yog'och panjarali peshtaxta,
// LED chiziq, neon nom, gulli to'siqli terrasa, yig'ilgan soyabonlar, plitka va sariq yo'naltiruvchi yo'lak, yumaloq kiosk, bayroqchali shodalar.
// Taxminiy: har bir kafening o'rni va nomi, favvora, yozuv, bolalar va sport maydonchasi (matnda borligi aytilgan, surati topilmagan).
import {PI,joyla} from './shahrixon.js';
const Y=.8167,CY=Math.cos(Y),SY=Math.sin(Y),w=(a,b)=>[2612+a*CY+b*SY,892-a*SY+b*CY];// a — ko'cha bo'ylab, b — ekobog' tomon
const O={k1:[...w(56,-6.7),Y],k2:[...w(172,-6.7),Y],k3:[...w(-49,15.2),Y+PI],k4:[...w(23,15.2),Y+PI],may:[...w(146,15.2),Y+PI]},J=joyla(O,'Andijon shahri');
export const JOYLAR=[J('may','Kibr ko‘cha 24/7','Dam olish',[0,-9],[0,-2]),J('k1','Mezze kafesi (Kibr ko‘cha)','Savdo',[-6,-8.7],[-6,-2],'choyxona'),J('k2','Sulton bistro (Kibr ko‘cha)','Savdo',[6,-8.7],[6,-2],'choyxona'),J('k3','Kofe 24/7 (Kibr ko‘cha)','Savdo',[6,-8.7],[6,-2],'choyxona'),J('k4','Osh markazi (Kibr ko‘cha)','Savdo',[-6,-8.7],[-6,-2],'choyxona')];
export const KN=(k,x,z)=>{const[a,b,y]=O[k],c=Math.cos(y),s=Math.sin(y);return[a+x*c+z*s,b-x*s+z*c]};// qator o'qidagi nuqta → xarita
export const NOM={k1:['LAG‘MON','SHASHLIK','BURGER','MEZZE','NONUSHTA','PITSA','DO‘NER','SOMSA'],k2:['KABOB','SUSHI','DESERT','FAST FOOD','SULTON BISTRO','CHOYXONA','GRILL','MUZQAYMOQ'],k3:['VAFLI','STEYK','NORIN','KOFE 24/7','XACHAPURI','SHARBAT'],k4:['TANDIR','LAVASH','OSH MARKAZI','MANTI','SHIRINLIK','BALIQ']};
const NEON=['#ff5a4a','#ffffff','#ffd070','#7fe0ff','#ff8ad0','#b8ff9a'],LED=0xffb02e,TAXTA=0x9a6236,QORA=0x24211f,OQ=0xf1ede4;
export function mashrab(Q){const{SUVOQ,GISHT,METAL,YOL,TOSH,CHIM,NUR,MAYSA,YOGOCH,SHISHA}=Q,out=[],add=(k,n,r,o)=>out.push({n,x:O[k][0],z:O[k][1],yaw:O[k][2],r,...o});
// yo'lak: z=0 bordyur cheti, orqasi manfiy. Velosiped yo'li, plitka, sariq yo'naltiruvchi chiziq
const yolak=(b,L,D)=>{b.flat(L,D,YOL,0xbcb09c,0,-D/2);b.flat(L,1.5,YOL,0x9c4f42,0,-.95);for(const z of[-.15,-1.75])b.flat(L,.12,SUVOQ,0xf4f1e6,0,z);b.flat(L,.42,YOL,0xd0a637,0,-3.6)};
// ikki shoxli ko'cha chirog'i
const chiroq=(b,x,z)=>{b.cyl(.06,.11,7,METAL,0x53585c,x,0,z,7);for(const s of[-1,1]){b.box(1.5,.07,.07,METAL,0x53585c,x+s*.7,6.95+.12,z,0,s*.16);b.box(.7,.09,.24,NUR,0xf3f7ff,x+s*1.55,7.16,z)}b.nuqta(x,6.8,z)};
// lampochka shodasi: ikki nuqta orasida osilgan
const shoda=(b,x0,x1,y,z,n=7)=>{for(let i=0;i<=n;i++){const t=i/n,q=y-1.1*4*t*(1-t)*.6;b.sph(.075,.1,.075,NUR,0xffdc94,x0+(x1-x0)*t,q,z,[0,0,0],3)}};
// yig'ilgan soyabon
const soyabon=(b,x,z,c)=>{b.box(.6,.1,.6,TOSH,0x8c8880,x,.15,z);b.cyl(.03,.03,2.7,METAL,0x2c2a29,x,.15,z,5);b.lathe([[.17,0],[.2,.35],[.1,.45],[.2,.62],[.13,1.35],[.02,1.75]],SUVOQ,c,x,1.05,z,7)};
const ochiq=(b,x,z,c)=>{b.cyl(.04,.04,2.6,METAL,0x2c2a29,x,.15,z,5);b.cyl(.05,1.7,.55,SUVOQ,c,x,2.45,z,8);b.cyl(1.7,1.72,.16,SUVOQ,c,x,2.31,z,8)};
// rotang stul: suyanchig'i yarim aylana
const stul=(b,x,z,ry)=>b.at(x,.15,z,ry,()=>{b.cyl(.27,.24,.1,YOGOCH,0xcdb58c,0,.38,0,8);b.cyl(.31,.26,.4,YOGOCH,0xc4aa7e,0,.44,0,9,{open:1,s:PI*.6,l:PI*.8});for(const s of[-1,1])b.box(.05,.4,.36,METAL,QORA,s*.18,0,0)});
const stol=(b,x,z)=>{b.box(.9,.06,.8,YOGOCH,TAXTA,x,.86,z);b.box(.08,.72,.08,METAL,QORA,x,.15,z);b.box(.5,.04,.5,METAL,QORA,x,.15,z);b.cyl(.09,.07,.02,SUVOQ,0xf4f2ec,x-.2,.92,z,7);b.cyl(.05,.035,.08,SUVOQ,0xf4f2ec,x-.2,.93,z,7);b.cyl(.09,.07,.02,SUVOQ,0xf4f2ec,x+.22,.92,z+.1,7);stul(b,x-.85,z,PI/2);stul(b,x+.85,z,-PI/2)};
// gulli to'siq: qora ramada yog'och quti, ustida ko'kat, tagida LED
const tosiq=(b,x,z,L,ry=0)=>b.at(x,0,z,ry,()=>{b.box(L,.06,.08,NUR,LED,0,.04,.2);for(const s of[-1,1])b.box(.06,.95,.34,METAL,QORA,s*(L/2-.03),.08,0);b.box(L,.05,.36,METAL,QORA,0,.42,0);b.box(L-.08,.42,.34,SUVOQ,0xa8713f,0,.5,0);b.box(L-.3,.12,.24,CHIM,0x2f4f22,0,.9,0);const n=Math.round(L/.2);for(let i=0;i<n;i++)b.sph(.13+i*7%5*.018,.13+i*3%4*.03,.13,CHIM,[0x3f6a2c,0x5a8a3a,0x34592a,0x4a7a34,0x6b9548][i*3%5],-L/2+.12+(i+.5)*(L-.24)/n,1.05+i*5%3*.06,(i%3-1)*.12,[i,i*2,i%4*.4],2)});
// o'tirgan mehmon
const mehmon=(b,x,z,ry,c)=>b.at(x,.15,z,ry,()=>{b.lathe([[.17,0],[.21,.3],[.19,.52],[.06,.6]],SUVOQ,c,0,.45,-.04,8);b.sph(.11,.14,.12,SUVOQ,0xc99a78,0,1.18,0,[0,0,0],6);b.sph(.12,.09,.13,SUVOQ,0x1c1816,0,1.27,-.02,[0,0,0],5);for(const s of[-1,1]){b.box(.13,.13,.44,SUVOQ,0x2a3140,s*.1,.45,.2);b.box(.12,.45,.12,SUVOQ,0x2a3140,s*.1,0,.4);b.box(.08,.08,.34,SUVOQ,c,s*.2,.78,.16,.25)}});
// ---- bitta kafe: eni 12, old yuzi z=-9.7, chuqurligi D. Ichi ochiq ko'rinadi
const kafe=(b,x,D,nom,i,o)=>b.at(x,0,0,0,()=>{const F=-9.7,B=F-D;
b.box(12,.15,D+4.2,SUVOQ,0x7a4c2e,0,0,F-D/2+2.1);for(let j=0;j<9;j++)b.box(11.9,.012,.03,SUVOQ,0x3d2415,0,.15,F+.3+j*.46);b.box(12,3.6,.25,NUR,[0x8a5a30,0x7d4a2a,0x704024,0x916a3c][i%4],0,.1,B+.15);b.box(12,4.9,.2,SUVOQ,0xd8d2c6,0,0,B-.08);for(const s of[-1,1]){b.box(.55,5.15,D+.7,SUVOQ,OQ,s*5.74,0,F-D/2+.35);b.box(.05,3.4,D-.4,NUR,0x6f4826,s*5.44,.15,F-D/2-.1)}
b.box(11,.25,D,SUVOQ,0x3b332c,0,3.75,F-D/2);b.box(12,.25,D+.2,SUVOQ,0xc9c5bc,0,4.75,F-D/2-.1);
// peshtaxta: yog'och panjara va LED
b.box(11,1,.2,SUVOQ,0x4a3524,0,3.72,F+.05);for(let j=0;j<18;j++)b.box(.3,.95,.1,SUVOQ,0xc98b48,-5.2+j*.612,3.74,F+.2);b.box(11.6,.55,.95,SUVOQ,OQ,0,4.7,F+.1);for(const y of[3.68,4.64])b.box(11,.06,.08,NUR,LED,0,y,F+.36);for(const s of[-1,1])b.box(.07,3.6,.07,NUR,LED,s*5.4,.15,F+.42);
b.text(nom,.72,NEON[(i*5+o)%6],0,3.86,F+.42,0,6.4);
// oyna romlari, eshik ochiq turadi (o'rtada)
for(const q of[-5.4,-3.5,-1.6,1.6,3.5,5.4])b.box(.1,3.6,.12,METAL,QORA,q,.15,F);b.box(11,.1,.12,METAL,QORA,0,2.75,F);for(const s of[-1,1]){b.box(3.8,.42,.1,METAL,QORA,s*3.5,.15,F);b.at(s*1.55,.15,F,-s*1.2,()=>{b.box(.07,2.55,.07,METAL,QORA,-s*1.4,0,0);b.box(1.4,.08,.07,METAL,QORA,-s*.7,2.5,0);b.box(1.4,.08,.07,METAL,QORA,-s*.7,0,0);b.box(.05,.7,.12,METAL,0xc9ced1,-s*1.25,.8,.05)})}
// ichkarisi: peshtaxta, javon, lampalar, stollar
const q=i%2?1:-1;b.box(5,1.05,.6,SUVOQ,i%3?0x9a6236:0x9c322c,q*2.6,.15,B+1.25);b.box(5.2,.07,.75,TOSH,0xe9e4da,q*2.6,1.2,B+1.25);b.box(5,.05,.04,NUR,0xffb84a,q*2.6,1.1,B+1.6);b.box(4.4,.05,.3,YOGOCH,0x5a3a22,q*2.6,1.75,B+.4);b.box(4.4,.05,.3,YOGOCH,0x5a3a22,q*2.6,2.35,B+.4);b.box(4.6,.05,.05,NUR,0xffcf80,q*2.6,2.68,B+.4);
for(let j=0;j<6;j++)b.cyl(.07,.08,.28,SUVOQ,[0x7a2f2a,0x2f5a3a,0xd8b04a,0x35506a][(j+i)%4],q*2.6-1.9+j*.54,j%2?1.8:2.4,B+.4,5);b.box(2.2,1.1,.06,NUR,[0x8a5a2a,0x5a3a2a,0x6a4a3a][i%3],-q*2.6,1.6,B+.32);b.box(1.8,.75,.05,SUVOQ,[0x2b2622,0xb84a32,0x3a5a48][i%3],-q*2.6,1.77,B+.37);
for(const s of[-3.4,0,3.4]){b.cyl(.012,.012,.7,METAL,QORA,s,3.05,F-1.3,4);b.cyl(.1,.34,.26,YOGOCH,0xc08a4c,s,2.82,F-1.3,8,{open:1});b.sph(.11,.11,.11,NUR,0xffe2a8,s,2.86,F-1.3,[0,0,0],4)}
if(D>4)stol(b,-q*2.6,F-1.7);b.nuqta(0,2.9,F-.6);
// terrasa
for(const s of[-1,1]){tosiq(b,s*3.75,-5.75,4.1);stol(b,s*3.7,-7.7);(i+o)%3?soyabon(b,s*1.75,-6.5,o%2?0xe9e0cc:0x6e1f28):ochiq(b,s*3.7,-7.1,o%2?0xefe7d4:0x7a2430)}if(i%2==0)mehmon(b,3.7-.85,-7.7,PI/2,[0x2f4a6a,0x7a3a3a,0xd8d2c4,0x3a5a42][(i+o)%4]);if(i%3!=1)mehmon(b,-3.7+.85,-7.7,-PI/2,[0xb8683a,0x35506a,0x6a3a5a][(i+o)%3])});
const qator=(k,n,D,o)=>{const L=n*12;add(k,`Kibr ko‘cha kafelari ${o+1}`,L/2+14,{d:[[0,-6-D/2,L/2+1,5+D/2]],old:[[0,-5-D/2,L/2+1.5,5+D/2]],c:Array.from({length:n},(_,i)=>{const x=(i-(n-1)/2)*12;return[[x,-9.95-D/2,12,D-.1,5],...[-1,1].map(s=>[x+s*3.75,-5.75,4.1,.5,1.3])]}).flat(),make(b){yolak(b,L+4,10);
for(let i=0;i<n;i++)kafe(b,(i-(n-1)/2)*12,D,NOM[k][i],i,o);for(const s of[-1,1])tosiq(b,s*(L/2-.2),-7.8,3.4,PI/2);
for(let i=0;i<=n;i++){const x=(i-n/2)*12;if(i%2)chiroq(b,x,-2.3);else if(i&&i<n)b.daraxt(i%4?'chinor':'tut',x,-2.4,.74);if(i<n&&i%2)b.at(x+6,0,-2.5,0,()=>{b.box(2.6,.4,1,SUVOQ,0x6a3e24,0,.05,0);b.box(1.7,.5,.7,TOSH,0x8f8b84,0,.05,0);for(let j=0;j<5;j++)0;for(let j=0;j<18;j++)b.sph(.16,.15+j%3*.05,.15,CHIM,j%3?0x4f7d34:0xa9bd98,-.7+j*.082,.64+j%2*.1,(j%3-1)*.2,[j,j,0],2)});if(i<n)shoda(b,x,x+12,4.4,-5.2)}}})};
qator('k1',8,3.1,0);qator('k2',8,4.5,1);qator('k3',6,7.6,2);qator('k4',6,7.6,3);
// ---- maydon: favvora, yozuv, yumaloq kiosklar, bolalar va sport maydonchasi
const KIOSK=[['KOFE',-16,-11],['MUZQAYMOQ',16,-11],['SHARBAT',-27,-13],['POPKORN',27,-13],['XOT-DOG',-20,-24],['VAFLI',20,-24],['LIMONAD',0,-28]];
add('may','Kibr ko‘cha maydoni',62,{d:[[0,-22,53,18]],old:[[0,-20,54,20]],c:[[0,-17,8,8,1],[0,-7.6,14.2,1,1.9],...KIOSK.map(([,x,z])=>[x,z,3.2,3.2,3.4]),[-42,-19,2.6,5,2.6],[42,-31.5,4,.6,3]],make(b){yolak(b,108,5);b.flat(68,34,YOL,0xc2b59f,0,-22);b.disc(8.6,YOL,0x8f6a58,0,-17);b.disc(7,YOL,0xc4beb2,0,-17);
// favvora: past hovuz, rangli chiroq va suv ustunlari
b.cyl(4.1,4.2,.55,TOSH,0x8f8b84,0,0,-17,28);b.cyl(3.8,3.8,.03,SHISHA,0x2f7fc0,0,.5,-17,28);b.cyl(4.25,4.25,.06,NUR,0x3f8cff,0,.55,-17,28,{open:1});for(let i=0;i<12;i++){const a=i*PI/6;b.cyl(.02,.07,1.3+i%2*.5,NUR,i%2?0x9fd0ff:0x6fb0ff,Math.sin(a)*2.6,.5,-17+Math.cos(a)*2.6,5)}b.cyl(.03,.16,3.6,NUR,0xa8d8ff,0,.5,-17,6);for(let i=0;i<9;i++)b.sph(.12,.2,.12,NUR,0xcfe8ff,Math.sin(i*2.3)*.4,3.2+i%4*.25,-17+Math.cos(i*2.3)*.4,[0,0,0],3);b.nuqta(0,1.5,-17);
// selfi yozuvi
b.box(14.2,.5,1,TOSH,0x6f6a63,0,0,-7.6);b.box(14,.06,.06,NUR,LED,0,.5,-7.1);for(const f of[0,PI])b.at(0,0,-7.6,f,()=>b.text('KIBR KO‘CHA 24/7',1.35,'#ffc24a',0,.62,.14,0,13.4));
// yumaloq kiosklar
KIOSK.forEach(([t,x,z],i)=>b.at(x,0,z,x?-Math.sign(x)*.5:0,()=>{b.cyl(1.55,1.55,.15,TOSH,0x6f6a63,0,0,0,16);b.cyl(1.45,1.45,.95,SUVOQ,0xf3dfae,0,.15,0,16);b.cyl(1.47,1.47,.06,NUR,LED,0,1.04,0,16);b.cyl(1.62,1.62,.07,YOGOCH,TAXTA,0,1.1,0,16);b.cyl(.95,.95,1.35,SUVOQ,0xd9a868,0,1.15,-.2,12);for(let j=0;j<8;j++){const a=j*PI/4+.2;b.box(.07,1.4,.07,METAL,QORA,Math.sin(a)*1.42,1.15,Math.cos(a)*1.42)}b.cyl(1.75,1.62,.62,SUVOQ,0xf2ead6,0,2.5,0,20);b.cyl(1.5,1.5,.75,SUVOQ,[0x23483c,0x6e1f28,0x2f4a6a][i%3],0,3.12,0,16);b.cyl(1.6,1.6,.05,NUR,LED,0,2.46,0,16);b.text(t,.36,'#fff0c8',0,3.28,1.54,0,1.9);for(let j=0;j<4;j++)b.cyl(.07,.05,.18,SUVOQ,[0xf4f2ec,0xd8432c,0xe8b53a,0x3a8a58][j],-.5+j*.33,1.17,1.3,6);b.nuqta(0,2.3,1.5)}));
for(const s of[-1,1]){for(const[x,z]of[[10,-13],[10,-20],[22,-17]]){stol(b,s*x,z);(x+z)%2?ochiq(b,s*x,z+1.1,s>0?0xefe7d4:0x7a2430):soyabon(b,s*x+1.6,z,0x6e1f28)}mehmon(b,s*10-.85,-13,PI/2,s>0?0x2f4a6a:0xb8683a);mehmon(b,s*22+.85,-17,-PI/2,s>0?0x7a3a3a:0x3a5a42);for(const[x,z]of[[7,-24],[15,-16.5],[26,-22]]){b.box(.08,2.7,.08,METAL,QORA,s*x-1.6,0,z);b.box(.08,2.7,.08,METAL,QORA,s*x+1.6,0,z);b.box(3.2,.09,.1,NUR,0xffe0a0,s*x,2.62,z);b.nuqta(s*x,2.5,z)}for(let j=0;j<7;j++){b.box(.14,.6,.14,METAL,QORA,s*(8.6+j*4),0,-5.4);b.box(.16,.1,.16,NUR,LED,s*(8.6+j*4),.6,-5.4)}chiroq(b,s*9.6,-6.4);chiroq(b,s*30,-6);chiroq(b,s*12,-30);b.daraxt('chinor',s*13,-7.4,.66);b.daraxt('tut',s*24,-8,.62);b.daraxt('chinor',s*8,-33,.7);b.daraxt('oqqaragay',s*31,-35,.55);
shoda(b,s*13,s*24,4.6,-8);shoda(b,s*2,s*13,4.8,-7.8);
// bayroqchali shoda
for(let j=0;j<18;j++){const t=j/17;b.cyl(.005,.17,.34,SUVOQ,[0x4f9c5a,0xf4f1e6,0xd8432c,0xe8b53a][j%4],s*(8+t*14),4.3-Math.sin(t*PI)*.7,-12-t*10,3,{rx:PI})}}
// bolalar maydonchasi (x manfiy tomonda)
b.flat(17,26,YOL,0x5a8a4c,-43.5,-22);b.disc(4,SUVOQ,0xd8a24a,-43.5,-27);b.disc(2.2,SUVOQ,0x4a86b8,-43.5,-27);
b.at(-42,0,-19,0,()=>{for(const x of[-1,1])for(const z of[-1,1])b.box(.14,2.6,.14,YOGOCH,TAXTA,x,0,z);b.box(2.2,.12,2.2,YOGOCH,0xb87f42,0,1.3,0);b.box(.1,.6,2,YOGOCH,TAXTA,-1,1.4,0);b.cyl(.1,1.75,1,YOGOCH,0x4f8a4a,0,2.6,0,4,{ry:PI/4});b.box(.8,.08,3.2,METAL,0xe8b53a,0,.55,2.3,.42);for(const s of[-1,1])b.box(.06,.25,3.2,METAL,0xd8432c,s*.42,.6,2.3,.42);for(let j=0;j<5;j++)b.box(.9,.06,.12,YOGOCH,TAXTA,0,.2+j*.25,-1.7+j*.13)});
b.at(-48,0,-15,0,()=>{for(const s of[-1,1]){b.box(.1,2.5,.1,METAL,0x3f7ab0,s*1.6,0,-.5,-.18);b.box(.1,2.5,.1,METAL,0x3f7ab0,s*1.6,0,.5,.18);b.box(.03,1.7,.03,METAL,0x8c9094,s*.8-.2,.6,0);b.box(.03,1.7,.03,METAL,0x8c9094,s*.8+.2,.6,0);b.box(.5,.06,.24,YOGOCH,0xd8432c,s*.8,.55,0)}b.box(3.3,.1,.1,METAL,0x3f7ab0,0,2.35,0)});
// sport maydonchasi: basketbol halqasi va turniklar
b.flat(17,26,YOL,0x3f6f9c,43.5,-22);b.flat(15,.12,SUVOQ,0xf4f1e6,43.5,-22);for(const z of[-34.4,-9.6])b.flat(15,.12,SUVOQ,0xf4f1e6,43.5,z);for(const x of[36,51])b.flat(.12,24.8,SUVOQ,0xf4f1e6,x,-22);b.disc(2,SUVOQ,0xf4f1e6,43.5,-22,1.88);
b.at(42,0,-31.5,0,()=>{b.box(.2,3.6,.2,METAL,0x53585c,0,0,-.4);b.box(1.8,1.1,.08,SUVOQ,0xf4f3f0,0,2.9,0);b.box(.6,.45,.02,SUVOQ,0xd8432c,0,3.05,.05);b.cyl(.24,.24,.04,METAL,0xe0602a,0,3,.32,10,{open:1})});for(let i=0;i<3;i++)b.at(38.5+i*3.2,0,-11,0,()=>{for(const s of[-1,1])b.box(.09,2.1+i*.25,.09,METAL,0xe8b53a,s*.75,0,0);b.box(1.5,.06,.06,METAL,0xc9ced1,0,2.05+i*.25,0)});
for(const s of[-1,1])for(const z of[-10,-22,-34]){b.at(s*34.3,0,z+4,PI/2,()=>{b.box(1.9,.08,.5,YOGOCH,TAXTA,0,.42,0);b.box(1.9,.42,.08,YOGOCH,TAXTA,0,.55,-.24);for(const e of[-.8,.8])b.box(.07,.42,.45,METAL,QORA,e,0,0)})}}});
return out}
