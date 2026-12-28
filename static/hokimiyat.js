// Tuman hokimiyatlari: bino o'rni, eni va ko'chaga qaragan tomoni OpenStreetMap'dan (tools/markaz.py), Shahrixonniki va hokimbino.js dagilar suratga qarab, qolganlarining ko'rinishi taxminiy:
// viloyatdagi hokimiyat binolariga xos uch qavatli oq bino, ustunli peshayvon, bayroq va gulzorli maydon.
import {TUMAN} from './tumanlar.js';import {shahrixon} from './tumanjoy.js';import {BINO,maydon} from './hokimbino.js';
const PI=Math.PI,OQ=0xf1ede3,YASHIL=0x2f9e4a,KOK=0x1f93b8;
// d — devor, o — oyna, t — hoshiya, u — ustunlar soni, q — qavat, tom — nishabli tom rangi, gable — uchburchak peshtoq
const USLUB=[{d:0xe9dfc8,o:0x3a6f96,t:0xf4f0e6,u:6,q:3,gable:1},{d:0xf0ede6,o:0x2f7fa8,t:0xd8cdb6,u:4,q:3},{d:0xe4d2b0,o:0x4a6472,t:0xf5f1e8,u:6,q:2,tom:0x7d3b2c,gable:1},{d:0xeee6da,o:0x3f8ec4,t:0xb9835f,u:4,q:3},{d:0xdfe6e6,o:0x35607a,t:0xfafaf6,u:4,q:2,tom:0x2f5d7a},{d:0xead9c6,o:0x4d7f93,t:0xfaf5ea,u:8,q:3,gable:1}];
// Andijon shahar hokimligi: Toshkent ko'chasidagi bino, o'rni va eni xaritadan
const SHAHAR={tuman:'Andijon shahar',hokim:[3667.1,163.4,1.009,64.5,11,31.5]};
export function hokimiyat(Q0){const{SUVOQ,SHISHA,METAL,YOL,TOSH,NUR,MAYSA,KOSHIN}=Q0,out=[];let n=0;for(const K of[...TUMAN,SHAHAR]){if(!K.hokim)continue;const[x,z,yaw,w,d,Y]=K.hokim,S=USLUB[n++%6],Q=S.q,A=BINO[K.tuman],H=A?.H??1.05+Q*3.45,g=A?.g??Math.min(w*.36,17),nom=K.tuman.toUpperCase()+' HOKIMLIGI',keng=Y>14,xos=/^Shahrixon/.test(K.tuman);
out.push({n:`${K.tuman} hokimligi`,x,z,yaw,r:w/2+Math.max(d,Y)+4,d:[[0,Y/2,w/2+1,(d+Y)/2+1]],old:[[0,d/2+Y/2,w/2+1,Y/2+1]],c:[[0,0,w,d,H],[A?.siljish??0,d/2+1.4,g,2.8,H],...(A?.c?.(w,d)??[])],make(b){
const F=d/2,oy=(X,y,Z,q=0)=>{b.box(2,.16,.3,SUVOQ,S.t,X,y-.16,Z);b.win(1.5,2.05,X,y,Z+.03,q)};
if(A)A.f(b,Q0,w,d);else if(xos)shahrixon(b,Q0,w,d);else{
b.box(w,H,d,SUVOQ,S.d,0,0,0);b.box(w+.5,.9,d+.5,TOSH,0x8d8274,0,0,0);b.box(w+.9,.45,d+.9,SUVOQ,S.t,0,H,0);b.box(w+.3,.8,d+.3,SUVOQ,S.d,0,H+.45,0);if(S.tom){const h=3,a=Math.atan2(h,d/2+.7),l=Math.hypot(h,d/2+.7);for(const s of[-1,1]){b.box(w+1.4,.14,l,SUVOQ,S.tom,0,H+1.2+h/2,s*(d/4+.35),s*a);const X=s*w/2;b.yuz([X,H+1.2,-d/2,X,H+1.2,d/2,X,H+1.1+h,0],[0,0,d,0,d/2,h],SUVOQ,S.d)}}else b.box(w+.7,.18,d+.7,SUVOQ,S.t,0,H+1.25,0);for(let j=1;j<Q;j++)b.box(w+.24,.22,d+.24,SUVOQ,S.t,0,.8+j*3.45,0);
// yon qanotlar derazasi: uch qavat, orasida yassi ustunlar
const m=Math.floor((w-g)/2/3.1),q=(w-g)/2/m;for(const s of[-1,1])for(let i=0;i<m;i++){const X=s*(g/2+q*(i+.5));for(let j=0;j<Q;j++)oy(X,1.5+j*3.45,F+.02);b.box(.42,H-.9,.24,SUVOQ,S.t,s*(g/2+q*(i+1)-(i==m-1?.25:0)),.9,F+.08)}
for(let i=0,k=Math.floor(w/3.4);i<k;i++)for(let j=0;j<Q;j++)b.win(1.5,2.05,(i-(k-1)/2)*3.4,1.5+j*3.45,-F-.03,PI);
for(const s of[-1,1])for(let i=0,k=Math.floor(d/3.6);i<k;i++)for(let j=0;j<Q;j++)b.win(1.4,2.05,s*(w/2+.03),1.5+j*3.45,(i-(k-1)/2)*3.6,s*PI/2);
// peshayvon: shisha old devor, ustunlar, peshtoq
b.box(g-.6,H-1.2,.3,SHISHA,S.o,0,.9,F+.15);b.box(g+1,.9,4.6,TOSH,0x9d9184,0,0,F+2.1);for(let i=0;i<5;i++)b.box(g-1,.18*(5-i),.36,TOSH,0xaaa093,0,0,F+4.55+i*.36);
for(let i=0;i<S.u;i++){const X=(i/(S.u-1)-.5)*(g-1);b.cyl(.36,.42,H-2.1,SUVOQ,OQ,X,1.3,F+3.4,14);b.box(1.05,.4,1.05,SUVOQ,OQ,X,.9,F+3.4);b.box(1,.4,1,SUVOQ,OQ,X,H-.8,F+3.4)}
b.box(g+1,1.9,4.7,SUVOQ,S.d,0,H-.4,F+2);b.box(g+1.6,.35,5.2,SUVOQ,S.t,0,H+1.5,F+2);
if(S.gable){for(const s of[-1,1])b.box(g/2/Math.cos(.2)+.7,.3,4.9,SUVOQ,S.t,s*(g/4+.15),H+1.75+g*.05,F+2,0,-s*.2);b.box(g*.55,g*.045,4,SUVOQ,S.d,0,H+1.8,F+2);b.box(g*.28,g*.075,3.9,SUVOQ,S.d,0,H+1.8,F+2)}else{b.box(g*.5,2,2,SUVOQ,S.d,0,H+1.85,F+2.6);b.box(g*.5+.5,.25,2.4,SUVOQ,S.t,0,H+3.85,F+2.6);b.box(g*.42,1.4,.06,KOSHIN,0x24407f,0,H+2.1,F+3.63)}
b.text(nom,.95,'#b8892c',0,H-.05,F+4.38,0,g-.4);b.box(2.6,2.7,.12,SHISHA,0x22343f,0,.95,F+.36);for(const X of[-1.45,1.45])b.box(.24,2.9,.2,METAL,0xc9ced1,X,.9,F+.4);
}const bay=(X,Z,h)=>{b.cyl(.05,.09,h,METAL,0xdfe3e4,X,0,Z,8);b.sph(.12,.12,.12,METAL,0xd2a53a,X,h+.08,Z,[0,0,0],6);for(const[i,c]of[[0,KOK],[1,0xf2f2ee],[2,YASHIL]])b.box(1.9,.4,.03,SUVOQ,c,X+1,h-.55-i*.42,Z);for(const i of[1,2])b.box(1.9,.035,.035,SUVOQ,0xc22f2f,X+1,h-.145-i*.42,Z)};
if(!xos&&!A)b.at(0,H+1.4+(S.gable?g*.1:2.6),F+1,0,()=>bay(0,0,5.5));
// maydon
if(A)return maydon(b,Q0,A,w,d,Y);b.flat(w+6,Y+1,YOL,0xb7aea2,0,F+Y/2+.5);for(const s of[-1,1]){b.lamp(s*(g/2+1.8),F+Math.min(6.4,Y),4.4);b.nuqta(s*g/3,3.6,F+4)}
if(Y>6)for(const s of[-1,1])b.archa(s*(g/2+3.4),F+3,3.4);
if(keng){const L=(w-g)/2-1,D=Y-7;for(const s of[-1,1]){const X=s*(g/2+1.5+L/2);b.flat(L,D,MAYSA,0x5f7434,X,F+4.5+D/2);b.bed(L-1,1.5,X,F+5.6);b.bed(L-1,1.5,X,F+3.4+D);for(let i=0,k=Math.floor(L/5);i<k;i++)b.daraxt(i%2?'archa':'oqqaragay',X+(i-(k-1)/2)*5,F+4.5+D/2,i%2?.5:.62);
for(let i=0;i<2;i++){const X1=s*(g/2+.4),Z=F+8+i*5;if(Z<F+Y-2){for(const e of[-.7,.7])b.box(.4,.44,.08,METAL,0x2b2f33,X1,0,Z+e);b.box(.46,.07,1.8,SUVOQ,0x8a5a34,X1,.44,Z)}}b.lamp(s*(g/2+1),F+Y-1.5,4.4)}
if(Y>18){const Z=F+Y*.62;b.lathe([[3.6,0],[3.6,.6],[3.3,.75],[3,.6],[3,.3]],TOSH,0x9a8c7c,0,0,Z,36);b.cyl(3,3,.02,SHISHA,0x27424c,0,.45,Z,36);b.lathe([[.7,0],[.5,1.1],[1.5,1.5],[1.6,1.7]],TOSH,0xb0a292,0,0,Z,20)}
for(const X of[-3,0,3])bay(X*(Y>18?1.6:1)-(X==0&&Y>18?0:0),F+Y-1.2-(X?0:.6),8)}}})}
return out}
