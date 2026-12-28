// Tuman markazlaridagi taniqli joylar, ochiq suratlarga qarab qo'lda yasalgan (surat ko'chirilmagan, o'lchamlar suratdan chamalangan):
// Shahrixon tumani hokimligi (2024), Marhamat tumani kirish belgisi va tank yodgorligi, Xonobod vokzali va "Yashil makon" stelasi.
// Shahrixon hokimligi va vokzalning o'rni xaritadan; belgi, tank va stelaning aniq o'rni taxminiy.
const PI=Math.PI,OQ=0xf3f1ea,GIL=0x8a3f2c;
// ---- Shahrixon tumani hokimligi: ikki qavatli oq bino, boshidan oxirigacha cho'zilgan ensiz derazalar, to'rt ustunli soyabon
export function shahrixon(b,{SUVOQ,SHISHA,METAL,TOSH,NUR,GISHT,CHIM},w,d){const H=8.6,F=d/2,ko=0x1f3f66;
b.box(w,H,d,SUVOQ,OQ,0,0,0);b.box(w+.3,.85,d+.3,GISHT,GIL,0,0,0);b.box(w+.5,.4,d+.5,SUVOQ,0xfaf8f2,0,H,0);for(const y of[7.7,7.95])b.box(w+.06,.07,d+.06,SUVOQ,0xcfcabd,0,y,0);
b.box(9.4,H+1.1,d+1.1,SUVOQ,OQ,0,0,0);b.box(9.8,.35,d+1.5,SUVOQ,0xfaf8f2,0,H+1.1,0);
// deraza: ko'k shisha, oq panjara; e — eni, n — tik bo'laklar
const oyna=(x,y,z,e,h,n,ry=0)=>b.at(x,y,z,ry,()=>{b.box(e,h,.1,SHISHA,0x3a6f96,0,0,.03);for(let i=0;i<=n;i++)b.box(.09,h,.14,SUVOQ,0xf7f7f4,(i/n-.5)*e,0,.06);for(let j=0;j<=4;j++)b.box(e+.09,.09,.14,SUVOQ,0xf7f7f4,0,j*h/4-.045*(j>3?2:0),.06)});
const L=(w-9.4)/2;for(const s of[-1,1]){const e=s<0?1.55:2.5,k=s<0?Math.floor(L/2.9):Math.floor(L/4.1);for(let i=0;i<k;i++)oyna(s*(4.7+L*(i+.5)/k),1.05,F,e,6.3,s<0?3:4)}
oyna(0,5.2,F+.55,6.2,3.7,6);for(const s of[-1,1])oyna(s*3.9,1.05,F+.55,1.1,6.3,2);
for(let i=0,k=Math.floor(w/3.6);i<k;i++)oyna((i-(k-1)/2)*3.6,1.05,-F-(Math.abs(i-(k-1)/2)*3.6<5?.55:0),1.7,6.3,3,PI);
for(const s of[-1,1])for(let i=0,k=Math.floor(d/3.6);i<k;i++)oyna(s*w/2,1.05,(i-(k-1)/2)*3.6,1.7,6.3,3,s*PI/2);
// soyabon
b.box(9.2,1.35,4.4,SUVOQ,OQ,0,3.7,F+2.7);b.box(9.7,.22,4.9,SUVOQ,0xfaf8f2,0,5.05,F+2.7);for(const x of[-4,4])for(const z of[1.4,4.5])b.box(.62,3.7,.62,SUVOQ,OQ,x,0,F+z);for(const x of[-4,4])b.box(.72,.8,.72,GISHT,GIL,x,0,F+4.5);
for(let i=0;i<4;i++)b.box(9.2-i*.2,.16,4.6-i*.4,TOSH,0x6d655d,0,i*.16,F+2.7);
b.text('SHAHRIXON',.72,'#1f3f66',-.4,4.42,F+4.94,0,5.6);b.text('TUMANI HOKIMLIGI',.42,'#1f3f66',-.4,3.86,F+4.94,0,6);
b.box(2.6,2.7,.12,SHISHA,0x9a8f3a,0,.64,F+.62);b.box(2.2,2.4,.05,NUR,0x8a8a3a,0,.7,F+.6);for(const x of[-1.4,0,1.4])b.box(.12,2.8,.16,METAL,0xe8eaea,x,.64,F+.66);b.nuqta(0,3.2,F+2.7);
for(const x of[-9,-6,6,9]){b.lathe([[.3,0],[.75,.55],[.85,.75],[.7,.75]],SUVOQ,0xc4683c,x,0,F+3.2,14);b.sph(.6,.45,.6,CHIM,0x4a6b2a,x,.9,F+3.2,[0,0,0],6)}}
export function tumanjoy({SUVOQ,SHISHA,METAL,YOL,TOSH,NUR,MAYSA,KOSHIN,PANJARA,CHIM}){const out=[];
// ---- Marhamat tumani kirish belgisi: uchta ravoq va jigarrang lavha
const QORA=0x3a2622;out.push({n:'Marhamat tumani belgisi',x:21667,z:20643,yaw:.68,r:13,d:[[0,0,9,5]],old:[[0,1,10,6]],c:[[0,0,14,1.4,8]],make(b){
b.flat(20,12,YOL,0xb08a7c,0,2);b.box(17,.4,3,TOSH,0x2f2b2a,0,0,0);
for(const[x,W,H]of[[0,4,10.6],[-4.3,2.9,7.8],[4.3,2.9,7.8]]){b.hoshiya({x:0,y:0,w:W-1.3,h:H-1,a:1},.62,.7,SUVOQ,0xf6f6f3,x,.4,-.35);b.hoshiya({x:0,y:0,w:W-1.55,h:H-1.15,a:1},.16,.86,SUVOQ,QORA,x,.4,-.43);b.hoshiya({x:0,y:0,w:W-.1,h:H-.42,a:1},.12,.86,SUVOQ,QORA,x,.4,-.43);for(const z of[-.06,.06])b.fan({x:0,y:0,w:W-1.5,h:H-1.1,a:1},PANJARA,0xe9e7e0,x,.4,z);b.nuqta(x,H*.6,1)}
const lav=(g,c,z,t)=>{b.box(12-2*g*0,2.5+g*2,t,SUVOQ,c,0,2.1-g,z);for(const s of[-1,1])b.cyl(1.25+g,1.25+g,t,SUVOQ,c,s*6,3.35,z-t/2,24,{rx:PI/2})};lav(.16,0xf6f6f3,0,1.1);lav(0,QORA,0,1.24);
for(const s of[1,-1]){b.text('MARHAMAT',1.35,'#2a35e8',0,3.05,s*.66,s>0?0:PI,9.6);b.text('TUMANI',.72,'#2a35e8',0,2.24,s*.66,s>0?0:PI,4.4)}
b.bed(16,1.5,0,2.3);b.bed(6.4,1.3,0,5.3);for(const s of[-1,1])b.bed(4,1.3,s*7,5.3)}});
// ---- Marhamat: marmar supadagi tank yodgorligi
out.push({n:'Marhamat tank yodgorligi',x:21704,z:20590,yaw:.68,r:13,d:[[0,0,8,6]],old:[[0,0,9,7]],c:[[0,0,9.6,5.4,4]],make(b){const Y=0x9fc08a,Q=0x23221f,y=1.7;b.flat(18,13,YOL,0xb9a594,0,0);
b.box(9.6,y,5.4,TOSH,0xc9c4b8,0,0,0);b.box(9.9,.14,5.7,TOSH,0xaaa598,0,y,0);
for(const s of[-1,1]){b.box(6.1,.26,.62,METAL,Q,0,y+.16,s*1.42);b.box(5.9,.2,.62,METAL,Q,0,y+.98,s*1.42);for(const e of[-1,1])b.box(.95,.16,.62,METAL,Q,e*3.2,y+.62,s*1.42,0,e*.8);
for(let i=0;i<5;i++)b.cyl(.42,.42,.5,METAL,0x34332f,-2.3+i*1.12,y+.62,s*1.42-.25,14,{rx:PI/2});for(const e of[-1,1])b.cyl(.32,.32,.5,METAL,0x34332f,e*3.15,y+.78,s*1.42-.25,12,{rx:PI/2});b.box(6.7,.07,.75,SUVOQ,Y,0,y+1.24,s*1.42)}
b.box(5.9,.72,2.2,SUVOQ,Y,0,y+.55,0);b.box(1.2,.62,2.2,SUVOQ,Y,-2.9,y+.62,0,0,-.55);b.sph(1.45,.78,1.3,SUVOQ,Y,-.35,y+1.32,0,[0,0,0],12);b.cyl(.36,.4,.24,SUVOQ,Y,-.1,y+2,-.4,12);b.cyl(.36,.36,.16,SUVOQ,Y,-.4,y+2,.5,12);
b.cyl(.09,.12,5.4,SUVOQ,Y,-1.5,y+1.62,0,10,{rz:PI/2-.14});b.cyl(.04,.04,1.5,METAL,Q,.1,y+2.35,-.4,6,{rz:1.1});b.cyl(.22,.22,1.3,SUVOQ,Y,2.9,y+1.45,0,10,{rx:PI/2});
for(const[x,z]of[[-7,-4.6],[-3.5,-4.6],[0,-4.6],[3.5,-4.6],[7,-4.6],[-7,4.6],[-3.5,4.6],[0,4.6],[3.5,4.6],[7,4.6]]){b.cyl(.07,.07,1,METAL,0xf0f0ee,x,0,z,7);b.sph(.1,.1,.1,METAL,0xf0f0ee,x,1.02,z,[0,0,0],5);if(x<7)for(let i=0;i<9;i++){const u=i/8;b.box(.44,.07,.07,METAL,0x1f1f1f,x+.2+u*3.1,.86-Math.sin(u*PI)*.42,z,0,-Math.atan(Math.cos(u*PI)*.43))}}
b.bed(12,1.4,0,5.9)}});
// ---- Xonobod: chorraha yonidagi "Yashil makon" stelasi — ichga egilgan uch qirrali minora, uchida panjara globus
out.push({n:'Xonobod stelasi',x:34385,z:-41700,yaw:.5,r:17,d:[[0,0,14,14]],old:[[0,0,15,15]],c:[[0,0,7,7,14]],make(b){b.disc(14,MAYSA,0x5f7434,0,0);b.disc(9.4,YOL,0xb4aea5,0,0,7.4);const H=17,R=t=>.16+5.4*(1-t)**2.3;
b.lathe(Array.from({length:15},(_,i)=>[R(i/14),1+i/14*H]),SUVOQ,0xdfe3e6,0,0,0,3);b.cyl(6.6,7.2,1,TOSH,0x8d8478,0,0,0,28);b.cyl(6.4,6.4,.9,CHIM,0x3a5830,0,.4,0,28,{open:1});
for(const t of[0,1,2]){const a=PI/3+t*PI*2/3;b.at(0,0,0,a,()=>{const N=y=>R((y-1)/H)*.5+.1;// yassi yuz ustidagi daraxt belgisi
b.box(.34,2.6,.1,SUVOQ,0x2f6a3c,0,2.6,N(3.9)+.1,-.32);for(const[x,y,r]of[[0,6.6,.62],[-.62,5.9,.55],[.62,5.9,.55],[-.95,5.1,.5],[.95,5.1,.5],[0,5.5,.6],[-.4,7.1,.42],[.4,7.1,.42]])b.sph(r*.62,r,.07,SUVOQ,0x2f7a42,x*.8,y,N(y)+.12,[-.2,0,0],6);b.text('Yashil makon',.62,'#2f7a42',0,2.15,N(2.2)+.45,0,4.6)})}
for(const[x,z]of[[0,0],[PI/2,0],[PI/2,PI/2],[PI/2,PI/4],[PI/2,-PI/4]])b.at(0,H+2.05,0,z,()=>b.cyl(.95,.95,.07,METAL,0x3a4046,0,x?0:-.03,x?-.03:0,22,{open:1,rx:x}));b.cyl(.05,.05,2,METAL,0x3a4046,0,H+1,0,6);
for(let i=0;i<14;i++){const a=i*PI/7;b.cyl(.09,.12,.8,TOSH,0x4a4540,Math.sin(a)*11.5,0,Math.cos(a)*11.5,8);b.sph(.26,.26,.26,NUR,0xf6efe0,Math.sin(a)*11.5,1,Math.cos(a)*11.5,[0,0,0],7);b.sph(.7,.75,.7,CHIM,0x3a5830,Math.sin(a+.22)*12.6,.5,Math.cos(a+.22)*12.6,[0,0,0],6)}b.nuqta(0,6,7)}});
// ---- Xonobod vokzali: past qanot, o'rtasida ko'k shishali baland qism
out.push({n:'Xonobod vokzali',x:34046,z:-41647,yaw:2.204,r:34,d:[[0,0,25,11]],old:[[0,16,25,9]],c:[[0,0,46,13,6]],make(b){const c=0xe6cf9c,o=0xf0e2bd,F=6.5,k=0x3f8ec4;b.flat(50,17,YOL,0xc3bcb0,0,F+8.5);
b.box(46,5.4,13,SUVOQ,c,0,0,0);b.box(46.4,1.1,13.4,TOSH,0x6d4438,0,0,0);b.box(47,1.5,14.2,SUVOQ,o,0,5.4,0);b.box(47.06,.42,14.26,KOSHIN,0x24507f,0,5.95,0);b.box(47.3,.2,14.5,SUVOQ,o,0,6.9,0);
b.box(19,8.8,14.6,SUVOQ,c,2,0,.6);for(const x of[-3,7]){b.box(8.6,1.5,16.4,SUVOQ,o,x,8.8,.8);b.box(8.9,.22,16.7,SUVOQ,o,x,10.3,.8);b.box(7,3,.16,SHISHA,k,x,5.3,F+1.44);b.box(7,3,.16,SHISHA,k,x,1.4,F+1.44);for(const s of[-1,1])b.box(.75,8.8,1.5,SUVOQ,o,x+s*3.9,0,F+1.9)}
b.text('XONOBOD',1.35,'#1c74bd',-3,10.75,F+2.4,0,8);b.text('VOKZAL',1.35,'#1c74bd',7,10.75,F+2.4,0,8);b.text('XONOBOD VOKZALI',1.2,'#1c74bd',2,7.4,-7.2,PI,16);
for(const s of[-1,1])for(let i=0;i<4;i++){const x=s<0?-20.5+i*3.9:13.6+i*2.7;b.box(2,1.5,.1,SHISHA,k,x,2,F+.03);b.box(2.2,.12,.2,SUVOQ,o,x,1.85,F+.03);b.box(2,1.5,.1,SHISHA,k,x,2,-F-.03)}
b.box(10,.95,4,TOSH,0x6d4438,2,0,F+3.4);for(let i=0;i<5;i++)b.box(10,.19*(5-i),.36,TOSH,0x8d8478,2,0,F+5.55+i*.36);for(const x of[-2.9,6.9])for(const y of[1.5,1.9])b.box(.06,.06,4,METAL,0xc9ced1,x,y,F+3.4);
for(const x of[-15,-9,13,18]){for(const e of[-.7,.7])b.box(.4,.44,.08,METAL,0x2b2f33,x+e,0,F+4);b.box(1.8,.07,.46,SUVOQ,0x8a5a34,x,.44,F+4)}for(const x of[-21,-7,11,22]){b.lamp(x,F+12,4.6);b.nuqta(x,4.4,F+12)}
for(const s of[-1,1]){b.flat(15,6,MAYSA,0x5f7434,s*16.5,F+20);for(let i=0;i<4;i++)b.daraxt(['oqqaragay','tut','archa','oqqaragay'][i],s*(10.5+i*4),F+20,[.6,.9,.45,.55][i])}}});
return out}
