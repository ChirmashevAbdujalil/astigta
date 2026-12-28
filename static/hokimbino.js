// Hokimlik binolari ochiq matbuot suratlariga qarab qo'lda yasalgan (surat ko'chirilmagan, faqat ko'rib chamalangan). O'rni va eni xaritadan, bo'yi suratdan taxminiy.
// Suratda ko'rinmagan orqa va yon devorlar o'sha uslubda to'ldirilgan. Xo'jaobodning faqat kirish qismi suratda bor.
// Har biri: H — bo'yi, g — kirish eni, f(b,Q,w,d) — old tomoni +z. maydon — suratdagi yo'lka rangi
const PI=Math.PI;
// ---- umumiy qismlar
const kit=(b,{SUVOQ,SHISHA,METAL,TOSH,NUR,KOSHIN,CHIM})=>{const K={
// davlat gerbi, soddalashtirilgan: gardish, gulchambar, qush va quyosh
gerb(x,y,z,r,c=0xd2a53a,t=0xb8892c){b.cyl(r,r,.12,METAL,c,x,y,z,28,{rx:PI/2});b.cyl(r*.78,r*.78,.05,METAL,t,x,y,z+.12,28,{rx:PI/2});for(let i=0;i<16;i++){const a=i/16*PI*2;b.cyl(r*.12,r*.12,.06,METAL,c,x+Math.sin(a)*r*.86,y+Math.cos(a)*r*.86,z+.12,5,{rx:PI/2,open:0})}b.cyl(r*.3,r*.3,.06,METAL,c,x,y+r*.12,z+.15,14,{rx:PI/2});for(const s of[-1,1])b.box(r*.62,r*.16,.05,METAL,c,x+s*r*.32,y-r*.28,z+.16,0,s*.55)},
bayroq(x,y,z,h){b.cyl(.05,.08,h,METAL,0xdfe3e4,x,y,z,8);for(const[i,c]of[[0,0x1f93b8],[1,0xf2f2ee],[2,0x2f9e4a]])b.box(1.9,.4,.03,SUVOQ,c,x+1,y+h-.55-i*.42,z);for(const i of[1,2])b.box(1.9,.035,.035,SUVOQ,0xc22f2f,x+1,y+h-.145-i*.42,z)},
// deraza: ram rangi r, tik bo'laklar n; oq ramlisi tunda yonadi
oy(x,y,z,e,h,r,n=2,s=0x3a2a24,ry=0){b.at(x,y,z,ry,()=>{b.pane(e,h,SHISHA,s,0,0,.03);for(const X of[-1,1])b.box(.09,h,.16,SUVOQ,r,X*(e/2-.045),0,.02);for(const Y of[0,h-.09,h*.68])b.box(e,.09,.15,SUVOQ,r,0,Y,.02);for(let i=1;i<n;i++)b.box(.07,h,.15,SUVOQ,r,(i/n-.5)*e,0,.02)})},
kond(x,y,z){b.box(.85,.6,.36,SUVOQ,0xe9e9e4,x,y,z+.2);b.cyl(.22,.22,.02,METAL,0x7a7d7d,x,y+.3,z+.38,14,{rx:PI/2})},
// orqa va yon devor derazalari
atrof(w,d,y0,q,Q,e,h,r,s){for(let j=0;j<Q;j++){for(let i=0,k=Math.floor(w/4);i<k;i++)b.win(e,h,(i-(k-1)/2)*4,y0+j*q,-d/2-.03,PI);for(const S of[-1,1])for(let i=0,k=Math.floor(d/4);i<k;i++)K.oy(S*w/2,y0+j*q,(i-(k-1)/2)*4,e,h,r,2,s,S*PI/2)}},
zina(W,y,z,n,c,l=.36){for(let i=0;i<n;i++)b.box(W,y*(n-i)/n,l,TOSH,c,0,0,z+i*l+l/2)},
// yoy: W — oralig'i, r — ko'tarilishi, t — qalinligi, L — chuqurligi
yoy(x,y,z,W,r,t,L,k,c,n=14){const R=(W*W/4+r*r)/2/r,A=Math.asin(W/2/R),e=2*(R+t)*Math.sin(A/n)+.02;for(let i=0;i<n;i++){const a=((i+.5)/n*2-1)*A;b.box(e,t,L,k,c,x+R*Math.sin(a),y+r-R+R*Math.cos(a),z,0,-a)}},
shar(x,z,h=3.6){b.cyl(.05,.08,h,METAL,0x23262a,x,0,z,8);b.cyl(.15,.2,.3,METAL,0x23262a,x,0,z,8);for(const[a,e]of[[-.42,0],[.42,0],[0,.42]]){b.box(Math.abs(a)+.05,.05,.05,METAL,0x23262a,x+a/2,h-.1,z);b.sph(.25,.25,.25,NUR,0xf6f3ea,x+a,h+e+.12,z,[0,0,0],7)}b.nuqta(x,h,z)},
gul(x,z,c=0xc33a26){b.lathe([[.45,0],[.7,.2],[.75,.6],[.85,.72],[.7,.72]],SUVOQ,c,x,0,z,16);b.sph(.62,.3,.62,CHIM,0x3f6a2a,x,.72,z,[0,0,0],6);for(let i=0;i<7;i++)b.sph(.13,.13,.13,SUVOQ,0xd6283a,x+Math.sin(i*.9)*.42,.95,z+Math.cos(i*.9)*.42,[0,0,0],3)},
palma(x,z,h=1.1){b.cyl(.16,.24,h,SUVOQ,0x6d5a42,x,0,z,8);for(let i=0;i<14;i++)b.at(x,h,z,i*2.4,()=>{const e=.35+i%3*.3;b.box(.16,.02,1.3,CHIM,0x4f7a38,0,0,.6*Math.cos(e),-e);b.box(.3,.02,.7,CHIM,0x5c8a40,0,Math.sin(e)*1.2,1.45*Math.cos(e),.25)})},
kokarcha(x,z,h){b.cyl(.1,.14,.6,SUVOQ,0x5a4634,x,0,z,6);for(let i=0;i<9;i++){const q=i/9;b.cyl(.02,h*.27*(1-q)+.08,h*.2,CHIM,i%2?0x64807c:0x587470,x,.25+h*.86*q,z,9,{ry:i*.35})}},
eshik(e,h,y,z,s,r){b.box(e,h,.1,SHISHA,s,0,y,z);for(const X of[-e/2,-1.05,0,1.05,e/2])b.box(.1,h,.16,METAL,r,X,y,z+.02);for(const Y of[y+2.3,y+h-.1])b.box(e,.1,.16,METAL,r,0,Y,z+.02);for(const X of[-.18,.18])b.box(.05,1.1,.06,METAL,0xd9dcdc,X,y+.8,z+.12);b.nuqta(0,y+h-.3,z+1.6)}};return K};

