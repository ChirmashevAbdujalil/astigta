// Ko'cha bilan binolar orasi: mahalla devorlari va darvozalari, tapchan, o'rindiq, hovlida turgan mashinalar; daraxt, buta va gullar.
// Joylari taxminiy: xaritadagi yo'l va binolar oralig'idan hisoblanadi, har safar bir xil chiqadi.
import {YV} from './mat.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {Usta,MAT} from './nishon.js';
import {niqob} from './kocha.js';
import {darvoza} from './darvoza.js';
import {buyumlar} from './buyum.js';
import {mashina} from './mashina.js';
const PI=Math.PI,SUVOQ=0,GISHT=1,METAL=4,YOL=10,YOGOCH=12,TOSH=14;
const tas=s=>{s=(Math.abs(s)|0)%2147483646+1;return()=>(s=s*16807%2147483647)/2147483647};
// ---- ko'kat: katakdagi bo'sh joylarga daraxt, buta va gul. c — city.js yordamchilari
export function*yashil(t,atrof,c,level){const L=[],r=tas(t.i*7919+t.j*104729+5),m=niqob(t,atrof,c.bino,k=>c.ex(k)+.3).slice(),B=t.c.B,bosh=(x,z,q)=>{for(let a=0;a<8;a++){const i=x+1+Math.cos(a*.785)*q|0,j=z+1+Math.sin(a*.785)*q|0;if(i<0||j<0||i>251||j>251||m[j*252+i])return false}return!m[(z+1|0)*252+(x+1|0)]};yield;
const zich=t.b.length,KT=32,NK=8,uy=Array.from({length:NK*NK},()=>[]),kt=v=>Math.max(0,Math.min(NK-1,v/KT|0));for(const i of t.b){const x=B.x[i]+t.c.x-t.x,z=B.z[i]+t.c.z-t.z;uy[kt(z)*NK+kt(x)].push([x,z,B.k[i]])}
const yaqin=(x,z)=>{let d=1e9,k=0;const a=kt(x),b=kt(z);for(let e=0;e<3&&d>e*KT*(e*KT);e++)for(let j=Math.max(0,b-e);j<=Math.min(NK-1,b+e);j++)for(let i=Math.max(0,a-e);i<=Math.min(NK-1,a+e);i++){if(Math.max(Math.abs(i-a),Math.abs(j-b))!=e)continue;for(const u of uy[j*NK+i]){const f=u[0]-x,g=u[1]-z,q=f*f+g*g;if(q<d){d=q;k=u[2]}}}return[Math.sqrt(d),k]};
const st=level>1?8.5:12;for(let i=0;i*st<248;i++,i%4||(yield))for(let j=0;j*st<248;j++){const x=(i+.15+r()*.7)*st,z=(j+.15+r()*.7)*st,v=r(),w=r(),e=r();if(x>248||z>248||c.band(x+t.x,z+t.z))continue;const[d,k]=yaqin(x,z);const keng=bosh(x,z,3);if(!keng&&!(k==0&&d<30&&bosh(x,z,1.5)))continue;
const p=!zich||d>75?.035:d>40?.12:k==0?.40:k==1?.50:k==3?.10:.24;if(v<p*(st<10?.72:1))L.push([x,z,keng?.55+w*.5:.42+w*.22,k==0?['tut','qayragoch','tut','chinor','terak'][e*5|0]:k==1?['chinor','qayragoch','tut','archa','chinor'][e*5|0]:['chinor','archa','qayragoch','terak'][e*4|0]]);
else if(level&&v<p+.16&&d<45){const n=2+e*4|0;for(let q=0;q<n;q++){const a=x+(r()-.5)*3.6,b=z+(r()-.5)*3.6;if(bosh(a,b,.8))L.push([a,b,.7+r()*.9,'buta'])}}}
// binolar oldida buta va gul qatori
if(level)for(const i of t.b){const k=B.k[i];if(k>5||k==3||k==0||B.w[i]<4.5)continue;const X=B.x[i]+t.c.x-t.x,Z=B.z[i]+t.c.z-t.z,C=B.c[i],S=B.e[i];for(const s of[-1,1]){if(tas(B.s[i]*31+i*7+s)()<(k==1?.12:.4))continue;const o=B.d[i]+1.45,tur=B.s[i]%3,q0=r();for(let u=-B.w[i]+1;u<B.w[i]-1;u+=tur?.95:1.35){const g=Math.sin(u*.9+q0*9);if(g<-.35)continue;const x=X+u*C-s*o*S,z=Z+u*S+s*o*C;if(x<0||z<0||x>249||z>249||!bosh(x,z,.4)||c.band(x+t.x,z+t.z))continue;L.push([x,z,.65+r()*.35,tur==1||g>.75?'gul':'buta'])}}}
return L}
// ---- devorlar, darvozalar, tapchan va mashinalar (faqat yaqin katakda)
const RANG=[0xefece4,0xe6cdbf,0xf1efe9,0xd5e3da,0xeadfc4],BEL=[0xb07c68,0x969896,0x7d9d95,0xa8705d,0x858e96],GAZ=0xd9ab25;
function devor(b,n,uz,r,uslub,rang,ob,uyli){// n — bo'lak soni, uz — bo'lak uzunligi; x o'qi bo'ylab, +z — ko'cha tomon
const H=2.05+uslub%3*.12,g=n>2&&uyli?n>>1:0,uzun=n*uz,E=g*uz,tur=r()*997|0,W=3.3,x0=E+.35,ko=(a,z)=>{if(z-a<.3)return;const w=z-a,x=(a+z)/2;if(uslub%2){b.box(w,H,.24,GISHT,[0xb39a7c,0xa68a70,0xbfa88a][uslub%3],x,0,0);b.box(w,.12,.36,TOSH,0xa79f92,x,H,0);for(let q=a+.18;q<z;q+=3)b.box(.38,H+.02,.36,GISHT,0x957c62,q,0,0)}
else{b.box(w,H,.24,SUVOQ,rang,x,0,0);b.box(w,.45+uslub%4*.12,.27,SUVOQ,BEL[uslub%5],x,0,0);b.box(w,.1,.38,SUVOQ,0xb9b2a4,x,H,0)}};
if(!g){ko(0,uzun-1.15);b.box(.16,H,.3,TOSH,0xa79f92,uzun-1.07,0,0);return[[0,uzun-1.15]]}
// darvoza: ikki ustun, ikki tabaqa, ustida soyabon; yonida ochiq eshik
const y=2.45;for(const x of[x0,x0+W])b.box(.42,y+.35,.42,uslub%2?GISHT:SUVOQ,uslub%2?0x957c62:rang,x,0,0);b.box(W+.7,.16,.95,METAL,0x8d4a33,x0+W/2,y+.35,.12);ob(tur,x0+W/2,W-.42,y+.3);
// gaz quvuri devor ustidan o'tadi, darvoza tepasida ko'tariladi
if(uslub%5<3){const z=.02,q=(w,x,y)=>b.box(w,.055,.055,METAL,GAZ,x,y,z),t=(x,y,h)=>b.box(.055,h,.055,METAL,GAZ,x,y,z),L=x0-.55,R=x0+W+1.75,Y=H+.32,U=3.75;q(L,L/2,Y);if(uzun>R)q(uzun-R,(uzun+R)/2,Y);q(R-L,(L+R)/2,U);t(L,Y,U-Y+.055);t(R,H*0+Y,U-Y+.055);for(let x=1;x<uzun;x+=3)if(x<L||x>R)b.box(.04,.34,.04,METAL,0x6d7274,x,H+.02,z)}
const e0=x0+W+.21,e1=e0+1.15;b.box(.3,H+.2,.3,uslub%2?GISHT:SUVOQ,uslub%2?0x957c62:rang,e1+.15,0,0);b.box(1.15,.14,.34,SUVOQ,0xb9b2a4,(e0+e1)/2,H+.06,0);b.at(e0+.05,0,-.05,1.15,()=>b.box(1.0,2,.05,METAL,[0xe8e6df,0x6b4a30,0x5f8f96,0x3b4046][tur%4],.5,.05,0));
b.flat(W+1.6,1.9,YOL,0xb3ada2,x0+W/2+.5,1.05);ko(0,x0-.21);ko(e1+.3,uzun);return[[0,x0+W+.21],[e1+.05,uzun]]}
const TAP=b=>{b.box(2.3,.1,2.1,YOGOCH,0x8a5a32,0,.42,0);for(const x of[-1.05,1.05])for(const z of[-.95,.95])b.box(.12,.86,.12,YOGOCH,0x74481f,x,0,z);for(const[w,d,x,z]of[[2.2,.06,0,-1],[.06,2,-1.1,0],[.06,2,1.1,0]]){b.box(w,.07,d,YOGOCH,0x74481f,x,.8,z);b.box(w,.05,d,YOGOCH,0x8a5a32,x,.62,z)}b.box(2,.09,1.8,SUVOQ,0xa92f3a,0,.52,0);b.box(1.5,.04,1.2,SUVOQ,0xd9b25a,0,.6,0);b.box(.95,.26,.7,YOGOCH,0x9a6b3f,0,.62,0);b.cyl(.1,.13,.16,SUVOQ,0x2456a6,.15,.88,0,8);for(const x of[-.2,-.05])b.cyl(.05,.03,.05,SUVOQ,0xf2f4f4,x,.88,.15,7)};
const SOYA=b=>{for(const x of[-1.9,1.9])for(const z of[-1.6,1.6])b.box(.09,2.5,.09,METAL,0x4a5a50,x,0,z);for(let i=0;i<5;i++)b.box(3.9,.05,.05,METAL,0x4a5a50,0,2.5,-1.6+i*.8);for(let i=0;i<4;i++)b.box(.05,.05,3.3,METAL,0x4a5a50,-1.9+i*1.27,2.54,0)};
const OYIN=b=>{b.flat(9,7,YOL,0xc9b28a,0,0);for(const x of[-1.7,1.7])for(const s of[-1,1])b.box(.08,2.5,.08,METAL,0x2b6fb0,x,0,s*.5,s*.18);b.box(3.6,.08,.08,METAL,0xd8a51f,0,2.38,0);for(const x of[-.75,.75]){for(const q of[-.22,.22])b.box(.02,1.8,.02,METAL,0x555b60,x+q,.55,0);b.box(.55,.05,.24,YOGOCH,0xb23a2a,x,.5,0)}
b.box(.9,.1,.9,METAL,0xc23b2e,3.1,1.5,-1.6);for(const x of[-.42,.42])for(const z of[-.42,.42])b.box(.07,2.5,.07,METAL,0x2f8a4d,3.1+x,0,-1.6+z);b.box(1.1,.08,1.1,METAL,0xe0b020,3.1,2.5,-1.6);b.box(.6,.05,2.5,METAL,0xe0b020,3.1,.72,.05,.62);for(let i=0;i<5;i++)b.box(.6,.05,.05,METAL,0x2f8a4d,3.1,.25+i*.27,-2.25)};
const MOSH=['nexia','cobalt','damas','matiz','gentra','onix','tracker'],MR=[0xf2f2f0,0xf2f2f0,0xb9bec2,0x2b2e33,0x7f1d1d,0x24466f];
// hovlida turgan mashinalar: o'yinchi minib ketsa bo'ladi (quvgin.js)
export const TURGAN=[];
export function*hovli(t,rs,c,G,atrof,level){const b=new Usta;b.d=1;const D=[],O=[],r=tas(t.i*104729+t.j*7919+3),m=niqob(t,atrof,c.bino,c.ex).slice(),bosh=(x,z,q)=>{for(let a=0;a<8;a++){const i=x+1+Math.cos(a*.785)*q|0,j=z+1+Math.sin(a*.785)*q|0;if(i<0||j<0||i>251||j>251||m[j*252+i])return false}return true};
yield;/* mahallada devor uylar orasida ham uzilmaydi: yonma-yon hovlilar ko'chadan to'silgan */const toq=(x,z,w,d,a)=>{const q={x:x+t.x,z:z+t.z,w,d,c:Math.cos(a),e:-Math.sin(a),h:2.2};D.push(q);return q};
for(const[q,a,z]of rs){if(c.oz(q)||q.k<2||q.k>5||q.L<16)continue;const bor=(x,z)=>{const i=x-t.x+1|0,j=z-t.z+1|0;return i>0&&j>0&&i<251&&j<251&&!m[j*252+i]};const UZ=3,o=q.w+(q.k>4?3.5:q.k==2?1.15:2.15);for(const s of[1,-1]){let ket=[];const yasa=()=>{const n=ket.length;if(n>1){let i=0;while(i<n){const k=n-i>9?7:n-i,P=ket[i],Q=ket[i+k-1],dx=Q[2]-P[0],dz=Q[3]-P[1],l=Math.hypot(dx,dz),ry=Math.atan2(-dz,dx),h=(q.i*31+i*7+(s>0?3:0)+(P[4]/20|0)*13)%60;
// orqasida uyi yo'q joyga darvoza qo'yilmaydi: qisqasi oddiy devor bilan yopiladi, uzuni ochiq qoladi
const o=i+(k>>1),uyli=ket.slice(Math.max(i,o-1),o+3).some(p=>p[5]);if(n>7&&!ket.slice(i,i+k).some(p=>p[5])){i+=k;continue}
// x o'qi yo'l bo'ylab; +z ko'chaga qarasin
const fl=s>0?1:0,X=fl?Q[2]:P[0],Z=fl?Q[3]:P[1],R=fl?ry+PI:ry;let W;b.at(X,0,Z,R,()=>{W=devor(b,k,l/k,r,h,RANG[h%RANG.length],(s,x,w,q)=>O.push(darvoza(s,X+Math.cos(R)*x+Math.sin(R)*-.02,.04,Z-Math.sin(R)*x-Math.cos(R)*.02,R,w,q)),uyli)});for(const[u,v]of W){if(v-u<.4)continue;const e=(u+v)/2;toq(X+Math.cos(R)*e,Z-Math.sin(R)*e,(v-u)/2,.16,R)}i+=k}}ket=[]};
for(let e=Math.max(q.s[a],3);e+UZ<=Math.min(q.s[z],q.L-3);e+=UZ){const p=c.point(q,e),n=c.point(q,e+UZ),P=[p[0]-p[3]*s*o,p[1]+p[2]*s*o],Q=[n[0]-n[3]*s*o,n[1]+n[2]*s*o],mx=(P[0]+Q[0])/2,mz=(P[1]+Q[1])/2,nx=-p[3]*s,nz=p[2]*s;
const ok=Math.hypot(Q[0]-P[0],Q[1]-P[1])>1.6&&bor(mx,mz)&&bor(P[0],P[1])&&bor(Q[0],Q[1])&&!c.band(mx,mz)&&!c.joy(mx,mz)&&c.yol(mx,mz)&&![2,3.6,5.2].some(v=>c.uy(mx+nx*v,mz+nz*v))&&([8,12,16].some(v=>c.uy(mx+nx*v,mz+nz*v))||q.k<5&&[-6,6,-12,12].some(w=>[5,10,15,21].some(v=>c.uy(mx+nx*v+p[2]*w,mz+nz*v+p[3]*w))));
if(ok)ket.push([P[0]-t.x,P[1]-t.z,Q[0]-t.x,Q[1]-t.z,e,[8,12,16].some(v=>c.uy(mx+nx*v,mz+nz*v))]);else if(ket.length){yasa();yield}}yasa();yield}}
// hovlilar: ko'p qavatli uy yonida o'yingoh, tapchan va mashinalar
const B=t.c.B;let n=0,o=0;for(const i of t.b){const k=B.k[i];if(k!=1&&!(k==0&&B.s[i]%7==0))continue;const X=B.x[i]+t.c.x-t.x,Z=B.z[i]+t.c.z-t.z,C=B.c[i],S=B.e[i],an=Math.atan2(-S,C),s=B.s[i]%2?1:-1,joy=(u,v)=>[X+u*C-v*S*s,Z+u*S+v*C*s];
if(k==1&&B.w[i]>8){const[x,z]=joy((B.s[i]%5-2)*2,B.d[i]+10);if(o<2&&bosh(x,z,5)&&bosh(x,z,2.5)&&!c.band(x+t.x,z+t.z)){o++;b.at(x,0,z,an,()=>OYIN(b));yield}
for(let q=0;q<3;q++){const[x,z]=joy(-B.w[i]*.6+q*3+(B.s[i]%4),B.d[i]+4.7);if(n<5&&r()<.62&&bosh(x,z,2.6)&&!c.band(x+t.x,z+t.z)){n++;const g=new T.Group;g.userData.umum=1;g.position.set(x,0,z);g.rotation.y=an+(r()<.5?0:PI)+(r()-.5)*.08;const mk=MOSH[r()*7|0],mr=MR[r()*6|0];mashina(mk,mr,g);G.add(g);TURGAN.push({g,k:mk,c:mr,x:x+t.x,z:z+t.z,yaw:g.rotation.y+PI/2,v:0,dev:toq(x,z,.95,2.1,g.rotation.y)})}}}
const[x,z]=joy(-B.w[i]*.5,B.d[i]+(k?6.5:3.2));if(r()<(k?.5:.8)&&bosh(x,z,1.9)&&!c.band(x+t.x,z+t.z))b.at(x,0,z,an,()=>{TAP(b);if(!k||r()<.4)SOYA(b)});yield}
yield;buyumlar(O,G,0,0,level,t.x,t.z);if(b.G.length){const q=new T.Mesh(mergeGeometries(b.G),MAT);q.castShadow=q.receiveShadow=true;G.add(q)}if(b.F.length){const q=new T.Mesh(mergeGeometries(b.F),b.yer);q.position.y=-.034;q.receiveShadow=true;q.renderOrder=-.45;q.layers.enable(3);YV.n++;G.add(q)}for(const q of[...b.G,...b.F])q.dispose();return D}
