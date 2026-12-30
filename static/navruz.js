// Navruz Mall savdo majmuasi (Mashrab ko'chasi, 2021-yil may): o'rtadagi katta maydonni uch tomondan o'ragan ikki qavatli korpuslar.
// Korpuslarning o'rni OpenStreetMap'dan; maydon tomoni (baland peshtoq, ekran, tishli ravoqli ayvonlar, lavhalar qatori) ochilish kunidagi suratlardan.
// Ko'cha tomoni va burchak minoralar loyiha rasmidan, orqa tomon, to'xtash joyi va ichkarisi taxminiy.
const PI=Math.PI,X=3289.75,Z=37.8,YAW=1.149-PI,C=Math.cos(YAW),S=Math.sin(YAW),W=(x,z)=>[X+x*C+z*S,Z-x*S+z*C];
const joy=(t,g,x,z,tur)=>{const at=W(x,z);return{t,g,tur,c:W(x*.6,-20),road:[3225.6,9],yaw:Math.atan2(at[0]-W(x*2,-60)[0],at[1]-W(x*2,-60)[1]),w:4,in:'Andijon shahri',at,go:W(0,64)}};
export const JOY=[joy('Navruz Mall savdo markazi','Savdo',0,-17.6,'mall'),joy('Navruz Mall kiyim do‘konlari','Savdo',29.2,14,'kiyim'),joy('Navruz Mall texnika do‘koni','Savdo',-29.2,2,'texnika'),joy('Navruz Mall kafelari','Savdo',-29.2,28,'choyxona')];
export function navruz({SUVOQ,SHISHA,METAL,YOL,TOSH,NUR,MAYSA,ASFALT,PANJARA,YOGOCH,CHIM}){const A=0xf3cd94,A2=0xdba768,A3=0xffe0ae,Q=0x5b4032,L=0xffb24d,H=12;
const LAV={ong:[['ABU DHABI','#e8e8ea','#17181c'],['CARPET HOUSE','#ffffff','#b3262e'],['IRIS','#3f2f86','#f2ede2'],['MUSAFFO','#ffffff','#2f8fd0'],['EVOS','#ffffff','#1f8a3d'],['BELLISSIMO','#ffffff','#b3202a'],['BEYEFENDI','#e9e4da','#2a2a2e'],['BARBEQUE BURGER','#f3e6cf','#1c1a1a']],chap:[['KOTON','#17181c','#e9d3ab'],['SUGAR PLUM','#ffffff','#7a4a86'],['MINISO','#ffffff','#c4222c'],['TERRA PRO','#e8e8ea','#2c2f34'],['KAFE','#ffffff','#8a5a30'],['BOLALAR DUNYOSI','#2f6fc0','#f2ede2'],['PARFYUM','#f3e6cf','#2a2a2e'],['OLTIN','#4a3208','#e2b64a']],mch:[['TEXNIKA','#c42a24','#e9d3ab'],['FLO','#1c1a1a','#f0c02c'],['SUGAR','#ffffff','#7a4a86']],mo:[['LC WAIKIKI','#24407f','#e9d3ab'],['PLAYPARK','#3a8a3a','#f6f0dc'],['ADIDAS','#ffffff','#17181c']]};
return[{n:'Navruz Mall',x:X,z:Z,yaw:YAW,r:125,d:[[0,-18,112,64]],old:[[0,-18,112,64],[0,49,112,3.6]],
c:[[0,-40,134,30,H],[-1.5,-66.5,73,23,H],[-71,14,74.5,54,H],[71,14,74.5,54,H],[-39,-19,10,12,H],[39,-19,10,12,H],[-10.6,-23,9.6,8,18],[10.6,-23,9.6,8,18],[-32.3,14,3.4,54,5],[32.3,14,3.4,54,5],[-25.5,-23.4,17,3.4,5],[25.5,-23.4,17,3.4,5],[0,20,6,36,.6],[-40,52,60,.5,1],[40,52,60,.5,1]],make(b){
// ---- yer: maydon plitkasi, ko'cha bo'yi, orqa va yon to'xtash joylari
b.flat(68,66,YOL,0xc2b49f,0,8);b.flat(222,12,YOL,0xb7aa97,0,46.6);for(const s of[-1,1]){b.flat(17,96,ASFALT,0x4c4d50,s*117,-6);b.flat(30,40,ASFALT,0x4c4d50,s*83,-34)}b.flat(222,28,ASFALT,0x4c4d50,0,-93);b.flat(40,24,ASFALT,0x4c4d50,-57,-67);b.flat(42,24,ASFALT,0x4c4d50,56,-67);
for(let i=0;i<54;i++)b.flat(.12,5,SUVOQ,0xf2f2ee,-66+i*2.5,-103);for(const s of[-1,1])for(let i=0;i<26;i++)b.flat(5,.12,SUVOQ,0xf2f2ee,s*122,-34+i*2.5);
for(let i=-3;i<=3;i++)if(i)b.flat(.5,62,YOL,0x9a7f66,i*8.6,8);for(let i=0;i<7;i++)b.flat(62,.5,YOL,0x9a7f66,0,-18+i*9);
// ---- korpuslar
const korpus=(w,d,x,z)=>{b.box(w,H,d,SUVOQ,A,x,0,z);b.box(w+1.1,.32,d+1.1,SUVOQ,A2,x,H-.2,z);b.box(w+.7,.3,d+.7,SUVOQ,A3,x,H-.62,z);b.box(w-1,.12,d-1,SUVOQ,0xa9a294,x,H+.1,z)};
korpus(134,30,0,-40);korpus(73,23,-1.5,-66.5);for(const s of[-1,1]){korpus(74.5,54,s*71.2,14);b.box(10,H-.7,12.4,SUVOQ,A,s*39,0,-19)}
for(const[x,z]of[[-50,-45],[-20,-44],[22,-46],[52,-42],[-80,8],[-60,24],[82,6],[62,26],[-10,-68]]){b.box(5,1.8,3,METAL,0xb9bdbe,x,H+.2,z);b.cyl(.9,.9,.3,METAL,0x6d7477,x-1,H+2,z,14)}
// ---- ayvonli yuz: pastda qo'sh ravoqlar, tepada keng tishli ravoq va yog'och panjara, soyabon, lavhalar yo'lagi
const yuz=(w,n,T,katta)=>{const q=w/n,P=katta?.72:.76;
b.box(w-.4,3.6,.1,SHISHA,0x4a3a2a,0,.3,.06);b.box(w-.4,3.4,.1,SUVOQ,0xa87c4c,0,5,.06);b.box(w,.12,3.4,YOGOCH,0x8a5a38,0,8.6,1.7);
b.wall(w,4.7,.55,Array.from({length:n*2},(_,i)=>({x:-w/2+q*(i+.5)/2,y:.02,w:Math.min(2.1,q*.36),h:3.3,a:3,n:8})),SUVOQ,A,0,0,3.4);b.box(w+.2,.42,3.7,SUVOQ,A3,0,4.6,1.7);b.box(w+.3,.14,.2,SUVOQ,A2,0,4.42,3.5);
b.wall(w,3.75,.5,Array.from({length:n},(_,i)=>({x:-w/2+q*(i+.5),y:.05,w:q*P,h:3.15,a:3,n:14})),SUVOQ,A,0,5,3.35);
for(let i=0;i<n;i++){const x=-w/2+q*(i+.5);b.box(q*P,.12,.16,YOGOCH,0x8a4f2e,x,5.95,3.05);b.box(q*P,.12,.12,YOGOCH,0x8a4f2e,x,5.12,3.05);for(let j=0,m=Math.round(q*P/.42);j<=m;j++)b.box(.09,.85,.09,YOGOCH,0x9a5c38,x+(j/m-.5)*q*P*.98,5.1,3.05);
b.box(q*P*.7,.1,.2,NUR,L,x,8.25,.3);b.box(1.5,2.5,.06,NUR,0x8a5a2c,x-q*.2,5.05,.14);b.box(1.5,2.5,.06,NUR,0x6a4a30,x+q*.2,5.05,.14)}
for(let i=0;i<=n;i++){const x=Math.max(-w/2+.4,Math.min(w/2-.4,-w/2+q*i));b.box(.2,.34,.2,NUR,L,x,5.35,3.5);b.box(.75,4.6,.2,SUVOQ,A3,x,0,3.42);b.box(.16,.3,.16,NUR,L,x,2.7,3.6);if(i%2)b.nuqta(x,5.6,3.8)}
// qiya soyabon
b.box(w+1,.16,4.5,SUVOQ,Q,0,9.02,1.95,.2);b.box(w+1,.2,.16,SUVOQ,0x453026,0,8.42,4.14);b.box(w,.1,.14,NUR,L,0,8.72,3.52);
// lavhalar
b.box(w,1.75,.3,SUVOQ,A3,0,9.75,.15);b.box(w,.12,.36,NUR,L,0,9.62,.24);b.box(w,.12,.5,NUR,L,0,11.32,.2);T.forEach(([t,f,g],i)=>{const e=w/T.length,m=Math.min(e*.8,t.length*.62+1.3),x=-w/2+e*(i+.5);b.box(m,1.15,.14,NUR,g,x,9.98,.34);b.text(t,.72,f,x,10.18,.44,0,m-.4)})};
b.at(-34,0,14,PI/2,()=>yuz(54,8,LAV.chap,1));b.at(34,0,14,-PI/2,()=>yuz(54,8,LAV.ong,1));b.at(-25.4,0,-25,0,()=>yuz(17,3,LAV.mch));b.at(25.4,0,-25,0,()=>yuz(17,3,LAV.mo));
for(const s of[-1,1])b.at(s*34,0,-19,-s*PI/2,()=>{b.box(5.6,3.6,.16,METAL,0x15171b,0,5.2,.08);b.box(4.4,1.2,.12,NUR,0xb3202a,0,3.4,.1);b.text('KIRISH',.6,'#ffffff',0,3.7,.2,0,3.4);b.box(2.4,2.7,.12,SHISHA,0x4a3a2a,0,.1,.08);b.box(9,.12,.4,NUR,L,0,9.62,.2)});
// ---- bosh peshtoq
b.box(19.4,18,7,SUVOQ,A,0,0,-25.7);b.wall(19.4,18,2.2,[{x:0,y:.02,w:11.6,h:9.2,a:3,n:18}],SUVOQ,A,0,0,-20);b.hoshiya({x:0,y:0,w:11.6,h:9.2,a:3,n:18},.95,.4,SUVOQ,A2,0,0,-20);b.box(20,.5,8,SUVOQ,A2,0,17.8,-24);
b.wall(12.4,9.6,.4,[-3.75,0,3.75].map(x=>({x,y:.02,w:2.9,h:5.3,a:3,n:10})),SUVOQ,A3,0,0,-21.7);for(const x of[-3.75,0,3.75]){b.box(3.2,5.4,.1,SHISHA,0x6a4a2a,x,0,-22.05);b.box(2.9,2.6,.06,NUR,0xb8813c,x,.2,-21.98);b.box(.1,2.7,.12,METAL,0x2c2622,x,0,-21.9);b.box(2.9,.1,.12,METAL,0x2c2622,x,2.75,-21.9)}for(const x of[-5.6,-1.88,1.88,5.6]){b.cyl(.2,.24,3,SUVOQ,A3,x,0,-21.5,12);b.box(.62,.34,.62,SUVOQ,A2,x,3,-21.5);b.box(.24,.24,.24,NUR,L,x,3.5,-21.35)}
b.box(15.2,1.35,.3,PANJARA,A2,0,16.1,-19.95);for(const s of[-1,1])b.box(1.35,7.4,.3,PANJARA,A2,s*6.92,8.9,-19.95);b.box(12.2,6.9,.5,METAL,0x101216,0,9.35,-19.85);
b.box(11.6,6.3,.06,NUR,0x1f7f9c,0,9.65,-19.58);b.box(11.6,1.5,.06,NUR,0x17506e,0,9.65,-19.55);b.text('NAVRUZ MALL',1.6,'#ffffff',0,12.6,-19.5,0,10);b.text('XUSH KELIBSIZ!',.95,'#ffe9b0',0,11,-19.5,0,9);b.text('ANDIJON',.8,'#bfe9f6',0,9.95,-19.5,0,6);
for(const s of[-1,1]){for(const x of[10.75,14.55]){b.box(2,19.8,5.6,SUVOQ,A,s*x,0,-22.4);b.box(2.2,.3,5.8,SUVOQ,A2,s*x,19.7,-22.4);b.box(.5,.3,.3,NUR,L,s*x,18.9,-19.5)}b.box(1.9,18.8,4.6,SUVOQ,A2,s*12.65,0,-22.6);b.box(1.2,17.6,.2,PANJARA,0xb98a4e,s*12.65,.6,-20.25);b.box(.1,17.6,.1,NUR,L,s*11.86,.6,-20.2);b.box(.1,17.6,.1,NUR,L,s*13.44,.6,-20.2);b.nuqta(s*12.65,17,-19)}
for(const x of[-6.4,-3.2,0,3.2,6.4]){b.box(.12,4.3,.12,METAL,0x6b6156,x,18.2,-20.6);b.box(.09,4.2,.09,METAL,0x6b6156,x,18.1,-21.4,.35)}for(const y of[19.9,22.4])b.box(13.2,.1,.1,METAL,0x6b6156,0,y,-20.6);b.text('NAVRUZ',3,'#fff3d6',0,20.1,-20.4,0,13.4);b.text('M  A  L  L',1.1,'#fff3d6',0,18.6,-20.4,0,8);b.text('NAVRUZ MALL',2.6,'#fff3d6',0,19.6,-21.6,PI,14);b.nuqta(0,21,-19.6);b.nuqta(-5,14,-19);b.nuqta(5,14,-19);
// ---- ko'cha tomoni: hoshiyali reklama taxtalari, o'rtada kichik peshtoq
const kocha=(w,t)=>{b.box(w,.12,.5,NUR,L,0,10.2,.2);b.box(w,.9,.2,PANJARA,A2,0,10.4,.1);b.box(w,.8,.25,TOSH,0x8b7356,0,0,.12);b.box(9.6,15,3,SUVOQ,A,0,0,.6);b.box(10,.4,3.5,SUVOQ,A2,0,14.9,.6);b.box(8.2,5.4,.16,PANJARA,0xb98a4e,0,8.6,2.12);b.box(6,2.3,.2,SUVOQ,A2,0,9.7,2.2);b.text('NAVRUZ',1.25,'#fff3d6',0,10.75,2.36,0,5.4);b.text(t,.7,'#ffd890',0,9.95,2.36,0,4);
b.hoshiya({x:0,y:0,w:4.6,h:6.6,a:3,n:12},.7,.4,SUVOQ,A2,0,0,2.1);b.fan({x:0,y:0,w:4.6,h:6.6,a:3,n:12},SHISHA,0x4a3a2a,0,0,2.16);b.box(3.4,2.7,.05,NUR,0xb8813c,0,.1,2.18);
for(const s of[-1,1]){b.box(1.8,16.4,3.4,SUVOQ,A,s*5.9,0,.9);b.box(2,.3,3.6,SUVOQ,A2,s*5.9,16.3,.9);const n=5,q=(w/2-10.4)/n;for(let i=0;i<n;i++){const x=s*(8.4+q*(i+.5));b.box(q*.82,7.6,.12,NUR,0xd98a34,x,1.5,.06);b.box(q*.76,7.4,.2,SUVOQ,A2,x,1.6,.12);b.box(q*.6,3.1,.1,NUR,[0xf2ede2,0xe4eef2,0xf4e2d6][i%3],x,5.5,.28);b.box(q*.6,3.1,.1,NUR,[0x2f6f8a,0xa83a3a,0x3a7a52,0xd09a3a,0x5a4a8a][(i+(s>0?2:0))%5],x,2,.28)}}
b.nuqta(0,4,3);for(const x of[-28,-16,16,28])b.nuqta(x,9,1)};
for(const s of[-1,1])b.at(s*71.2,0,41,0,()=>kocha(74.5,s<0?'A BLOK':'B BLOK'));
// yon va orqa tomonlar: ustunli sodda devor
const yon=w=>{const n=Math.round(w/7.4);b.box(w,.1,.4,NUR,L,0,10.2,.2);b.box(w,.8,.25,TOSH,0x8b7356,0,0,.12);for(let i=0;i<=n;i++)b.box(1,10.2,.4,SUVOQ,A3,-w/2+.5+(w-1)*i/n,0,.15);for(let i=0;i<n;i++){const x=-w/2+.5+(w-1)*(i+.5)/n;b.box(4.4,2.2,.1,SHISHA,0x4a4038,x,6.4,.06);if(i%3==1){b.box(3.2,3,.12,METAL,0x8d8a84,x,0,.08);b.nuqta(x,3.6,.6)}else b.box(4.4,2.2,.1,SHISHA,0x4a4038,x,1.6,.06)}};
for(const s of[-1,1]){b.at(s*108.45,0,14,s*PI/2,()=>yon(54));b.at(s*71.2,0,-13,PI,()=>yon(74.5));b.at(s*67,0,-40,s*PI/2,()=>yon(30))}b.at(-1.5,0,-78,PI,()=>yon(73));for(const[x,w]of[[-52.5,29],[51,32]])b.at(x,0,-55,PI,()=>yon(w));
// burchak minoralar: ochiq fonus va keng karniz
for(const x of[-105.5,-36.8,36.8,105.5])b.at(x,0,38.6,0,()=>{b.box(6,13.2,6,SUVOQ,A,0,0,0);b.box(6.7,.5,6.7,SUVOQ,A2,0,13.1,0);for(const r of[0,PI/2,PI,-PI/2])b.at(0,0,0,r,()=>{for(const s of[-1,1])b.box(.75,12,.12,PANJARA,0xd09a4e,s*1.5,.8,3.02);b.wall(5.4,5.4,.5,[{x:0,y:.7,w:3.1,h:4,a:3,n:10}],SUVOQ,A,0,13.6,2.7);b.box(3.1,.7,.1,PANJARA,A2,0,14.2,2.4);b.box(3.4,.1,.1,NUR,L,0,13.75,2.75)});b.box(4.4,.1,4.4,NUR,0xd9812e,0,18.5,0);for(const[i,h]of[[0,.5],[.45,.5],[.9,.45],[1.3,.3]].entries())b.box(5.8+h[0]*1.4,h[1],5.8+h[0]*1.4,SUVOQ,i%2?A3:A2,0,18.9+i*.48,0);b.nuqta(0,16,0)});
// ---- maydon: suv yo'li, sariq gulli egatlar, yosh daraxtlar
b.box(5.6,.5,35,TOSH,0xa79c8a,0,0,20);b.box(4.7,.05,34,SUVOQ,0x4f9db2,0,.5,20);for(let i=0;i<9;i++)for(const x of[-1.3,1.3])b.cyl(.02,.1,1.7+(i%3)*.5,NUR,0xe2f1f5,x,.5,5.5+i*3.6,5);b.cyl(.05,.24,5,NUR,0xe8f5f8,0,.5,20,7);
const ariq=(w,d,x,z)=>{b.box(w,.42,d,TOSH,0xb3a48c,x,0,z);b.box(w-.3,.2,d-.3,CHIM,0x55702c,x,.36,z);for(let i=0;i<w*d*.9;i++){const u=((i*.6180339)%1-.5)*(w-.5),v=((i*.7548777)%1-.5)*(d-.5);b.box(.26,.2,.26,SUVOQ,i%4?0xf2bf1e:0xf7dc5a,x+u,.52,z+v,i%3*.4,i%2*.5)}};
for(const s of[-1,1]){ariq(1.8,35,s*4.6,20);for(let i=0;i<4;i++){ariq(4.6,2,s*14,8+i*9);b.daraxt(['tut','archa','chinor','tut'][i],s*14,8+i*9,.42)}for(let i=0;i<6;i++){b.box(1.5,.5,1.5,TOSH,0xb3a48c,s*25.6,0,-8+i*9);b.daraxt(i%2?'tut':'chinor',s*25.6,-8+i*9,.4)}
for(const z of[-10,6,22,38]){b.lamp(s*19.6,z,4.8,0x3a3028);b.nuqta(s*19.6,4.7,z)}for(let i=0;i<5;i++){for(const e of[-.8,.8])b.box(.1,.44,.5,METAL,0x2b2724,s*8.6,0,6+i*7+e);b.box(.55,.08,2,YOGOCH,0x8a4f2e,s*8.6,.44,6+i*7)}for(const x of[8,14,20])b.daraxt('archa',s*x,-15.6,.34)}
// ko'cha panjarasi: tosh ustun va temir to'siq, oldida archalar
for(const s of[-1,1]){for(let i=0;i<=15;i++){const x=s*(10+i*4);b.box(.6,1.35,.6,TOSH,0xcbb795,x,0,52);b.box(.8,.16,.8,TOSH,0xb09a76,x,1.35,52);if(i<15){for(const y of[.35,1.05])b.box(3.4,.07,.07,METAL,0x3a332c,x+s*2,y,52);for(let j=0;j<8;j++)b.box(.05,.8,.05,METAL,0x3a332c,x+s*(.5+j*.42),.3,52)}}for(let i=0;i<7;i++)b.daraxt(i%2?'archa':'oqqaragay',s*(40+i*10.4),48.6,.42)}
for(const s of[-1,1])for(const z of[-88,-98])for(const x of[20,56]){b.lamp(s*x,z,5.6,0x3a3028);b.nuqta(s*x,5.6,z)}}}]}