// ---- Asaka: uch qavatli sariq-oq bino, chuqur katak, keng jigarrang derazalar, qizil poydevor
function asaka(b,Q,w,d){const{SUVOQ,SHISHA,TOSH}=Q,K=kit(b,Q),C=0xeadfca,R=0x5a2a20,F=d/2,H=12.6,p=w/12;
b.box(w,H,d-.7,SUVOQ,C,0,0,-.35);b.box(w+.3,1.5,d+.2,SUVOQ,0x8e2f35,0,0,0);b.box(w+.5,1.5,d+.3,SUVOQ,C,0,H-.3,0);b.box(w+.8,.18,d+.6,SUVOQ,0xd9cdb6,0,H+1.2,0);
for(let i=0;i<=12;i++){const x=(i-6)*p;b.box(.95,H-1.5,.8,SUVOQ,0xf0e7d4,x,1.5,F-.3)}for(let j=0;j<3;j++){const y=1.9+j*3.7;for(let i=0;i<12;i++){const x=(i-5.5)*p;if(!j&&Math.abs(x)<4.4)continue;K.oy(x,y,F-.62,p-1,2.45,R,3,0x4a2a26);if((i*7+j*5)%9==0)K.kond(x+.4,y-.72,F-.68)}b.box(w,.28,.62,SUVOQ,C,0,y+2.75,F-.4)}
K.atrof(w,d-.7,1.9,3.7,3,1.9,2.4,R,0x4a2a26);K.gerb(0,H+.45,F+.16,.75,0x8fa3ad,0x6f8792);K.bayroq(0,H+1.3,0,4.6);
// soyabon: osti pastga toraygan keng taxta
b.box(13.6,1.15,3.6,SUVOQ,0xe9dcc2,0,4.55,F+1.7);b.box(12.4,.3,3.3,SUVOQ,0xf3ece0,0,4.27,F+1.6);b.box(13.9,.3,3.9,SUVOQ,0xd98f74,0,5.7,F+1.7);b.text('ASAKA TUMAN HOKIMLIGI',.78,'#8fa9b8',0,4.71,F+3.56,0,10.4);
for(const x of[-4,4]){b.box(1,4.3,.8,SUVOQ,0xf3ece0,x,0,F+2.7);b.box(.12,3.1,.1,SUVOQ,C,x-.2,1.2,F+3.12);b.box(.12,3.1,.1,SUVOQ,C,x+.2,1.2,F+3.12)}
b.box(7,3.1,.1,SHISHA,0x4a5a52,0,1.05,F+2.6);for(const s of[-1,1])b.box(.1,3.1,2.6,SHISHA,0x4a5a52,s*3.4,1.05,F+1.3);K.eshik(7,3.1,1.05,F+2.7,0x2b3431,0xbcc2c2);b.box(9,1.05,3,TOSH,0xcfc9bd,0,0,F+1.5);
K.zina(6.6,1.05,F+3,5,0xe6e4de);for(const s of[-1,1]){b.box(1,1.1,2.2,TOSH,0x6a2f22,s*4,0,F+3.9);b.box(1.1,1.9,.5,TOSH,0x6a2f22,s*4,0,F+3.1);for(let i=0;i<5;i++)b.box(.8,.02,.36,TOSH,0x5a2f26,s*1.7,1.05*(5-i)/5,F+3.18+i*.36);K.palma(s*8.6,F+2.6)}}

