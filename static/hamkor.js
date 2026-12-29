// Hamkorbankning yangi 16 qavatli binosi: Bobur shoh ko'chasi, Yangi bozordan kelib o'tkazgichdan tushishda o'ng tomonda.
// Shakli (egma shisha old va orqa, ko'cha tomoni baland, oq romb panjara, tomdagi yashil belgi, tungi ko'k chiroqlar) 2026-yil oktabr-noyabr
// videolaridan. Aniq o'rni va balandligi o'sha videolardan chamalangan, shimoliy yoni va birinchi qavati taxminiy.
import * as T from 'three';
const X=978,Z=-3,PI=Math.PI,L=17,N=22,PAST=5.4,OQ=0xf3f5f4,YASHIL=0x18a058;
// kesimi yarim oy: g'arbiy yuzi bo'rtiq, sharqiy yuzi botiq. t: -1 (shimol) … 1 (ko'cha)
const G=t=>-6.5-3.5*(1-t*t),S=t=>8-3*(1-t*t),TOP=t=>65.5+t*3;
export const JOY={t:'Hamkorbank yangi binosi',g:'Idora',c:[X,Z],road:[X,48],yaw:PI,w:10,in:'Andijon shahri',at:[X+.75,Z+L+1.6],go:[X+.75,Z+L+14]};
export function hamkor({SUVOQ,SHISHA,METAL,YOL,TOSH,NUR,MAYSA,LED}){return[{n:'Hamkorbank yangi binosi',x:X,z:Z,yaw:0,r:230,d:[[0,0,12,20]],old:[[0,6,14.5,27]],c:[[-2.6,0,14.8,16,68],[-.4,12.5,16,9,68],[-.4,-12.5,16,9,68]],make(b){
const T_=i=>i/N*2-1,quad=(P,U,A,B,C,D,a,b_,c,d)=>{P.push(...A,...B,...C,...A,...C,...D);U.push(...a,...b_,...c,...a,...c,...d)};
// egma yuzlar: pastki qavat vitrina, tepasi LED shisha. u — ko'cha burchagidan masofa
for(const[f,s,k]of[[G,-1,.5],[S,1,-.5]]){const P=[],U=[],P0=[],U0=[];for(let i=0;i<N;i++){const p=T_(i),q=T_(i+1),x=f(p),y=f(q),z=p*L,w=q*L;
quad(P,U,[x,PAST,z],[y,PAST,w],[y,TOP(q),w],[x,TOP(p),z],[L-z,PAST],[L-w,PAST],[L-w,TOP(q)],[L-z,TOP(p)]);
quad(P0,U0,[x+k,.2,z*.96],[y+k,.2,w*.96],[y+k,PAST,w*.96],[x+k,PAST,z*.96],[z,0],[w,0],[w,PAST],[z,PAST]);
b.at((x+y)/2,(TOP(p)+TOP(q))/2,(z+w)/2,Math.atan2(y-x,w-z),()=>{b.box(.34,.42,2*L/N+.06,NUR,0xe9f4fa,0,-.1,0,-Math.atan2(3,L));b.box(.3,.5,2*L/N+.04,SUVOQ,OQ,-s*.1,PAST-(TOP(p)+TOP(q))/2-.3,0)})}
if(s>0)for(const A of[P,P0])for(let i=0;i<A.length;i+=9)for(let j=0;j<3;j++){const t=A[i+3+j];A[i+3+j]=A[i+6+j];A[i+6+j]=t}
if(s>0)for(const A of[U,U0])for(let i=0;i<A.length;i+=6)for(let j=0;j<2;j++){const t=A[i+2+j];A[i+2+j]=A[i+4+j];A[i+4+j]=t}
b.yuz(P,U,LED,0x9ecadb);b.yuz(P0,U0,SHISHA,0x3b5a66)}
// tom
{const P=[],U=[];for(let i=0;i<N;i++){const p=T_(i),q=T_(i+1),a=TOP(p)-1.3,c=TOP(q)-1.3;quad(P,U,[G(p),a,p*L],[G(q),c,q*L],[S(q),c,q*L],[S(p),a,p*L],[G(p),p*L],[G(q),q*L],[S(q),q*L],[S(p),p*L])}b.yuz(P,U,TOSH,0x9da3a5)}
b.box(6,2.6,8,SUVOQ,0xd8dcdc,-2.4,63.4,-5);for(let i=0;i<4;i++)b.box(1.8,1.3,1.6,METAL,0xaeb4b6,-1+(i%2)*2.6,64,1.6+(i>>1)*2.4);
// yon yuzlar: ko'cha tomonida qiya tirgaklar, chetlarida oq ustun va ko'k chiziq
for(const s of[1,-1]){const h=TOP(s);b.box(13.6,h-PAST-.6,.3,SHISHA,s>0?0x2c4654:0x6fa3b4,.75,PAST,s*(L-.9));b.box(13.2,PAST-.2,.3,SHISHA,0x3b5a66,.75,.2,s*(L-1.2));b.box(14.6,.45,1.4,SUVOQ,OQ,.75,h-.35,s*(L-.4));
for(const x of[-6.4,7.9]){b.box(.75,h-PAST+.3,.75,SUVOQ,OQ,x,PAST-.2,s*(L-.1));b.box(.14,h-PAST-1,.1,NUR,0x1f4dff,x,PAST+.4,s*(L+.3));b.cyl(.42,.42,PAST,SUVOQ,OQ,x,0,s*(L-.3),14)}
if(s>0)for(let i=0;i<16;i++){const y=PAST+.5+i*(h-PAST-4)/15,a=Math.atan2(2.6,13.4),l=13.4/Math.cos(a);b.box(l,.2,.2,SUVOQ,OQ,.75,y+1.3,L-.25,0,a);b.box(l,.2,.2,SUVOQ,OQ,.75,y+1.3,L-.45,0,-a);b.box(l,.07,.07,NUR,0x7fc4ff,.75,y+1.42,L-.1,0,-a);b.box(13.2,.12,.5,METAL,0x9fb0b6,.75,y-.4,L-.6)}
else for(let i=1;i<16;i++)b.box(13.4,.22,.16,SUVOQ,OQ,.75,PAST+i*3.9,-L+.68)}
// g'arbiy yuzning shimoliy chetidagi zinasimon oq chiroqlar
for(let i=0;i<14;i++){const w=3.6-i*.2,t=-1+(w/2+.3)/L;b.at(G(t)-.12,PAST+.8+i*1.35,t*L,-.2,()=>b.box(.14,.7,w,NUR,0xf2f8ff,0,0,0))}
// tomdagi yashil belgi: oval va ichida ikki egri chiziq
const naycha=(P,r,c,yopiq)=>b.hoz(()=>b.put(new T.TubeGeometry(new T.CatmullRomCurve3(P.map(p=>new T.Vector3(...p)),yopiq),P.length*4,r,7,yopiq),NUR,c)),E0=TOP(.5)+3.1;
naycha(Array.from({length:20},(_,i)=>{const a=i/20*PI*2;return[0,E0+Math.sin(a)*2.7,8.5+Math.cos(a)*1.9]}),.26,YASHIL,true);
for(const s of[-1,1])naycha([[0,E0-s*1.9,8.5+s*.2],[0,E0-s*.7,8.5+s*.75],[0,E0+s*.5,8.5+s*.35],[0,E0+s*1.5,8.5+s*.55]],.22,YASHIL,false);
for(const z of[-.8,.8])b.cyl(.09,.09,2.4,METAL,0xaab0b2,0,E0-4.4,8.5+z,6);
// to'lqinsimon soyabon: uch qavat nurli chiziq
const M=56,E=(i,k,dy)=>{const a=i/M*PI*2;return[-.6+Math.sin(a)*12.6*k,4.9+dy+.32*Math.sin(a*3+.6)*k,Math.cos(a)*21.5*k]};
{const P=[],U=[];for(const dy of[0,.55])for(let i=0;i<M;i++){const A=E(i,.6,dy),B=E(i+1,.6,dy),C=E(i+1,.985,dy),D=E(i,.985,dy);quad(P,U,A,B,C,D,[A[0],A[2]],[B[0],B[2]],[C[0],C[2]],[D[0],D[2]])}b.yuz(P,U,SUVOQ,OQ)}
for(let j=0;j<3;j++)naycha(Array.from({length:M/2},(_,i)=>E(i*2,1+j*.012,j*.27)),.075,0xe8e2ff,true);
for(let i=0;i<12;i++){const a=(i+.5)/12*PI*2;b.cyl(.16,.16,4.9,METAL,0xd9dee0,-.6+Math.sin(a)*11.4,0,Math.cos(a)*19.6,10);b.nuqta(-.6+Math.sin(a)*10.6,4.6,Math.cos(a)*18.4)}
// kirish
b.box(5.4,3.3,.2,SHISHA,0x20343c,.75,.2,L-.98);for(const x of[-2,-.65,.75,2.15,3.5])b.box(.09,3.3,.12,METAL,0xdfe3e4,x,.2,L-.84);b.box(7,.2,3.4,TOSH,0xb7b2a8,.75,0,L+.4);
b.box(11.4,1.75,.22,SUVOQ,0x0f7a45,.75,PAST+1.5,L+.32);b.text('HAMKORBANK',1.2,'#ffffff',.75,PAST+1.73,L+.46,0,10.6);b.box(11.4,.06,.1,NUR,0xbfffe0,.75,PAST+1.39,L+.4);
// maydoncha
b.flat(29,56,YOL,0xb9b4ab,0,5);for(const s of[-1,1]){b.flat(8.5,9,MAYSA,0x5f7434,s*9.6,27);b.bed(7.6,1.3,s*9.6,23.4);for(let i=0;i<3;i++)b.daraxt('archa',s*(6.8+i*2.8),28.6,.42);for(const z of[21.8,32])b.lamp(s*4.6,z);for(let i=0;i<5;i++)b.daraxt('archa',s*13,-18+i*7,.34)}
for(const[i,c]of[[0,0x1f93b8],[1,0x18a058],[2,0xf2f2ee]]){const x=-13.4+i*2.1;b.cyl(.05,.08,8.5,METAL,0xdfe3e4,x,0,21,8);if(!i)for(const[j,q]of[[0,0x1f93b8],[1,0xf2f2ee],[2,0x2f9e4a]])b.box(1.7,.38,.03,SUVOQ,q,x+.9,8-j*.38,21);else b.box(1.7,1.14,.03,SUVOQ,c,x+.9,7.24,21)}}}]}