// ---- Qo'rg'ontepa: oq uch qavat, juft ensiz derazalar, ko'kimtir metall karniz, baland zina
function qorgontepa(b,Q,w,d){const{SUVOQ,SHISHA,TOSH,METAL}=Q,K=kit(b,Q),C=0xeff1f7,L=0xdfe1e8,F=d/2,H=13.4,q=3.75,y0=2.75;
b.box(w,H,d,SUVOQ,C,0,0,0);b.box(w+.24,1.85,d+.24,TOSH,0x6d3428,0,0,0);b.box(w+.3,1.15,d+.3,SUVOQ,0x9fb6cb,0,H-.15,0);b.box(w+.6,.14,d+.6,METAL,0xc9d6e0,0,H+1,0);for(let i=0;i<=30;i++)b.box(.05,1.1,.05,SUVOQ,0x7e97ae,(i/30-.5)*w,H-.13,F+.18);
b.box(7.6,1.75,1,SUVOQ,0xa9bdcf,0,H-.15,F-.2);K.gerb(0,H+.75,F+.32,.85,0xa8643a,0x8a4c2a);K.bayroq(0,H+1.5,F-1,5.5);b.cyl(.12,.3,9,METAL,0xc14a3a,1.6,H,0,4);
const G=w/7.25;for(let g=-3;g<=3;g++)for(const s of[-1,1]){const x=g*G+s*1.6;for(let j=0;j<3;j++){if(!j&&!g)continue;const y=y0+j*q;b.box(1.6,.1,.3,SUVOQ,0xffffff,x,y-.1,F+.1);K.oy(x,y,F+.03,1.35,1.75,0xf7f7f5,1,0x33291f);if((g*5+j*3+s)%7==0)K.kond(x+.1,y-.75,F)}if(g)K.oy(x,.7,F+.14,1,.55,0xd8d5d0,1,0x2b2522)}
for(let g=-3;g<=3;g++){for(const s of[-1,1])b.box(.3,H-2.1,.16,SUVOQ,L,g*G+s*2.75,1.95,F+.06);b.box(.3,H-2.1,.16,SUVOQ,L,g*G,1.95,F+.06)}
K.atrof(w,d,y0,q,3,1.35,1.75,0xf7f7f5,0x33291f);
b.box(11,1.05,4.6,SUVOQ,0xf4f5f9,0,5.15,F+2.3);b.box(10.2,.35,4.2,SUVOQ,0xd9d8da,0,4.85,F+2.2);b.box(11.3,.16,4.9,SUVOQ,0x8f7f8c,0,6.2,F+2.3);b.text('QO‘RG‘ONTEPA TUMANI HOKIMLIGI',.72,'#7d6a52',0,5.32,F+4.66,0,10);
b.box(10.4,1.85,4.2,TOSH,0x8a4636,0,0,F+2.1);for(const s of[-1,1]){b.box(.9,3,.9,SUVOQ,C,s*4.5,1.85,F+3.3);b.box(.1,3,3,SHISHA,0x9fb4b4,s*4.4,1.85,F+1.6);b.box(.5,.7,.05,METAL,0x7a5a2a,s*4.5,3.1,F+3.78)}K.eshik(8,3,1.85,F+3.2,0x74898a,0xe6e8e6);
K.zina(8.2,1.85,F+4.2,11,0xc9b496,.34);for(const s of[-1,1]){b.box(.5,.5,4.4,TOSH,0xb99a78,s*4.35,.95,F+6,.42);b.box(.7,1.3,.7,TOSH,0xb99a78,s*4.35,0,F+8.2)}}

// ---- Paxtaobod: oq ikki qavat, yassi ustunchalar, o'rtasi baland, to'rtburchak ustunli soyabon
function paxtaobod(b,Q,w,d){const{SUVOQ,SHISHA,TOSH,METAL}=Q,K=kit(b,Q),C=0xeef1f5,F=d/2,H=9.2,R=0x4a3029;
b.box(w,H,d,SUVOQ,C,0,0,0);b.box(w+.2,1,d+.2,TOSH,0x574d4d,0,0,0);b.box(w+.6,.3,d+.6,SUVOQ,0xffffff,0,H-.9,0);b.box(w+.9,.22,d+.9,SUVOQ,0xffffff,0,H,0);
const M=5.2,L=w/2-M,n=5,p=L/n;for(const s of[-1,1])for(let i=0;i<n;i++){const x=s*(M+p*(i+.5));for(let j=0;j<2;j++){K.oy(x,1.6+j*3.6,F+.02,1.25,2.1,R,1,0x2c211e);if((i+j)%2)K.kond(x+.9,1.7+j*3.6,F)}const X=s*(M+p*(i+1)-(i==n-1?.35:0));b.box(.6,H-1.9,.24,SUVOQ,0xf8f9fb,X,1,F+.08);b.box(.85,.3,.36,SUVOQ,0xffffff,X,H-1.25,F+.1)}
K.atrof(w,d,1.6,3.6,2,1.25,2.1,R,0x2c211e);
b.box(2*M,H+3,d*.7,SUVOQ,C,0,0,F-d*.35+.9);b.box(2*M+.6,.3,d*.7+.6,SUVOQ,0xffffff,0,H+3,F-d*.35+.9);for(const s of[-1,1])b.box(1.5,H+3,.35,SUVOQ,0xf8f9fb,s*(M-.75),0,F+1);for(let y=1.4;y<H+3;y+=1.05)b.box(2*M+.02,.03,.02,SUVOQ,0xc9ced6,0,y,F+.91);
K.oy(0,6.4,F+.95,4.6,2.1,R,4,0x8fb0cc);b.box(4.8,.7,.3,SUVOQ,0x40383a,0,9,F+1);K.gerb(0,H+1.75,F+.92,.85,0xb9793a,0x8f5a28);K.bayroq(0,H+3.3,F-2,5);
const z=F+.9;b.box(10.4,1.1,3.7,SUVOQ,0xf3f5f8,0,4.5,z+1.8);b.box(10.8,.18,4,SUVOQ,0xffffff,0,5.6,z+1.8);b.text('TUMAN  HOKIMLIGI',.95,'#a8854f',0,4.575,z+3.7,0,9);
for(const s of[-1,1]){b.box(1,3.6,1,SUVOQ,0xf3f5f8,s*4.3,.9,z+2.9);b.nuqta(s*2.4,4.3,z+2)}K.eshik(7,3.5,.95,z+.06,0x2b1d1b,0x4a3029);b.box(10,.95,3.5,TOSH,0x4b4245,0,0,z+1.75);K.zina(6.8,.95,z+3.5,5,0xb5aba4,.33);for(const s of[-1,1])b.box(1.4,.95,1.4,TOSH,0x4b4245,s*4.2,0,z+4)}

// ---- Jalaquduq: ikki qavat, kulrang-ko'k metall ustun va karniz, tilla harfli peshtoq, chapda oldinga chiqqan qanot
function jalaquduq(b,Q,w,d){const{SUVOQ,SHISHA,TOSH,METAL}=Q,K=kit(b,Q),C=0xe6ddcf,M=0x9a9ea3,R=0x4b2a22,F=d/2,H=9.4;
b.box(w,H,d,SUVOQ,C,0,0,0);const kar=(W,D,x,z)=>{b.box(W+.1,1,D+.1,TOSH,0x5a2a26,x,0,z);b.box(W+.4,.95,D+.4,SUVOQ,M,x,H-.5,z);b.box(W+.7,.16,D+.7,METAL,0xced1d3,x,H+.45,z);b.box(W+.5,.12,D+.5,SUVOQ,0x7f8388,x,H-.62,z)};kar(w,d,0,0);
b.box(8,H,6,SUVOQ,C,-w/2+4,0,F+3);kar(8,6,-w/2+4,F+3);for(let j=0;j<2;j++){for(const z of[1.6,4.2])K.oy(-w/2+8,1.7+j*3.7,F+z,1.3,2,R,2,0x3a2622,PI/2);for(const x of[2.4,5.6])K.oy(-w/2+x,1.7+j*3.7,F+6,1.3,2,R,2,0x3a2622)}for(const x of[.5,7.5])b.box(1,H-1.5,.3,SUVOQ,M,-w/2+x,1,F+6.1);
const us=(x,W=1.05)=>{b.box(W,H-1.5,.35,SUVOQ,M,x,1,F+.15);b.box(W+.35,.7,.5,SUVOQ,0xa9adb1,x,H-1.35,F+.15)};for(const x of[-7.1,7.1,w/2-.6])us(x);
for(const[a,e]of[[-w/2+8,-7.6],[7.6,w/2-1.1]]){const k=Math.round((e-a)/3.1);for(let i=0;i<k;i++){const x=a+(e-a)*(i+.5)/k;for(let j=0;j<2;j++){K.oy(x,1.7+j*3.7,F+.02,1.3,2,R,2,0x3a2622);if((i*3+j)%4==1)K.kond(x+.7,2.2+j*3.7,F)}if(i)b.box(.22,H-1.6,.18,SUVOQ,0xf0e9dc,a+(e-a)*i/k,1,F+.06)}}
for(let i=0;i<4;i++)K.oy((i-1.5)*1.75,6.15,F+.02,1.5,1.35,R,2,0x3a2622);K.kond(4.6,6.3,F);
K.atrof(w,d,1.7,3.7,2,1.3,2,R,0x3a2622);K.bayroq(0,H+.6,0,5);
// peshtoq
b.box(14,1.55,3.6,SUVOQ,0xb0b2b4,0,4.35,F+1.8);b.box(14.3,.2,3.9,METAL,0xced1d3,0,5.9,F+1.8);b.box(13,.3,3.4,SUVOQ,0x8f9295,0,4.05,F+1.8);b.text('JALAQUDUQ TUMAN',.62,'#ecc557',0,5.24,F+3.64,0,7);b.text('HOKIMLIGI',.85,'#ecc557',0,4.425,F+3.64,0,6);
for(const s of[-1,1]){b.box(1.7,4.3,2.6,SUVOQ,0xb0b2b4,s*5.9,0,F+1.6);b.box(.5,.75,.05,METAL,0x6a5230,s*3.9,2.6,F+.3);b.box(2.2,1.5,3.6,TOSH,0xb8aa98,s*6,0,F+4);b.nuqta(s*2,3.9,F+2)}
b.box(9.6,3.1,.2,SUVOQ,0xf1ebdf,0,1.15,F+.1);K.eshik(6.4,3,1.15,F+.26,0x20302c,0x3a2622);b.box(11,1.15,3.4,TOSH,0xb3a795,0,0,F+1.7);K.zina(9.8,1.15,F+3.4,7,0xc0b4a2,.34);for(const s of[-1,1])for(const x of[9.5,14])K.shar(s*x+(s<0?2:0),F+5.4)}

// ---- Andijon shahri: kumushrang metall qoplama, derazalar orasida jigarrang boshli quvur ustunlar, pog'onali o'rta minora, yoyli soyabon
function andijonShahar(b,Q,w,d){const{SUVOQ,SHISHA,TOSH,METAL}=Q,K=kit(b,Q),C=0xc3c7cc,F=d/2,H=12.9,Z=0xb0893a;
b.box(w,H,d,SUVOQ,C,0,0,0);b.box(w+.24,1.7,d+.24,TOSH,0xa57a66,0,0,0);b.box(w+.5,1.7,d+.5,SUVOQ,0xc9cdd1,0,H-.1,0);b.box(w+.9,.2,d+.9,METAL,0xe2e6e9,0,H+1.6,0);b.box(w+.7,.4,d+.7,SUVOQ,0x4a4f56,0,H-.55,0);b.box(w+.9,.12,d+.9,SUVOQ,0xd3d7da,0,H-.65,0);
const A=5.4,k=9,p=(w/2-A)/k;for(const s of[-1,1])for(let i=0;i<k;i++){const x=s*(A+p*(i+.5));b.box(1.5,H-2.4,.1,SUVOQ,0xf1f2f2,x,1.7,F+.02);for(let j=0;j<3;j++)K.oy(x,2.25+j*3.45,F+.1,1.25,1.75,0x3c2a22,2,j?0x2a2420:0x8a6a44);const X=s*(A+p*(i+1)-(i==k-1?.4:0));b.box(.95,H-2.4,.16,SUVOQ,0xa9adb4,X,1.7,F+.04);b.cyl(.2,.2,H-3.2,METAL,0xb9bfc6,X,1.7,F+.34,10);b.box(.7,.5,.55,SUVOQ,0xb08f74,X,H-1.4,F+.3);b.box(.95,.3,.7,SUVOQ,0xc4a489,X,H-.95,F+.3)}
K.atrof(w,d,2.25,3.45,3,1.25,1.75,0x3c2a22,0x2a2420);
// o'rta minora
b.box(9.6,H+2.7,d+1.6,SUVOQ,0xcdd1d4,0,0,0);b.box(4,H+4.1-10.4,d+2.2,SUVOQ,0xd6dadd,0,10.4,0);b.box(9.9,.14,d+1.9,METAL,0xe6e9eb,0,H+2.7,0);b.box(4.2,.14,d+2.4,METAL,0xe6e9eb,0,H+4.1,0);const z=F+.8;
b.box(5.8,4.2,.3,SUVOQ,0x5e646b,0,7.7,z);b.box(4.7,2.2,.3,SHISHA,0x2f2a1c,0,7.9,z+.12);for(let i=0;i<=4;i++)b.box(.08,2.2,.12,METAL,Z,(i/4-.5)*4.7,7.9,z+.3);for(const y of[7.9,9.3,10.05])b.box(4.7,.08,.12,METAL,Z,0,y,z+.3);b.box(3.6,1.7,1.1,SUVOQ,0x4a4f56,0,10.4,z+.4);K.gerb(0,H+2.2,F+1.12,.8);K.bayroq(0,H+4.2,0,4.4);
// soyabon: yassi qanotlar va o'rtadagi yoy
const y=6.1;for(const s of[-1,1]){b.box(3.4,1.1,4.6,SUVOQ,0xc6cace,s*5.5,y,z+2.3);b.box(3.6,.14,4.8,METAL,0xe2e6e9,s*5.5,y+1.1,z+2.3);b.box(2.6,.4,4.2,SUVOQ,0xaeb3b9,s*5.2,y-.35,z+2.2);b.cyl(.42,.42,y-.3,METAL,0xb4bac0,s*4.8,0,z+3.6,18);b.cyl(.42,.42,y-.3,METAL,0xb4bac0,s*4.8,0,z+.7,14)}
K.yoy(0,y,z+2.3,8.2,1.55,.85,4.6,SUVOQ,0xcdd1d4);K.yoy(0,y-.1,z+2.3,8,1.5,.08,4.4,SHISHA,0x4a4a44);for(let i=0;i<4;i++)K.yoy(0,y-.2,z+.7+i*1.1,7.9,1.48,.08,.08,METAL,0x8f8a72,10);b.box(1.15,1.35,.5,SUVOQ,0xf4f4f2,0,y+1.4,z+4.5);
b.box(9,3.9,.1,SUVOQ,0x6d6250,0,1.7,z+.1);K.eshik(8,3.5,1.7,z+.2,0x2a2414,Z);b.box(10.6,1.7,3.6,TOSH,0x8f8580,0,0,z+1.8);K.zina(8.4,1.7,z+3.6,10,0x7a7472,.33);
for(const s of[-1,1]){b.box(.7,1.2,3.3,TOSH,0x9b8f88,s*4.6,0,z+5);K.kokarcha(s*8.6,z+5.4,4.6);b.daraxt('qaragay',s*18,z+6,.8);K.gul(s*8.2,z+9.2);b.bed(9,1.3,s*14.6,z+9)}}

// ---- Xonobod: oq plitka qoplama, o'rtada katta gerbli oltinrang koshin, ikki yonida qora shisha tirqish
function xonobod(b,Q,w,d){const{SUVOQ,SHISHA,TOSH,METAL,KOSHIN}=Q,K=kit(b,Q),C=0xf0f1f2,F=d/2,H=12.4,y0=1.5;
b.box(w,H,d,SUVOQ,C,0,0,0);b.box(w+.3,1.2,d+.3,TOSH,0xb6aea2,0,0,0);b.box(w+.5,1.9,d+.5,SUVOQ,0xf4f5f6,0,H-1.1,0);b.box(w+.8,.18,d+.8,METAL,0xdfe3e6,0,H+.8,0);b.box(w+.54,.08,d+.54,SUVOQ,0xc3c8cc,0,H-.15,0);
const A=11.4,k=7,p=(w/2-A)/k;for(const s of[-1,1])for(let i=0;i<k;i++){const x=s*(A+p*(i+.5));for(let j=0;j<3;j++){K.oy(x,y0+.4+j*3.4,F+.02,1.55,1.9,0xe8eaea,2,0x5a6066);b.box(1.7,.12,.9,SUVOQ,0xf7f8f8,x,y0+2.5+j*3.4,F+.4);if((i*5+j*3)%8==2)K.kond(x+.6,y0-.35+j*3.4,F)}b.box(.4,H-2.3,.5,SUVOQ,0xf7f8f8,s*(A+p*(i+1)-(i==k-1?.2:0)),1.2,F+.15)}
K.atrof(w,d,y0+.4,3.4,3,1.55,1.9,0xe8eaea,0x5a6066);
for(const s of[-1,1]){b.box(4.2,H+1.3,d+1.2,SUVOQ,0xf6f7f8,s*9.1,0,0);b.box(4.4,.16,d+1.5,METAL,0xdfe3e6,s*9.1,H+1.3,0);b.box(.95,H-2,.1,SHISHA,0x2f2c2c,s*8.6,1.9,F+.62);b.box(1.9,H-1.2,.3,SHISHA,0x3a3430,s*6,1.2,F+.1);for(let y=2.6;y<H;y+=1.4)b.box(1.9,.06,.1,METAL,0x6a625c,s*6,y,F+.28)}
b.box(10.4,H+.8,d+2.4,SUVOQ,0xf6f7f8,0,0,0);b.box(10.7,.16,d+2.7,METAL,0xdfe3e6,0,H+.8,0);for(let y=1.4;y<H+.6;y+=1.1)for(const s of[-1,1])b.box(1.6,.03,.02,SUVOQ,0xc3c8cc,s*4.4,y,F+1.21);
const z=F+1.2;b.box(7.2,8.6,.14,SUVOQ,0xcdb47c,0,4,z);for(let i=0;i<8;i++)for(let j=0;j<10;j++)if((i+j)%2)b.box(.86,.82,.05,SUVOQ,0xc8ac72,(i-3.5)*.9,4.05+j*.86,z+.11);K.gerb(0,9.7,z+.16,1.9,0xe6e8e8,0xa9b4b8);K.bayroq(0,H+1,0,5);
b.box(7.8,.35,1.6,SUVOQ,0xd9dcde,0,3.75,z+.7);K.eshik(7.2,2.7,1.05,z+.08,0x1f3a34,0xa8894a);b.box(13,1.05,2.4,TOSH,0xb9a184,0,0,z+1.2);K.zina(13,1.05,z+2.4,6,0xc4ac8e,.4);for(const s of[-1,1])b.box(9,.55,4.4,TOSH,0xb9a184,s*11,0,z+2.2)}

// ---- Andijon tumani: sarg'ish uch qavat, oq ustunchalar, feruza shisha yoyli soyabon, o'ngda gerbli qanot
function andijonTuman(b,Q,w,d){const{SUVOQ,SHISHA,TOSH,METAL}=Q,K=kit(b,Q),C=0xf3ebd6,O=0xf8f9fb,F=d/2,H=12.2,T=0x1fa39a;
b.box(w,H,d,SUVOQ,C,0,0,0);b.box(w+.24,1.3,d+.24,TOSH,0x9a938a,0,0,0);b.box(w+.3,1.5,d+.3,SUVOQ,O,0,H-.4,0);b.box(w+.7,.18,d+.7,SUVOQ,0xe6dfca,0,H+1.1,0);
const B=8.4,x0=-w/2+.4,x1=w/2-B,k=12,p=(x1-x0)/k,D=(x0+x1)/2;for(let i=0;i<=k;i++)b.box(.62,H-1.3,.35,SUVOQ,O,x0+i*p,1.3,F+.12);
for(let j=0;j<3;j++)for(let i=0;i<k;i++){const x=x0+(i+.5)*p;if(!j&&Math.abs(x-D)<2.7)continue;const y=1.95+j*3.45;b.box(1.95,.14,.32,SUVOQ,O,x,y-.14,F+.1);K.oy(x,y,F+.02,1.6,1.95,0xfbfbf8,2,0x7d8f98);if((i*5+j*7)%6==1)K.kond(x+.1,y-.8,F)}
K.atrof(w,d,1.95,3.45,3,1.6,1.95,0xfbfbf8,0x7d8f98);
// o'ng qanot: gerb va ko'k-feruza lavha
const X=w/2-B/2;b.box(B,H+1.6,3,SUVOQ,C,X,0,F+1.5);b.box(B+.4,.2,3.5,SUVOQ,O,X,H+1.6,F+1.5);for(const s of[-1,1])b.box(.7,H+1.4,.25,SUVOQ,O,X+s*(B/2-.35),0,F+3.05);K.gerb(X,H,F+3.05,1.05,0xdfe6e2,0x3a8f8c);b.box(6.2,8.6,.12,SUVOQ,0x7cc4c6,X,1.9,F+3.05);b.box(5.9,3.2,.05,SUVOQ,0xa9dcd9,X,7.1,F+3.13);['VATANIMIZ TAQDIRI','VA KELAJAGI','YO‘LIDA YANADA','HAMJIHAT BO‘LIB'].forEach((t,i)=>b.text(t,.62,'#2b5d63',X,9.5-i*1.25,F+3.24,0,5.4));K.bayroq(x1-1,H+1.2,F-1,4.5);
// soyabon
b.at(D,0,F,0,()=>{const y=6;for(const s of[-1,1]){b.box(2,1.05,4.2,SUVOQ,0xd9dbd6,s*4,y,2.2);b.box(2.2,.12,4.4,SUVOQ,0x2f8f86,s*4,y+1.05,2.2);for(const z of[.8,3.6]){b.cyl(.3,.32,y-2.2,SUVOQ,0xdfe6df,s*3.6,1.3,z,16);b.box(.75,.45,.75,SUVOQ,0xcbb98e,s*3.6,y-.95,z);b.box(1,.4,1,SUVOQ,0xd8c8a0,s*3.6,y-.45,z)}}
for(const z of[.35,4.05])K.yoy(0,y+.1,z,6.4,2.5,.75,.45,SUVOQ,0xe6e7e3);K.yoy(0,y+.15,2.2,6.3,2.45,.09,3.6,SHISHA,T);for(let i=0;i<4;i++)K.yoy(0,y+.02,.9+i*.8,6.2,2.42,.07,.07,METAL,0xcfe6da,10);
b.box(6.2,1.15,.08,SHISHA,0x8fcfc4,0,y-1,4);b.text('ANDIJON TUMANI',.46,'#f2dc9a',0,y-.42,4.08,0,5.2);b.text('HOKIMLIGI',.46,'#f2dc9a',0,y-.93,4.08,0,3.6);
b.box(5.2,4.6,.3,SUVOQ,0xc9ccc4,0,1.3,.15);b.box(4.3,3.9,.3,SUVOQ,0xa9ada6,0,1.3,.25);K.eshik(3.4,3.2,1.3,.45,0x1f2422,0x8f9692);b.box(9,1.3,4.6,TOSH,0xc4bfb4,0,0,2.3);K.zina(6.8,1.3,4.6,8,0xcac6bc,.36)})}

// ---- Xo'jaobod: kulrang-qumrang tosh qoplama, oq derazalar, keng shisha dahliz, ko'k harfli soyabon
function xojaobod(b,Q,w,d){const{SUVOQ,SHISHA,TOSH,METAL}=Q,K=kit(b,Q),C=0xb5b3ab,L=0xc6c4bb,F=d/2,H=11.9;
b.box(w,H,d,SUVOQ,C,0,0,0);b.box(w+.24,1.1,d+.24,TOSH,0x4f4f52,0,0,0);b.box(w+.5,.9,d+.5,SUVOQ,L,0,H-.2,0);b.box(w+.8,.18,d+.8,SUVOQ,0xe0dac8,0,H+.7,0);for(let y=1.7;y<H-.4;y+=.62)b.box(w+.03,.04,d+.03,SUVOQ,0xa39d8c,0,y,0);
const k=18,p=w/k;for(let i=0;i<=k;i++)if(i%2==0)b.box(.75,H-1.3,.3,SUVOQ,L,(i-k/2)*p-(i==k?.38:i?0:-.38),1.1,F+.1);
for(let j=0;j<3;j++)for(let i=0;i<k;i++){const x=(i-(k-1)/2)*p;if(!j&&Math.abs(x)<8)continue;const y=1.75+j*3.4;for(const s of[-1,1])b.box(.18,2.25,.22,SUVOQ,0x9a8f78,x+s*.95,y-.1,F+.08);b.box(2.08,.18,.22,SUVOQ,0x9a8f78,x,y+2.1,F+.08);b.box(2.2,.14,.36,SUVOQ,0xe6e2d6,x,y-.16,F+.12);K.oy(x,y,F+.02,1.7,2.05,0xf8f8f5,2,0x7f95a3)}
K.atrof(w,d,1.75,3.4,3,1.7,2.05,0xf8f8f5,0x7f95a3);K.bayroq(0,H+.8,0,4.6);
// shisha dahliz
b.box(15.6,1.3,5,SUVOQ,0xe6dfc6,0,4.5,F+2.4);b.box(15.9,.16,5.3,SUVOQ,0xf3eedb,0,5.8,F+2.4);b.box(14.6,.45,4.6,SUVOQ,0xd9cfae,0,4.1,F+2.3);b.text('XO‘JAOBOD  TUMAN  HOKIMLIGI',1.02,'#1f35a8',0,4.64,F+4.95,0,14);
b.box(13.4,3.5,.08,SHISHA,0xa9c0c4,0,.6,F+4.3);for(const s of[-1,1])b.box(.08,3.5,4.2,SHISHA,0xa9c0c4,s*6.7,.6,F+2.2);for(const x of[-6.7,-3.4,3.4,6.7])b.box(.09,3.5,.14,METAL,0xc9ced1,x,.6,F+4.34);K.eshik(6.6,3.4,.6,F+4.36,0x5a7078,0xdfe3e4);for(const x of[-5,-1.7,1.7,5])b.nuqta(x,3.9,F+3);
b.box(16.4,.6,6,TOSH,0xd9d2c8,0,0,F+3);for(let i=0;i<3;i++){b.box(16.4+(3-i)*.7,.2*(3-i)-.02,.45,TOSH,i%2?0x8a6a5e:0xb39a8c,0,0,F+6.2+i*.45)}}

// ---- oldidagi maydon: suratdagidek yo'lka, maysa, sharli chiroqlar (qolgan tafsilotlar taxminiy)
export function maydon(b,Q,A,w,d,Y){const{YOL,MAYSA,CHIM,METAL,SUVOQ}=Q,K=kit(b,Q),F=d/2,X0=A.siljish??0,g=A.g,[t,t2]=A.tosh??[0xb7aea2];b.flat(w+6,Y+1,YOL,t,0,F+Y/2+.5);if(Y<14){for(const s of[-1,1])K.shar(s*(g/2+1.6),F+Math.min(6,Y+.4));return}
const e=Math.min(g*.62,9)/2,z0=F+9,D=Y-10;if(t2){for(const s of[-1,1])b.flat(1.5,D,YOL,t2,X0+s*(e-.75),z0+D/2);for(let i=0;i<Math.floor(D/4.5);i++)b.flat(2.4,2.2,YOL,t2,X0,z0+2+i*4.5)}
for(const s of[-1,1]){const a=e+1.2-s*0,L=w/2-s*X0-a,x=X0+s*(a+L/2);b.flat(L,D,MAYSA,0x5f7434,x,z0+D/2);if(A.butazor)b.box(1.1,1,D,CHIM,0x55603a,X0+s*(e+1),0,z0+D/2);else b.bed(1.4,D-1,X0+s*(e+1.1),z0+D/2);
for(let i=0,k=Math.floor(L/6.5);i<k;i++){b.daraxt(['oqqaragay','archa','qaragay'][i%3],X0+s*(a+3+(i+.3)*6.3),z0+D*(i%2?.3:.72),[.62,.55,.6][i%3]);b.sph(.8,.65,.8,CHIM,0x4c6330,X0+s*(a+2+i*6.3),.45,z0+D*(i%2?.8:.2),[0,0,0],7)}
for(let z=z0;z<F+Y;z+=9)K.shar(X0+s*(e+2.3),z);for(let i=0;i<2;i++){const x1=X0+s*(e-.3),z=z0+4+i*8;if(z<F+Y-2){for(const q of[-.7,.7])b.box(.4,.44,.08,METAL,0x2b2f33,x1,0,z+q);b.box(.46,.07,1.8,SUVOQ,0x8a5a34,x1,.44,z)}}}}

export const BINO={'Asaka tumani':{H:13.8,g:13.6,f:asaka},'Qo‘rg‘ontepa tumani':{H:14.4,g:11,f:qorgontepa,tosh:[0xb5a99c]},'Paxtaobod tumani':{H:9.4,g:10.6,f:paxtaobod},'Jalaquduq tumani':{H:9.9,g:14.4,f:jalaquduq,tosh:[0xa9a7a4],c:w=>[[-w/2+4,6.5+3,8,6,9.9]]},'Andijon shahar':{H:14.6,g:14.5,f:andijonShahar,tosh:[0xb0aaa4,0xa67c74]},'Xonobod shahri':{H:13.3,g:13,f:xonobod,tosh:[0xa9a49c,0xa67870],butazor:1},'Andijon tumani':{H:13.4,g:10,f:andijonTuman,siljish:-4,tosh:[0xe6ded0,0xd2aca6]},'Xo‘jaobod tumani':{H:12.6,g:16,f:xojaobod,tosh:[0xb7aea2]}};
