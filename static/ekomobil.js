// ASTI ekomobili: Andijon davlat texnika instituti talabalari yasagan mashina (egasining suratlari bo'yicha). Tomchisimon yashil kuzov, tuxumsimon
// oldi oyna, yopiq g'ildiraklar, uchli dum. Boshqa mashinalardan farqli: kesimlar bo'ylab silliq cho'zilgan, rasmi (x, aylana burchagi) bo'yicha.
// f — burundan dumgacha ulush (0..1), y — balandlik (metr), t — aylana ulushi: 0 — tomning o'rtasi, ±.5 — tagining o'rtasi.
import * as T from 'three';
const PI=Math.PI,L=3.4,H=.96,W=.88,R=.24;
const TOP=[[0,.45],[.012,.53],[.045,.615],[.09,.675],[.16,.75],[.24,.845],[.32,.92],[.39,.955],[.48,.955],[.58,.925],[.68,.87],[.78,.79],[.89,.7],[1,.615]],
TAG=[[0,.45],[.012,.36],[.045,.3],[.1,.265],[.145,.22],[.18,.12],[.215,.04],[.27,.028],[.36,.028],[.405,.05],[.44,.17],[.485,.25],[.56,.27],[.66,.285],[.76,.35],[.88,.485],[1,.595]],
EN=[[0,.0],[.012,.115],[.045,.215],[.1,.305],[.18,.38],[.28,.43],[.38,.44],[.48,.42],[.58,.375],[.68,.31],[.78,.225],[.89,.12],[1,.012]],
MAR=[[0,.45],[.1,.46],[.25,.47],[.4,.49],[.6,.53],[.8,.57],[1,.605]],BOX=[[0,2],[.12,2.2],[.2,5.5],[.38,5.5],[.48,2.6],[1,2.1]];
// silliq (monoton) egri: nuqtalar orasida sinmaydi
const egri=P=>{const n=P.length,d=[],m=[];for(let i=1;i<n;i++)d.push((P[i][1]-P[i-1][1])/(P[i][0]-P[i-1][0]));for(let i=0;i<n;i++)m.push(i==0?d[0]:i==n-1?d[n-2]:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));
return x=>{x=Math.max(P[0][0],Math.min(P[n-1][0],x));let i=1;while(i<n-1&&x>P[i][0])i++;const[a,u]=P[i-1],[b,v]=P[i],h=b-a,t=(x-a)/h,q=t*t,c=q*t;return u*(2*c-3*q+1)+m[i-1]*h*(c-2*q+t)+v*(3*q-2*c)+m[i]*h*(c-q)}};
const tp=egri(TOP),tg=egri(TAG),en=egri(EN),mr=egri(MAR),bx=egri(BOX);
// kuzov ustidagi nuqta: [x,y,z]; z>0 — mashinaning o'ng tomoni
const nuq=(f,t)=>{const a=t*2*PI,c=Math.cos(a),s=Math.sin(a),n=c<0?bx(f):2.25,k=v=>Math.sign(v)*Math.abs(v)**(2/n),m=mr(f),h=c<0?m-tg(f):tp(f)-m;return[L/2-f*L,m+k(c)*h,k(s)*en(f)]};
// yon (y) yoki tepa (z) bo'yicha aylana ulushi
const tY=(f,y)=>{let a=0,b=.5;for(let i=0;i<18;i++){const m=(a+b)/2;nuq(f,m)[1]>y?a=m:b=m}return a},tZ=(f,z)=>{let a=0,b=.25;for(let i=0;i<18;i++){const m=(a+b)/2;nuq(f,m)[2]<z?a=m:b=m}return a};
// nashr: doira ichida ustunlar, kitob va aylanma yozuv (institut belgisi, soddalashtirilgan)
const belgi=(g,x,y,r)=>{const K='#1d3f7a';g.save();g.translate(x,y);g.scale(r,r);const C=(q,c)=>{g.beginPath();g.arc(0,0,q,0,7);g.fillStyle=c;g.fill()};C(1,'#f4f6f8');C(.97,K);C(.94,'#f4f6f8');C(.66,K);C(.635,'#f4f6f8');
g.fillStyle=K;g.textAlign='center';g.textBaseline='middle';g.font='800 .165px Montserrat,Arial,sans-serif';const yoz=(s,a0,a1,q)=>{g.font='800 15px Montserrat,Arial,sans-serif';const E=[...s].map(h=>g.measureText(h).width+1.5),J=E.reduce((a,b)=>a+b,0);let k=0;[...s].forEach((h,i)=>{const a=a0+(a1-a0)*(k+E[i]/2)/J;k+=E[i];g.save();g.rotate(a);g.translate(0,-.8*q);g.scale(.01,.01);g.fillText(h,0,0,E[i]);g.restore()})};
yoz('ANDIJAN STATE TECHNICAL INSTITUTE',-1.42,1.42,1);yoz('ANDIJON DAVLAT TEXNIKA INSTITUTI',1.42,-1.42,-1);
g.fillStyle='#2f6fc4';for(const s of[-1,1]){g.beginPath();g.moveTo(0,-.34);g.lineTo(s*.2,-.42);g.lineTo(s*.2,-.18);g.lineTo(0,-.1);g.fill()}g.fillStyle=K;g.fillRect(-.42,-.06,.84,.09);g.fillRect(-.36,.03,.26,.07);g.fillRect(.1,.03,.26,.07);for(const x of[-.35,-.24,-.13,.07,.18,.29])g.fillRect(x,.1,.065,.27);g.fillRect(-.44,.37,.88,.07);g.restore()};
export function ekomobil(small){const q=small?2:1,CW=2048/q,BH=1024/q,CH=1480/q,c=document.createElement('canvas');c.width=CW;c.height=CH;const g=c.getContext('2d'),P=(v=1)=>{const k=Math.round(255*v);return`rgb(${k},0,${k})`};
g.fillStyle=P(1);g.fillRect(0,0,CW,CH);const px=(f,t)=>[(4/q)+f*(CW-8/q),BH/2+t*(BH-8/q)],chiz=a=>{g.beginPath();a.forEach((p,i)=>g[i?'lineTo':'moveTo'](...px(...p)));},
zich=(a,yop=1)=>{const o=[];for(let i=0;i<a.length-(yop?0:1);i++){const p=a[i],r=a[(i+1)%a.length];for(let k=0;k<10;k++)o.push([p[0]+(r[0]-p[0])*k/10,p[1]+(r[1]-p[1])*k/10])}if(!yop)o.push(a.at(-1));return o},
yon=(a,s,yop=1)=>zich(a,yop).map(([f,y])=>[f,s*tY(f,y)]),fil=(a,k)=>{chiz(a);g.closePath();g.fillStyle=k;g.fill()},str=(a,k,w,yop)=>{chiz(a);if(yop)g.closePath();g.strokeStyle=k;g.lineWidth=w/q;g.lineJoin=g.lineCap='round';g.stroke()};
// tagi qora: burun ostida va dum ostida ko'tariladi
const QT=egri([[0,.44],[.02,.395],[.08,.375],[.15,.35],[.2,.25],[.26,.15],[.38,.13],[.45,.24],[.55,.36],[.7,.44],[.85,.54],[1,.606]]);for(const s of[-1,1]){const a=[];for(let i=0;i<=80;i++)a.push([i/80,s*tY(i/80,QT(i/80))]);fil([...a,[1,s*.52],[0,s*.52]],'#101313');str(a,P(.35),7)}
// oldi oyna: orqasi keng tuxum
const oy=k=>{const a=[];for(let i=0;i<72;i++){const b=i/72*2*PI,f=.232-Math.cos(b)*.148*k,z=Math.sin(b)*(.238+.05*-Math.cos(b))*k;a.push([f,Math.sign(z)*tZ(f,Math.min(Math.abs(z),en(f)*.97))])}return a};
fil(oy(1.055),'#0b0c0c');{const[a]=px(.08,0),[b]=px(.39,0),l=g.createLinearGradient(a,0,b,0);l.addColorStop(0,'#2a3b44');l.addColorStop(.4,'#17242b');l.addColorStop(1,'#0a1216');fil(oy(.975),l);g.save();chiz(oy(.975));g.closePath();g.clip();str([[.365,-.03],[.365,.03]],'#050809',60);{const[x,y]=px(.335,.0);g.strokeStyle='#050708';g.lineWidth=9/q;g.beginPath();g.ellipse(x,y,38/q,74/q,0,0,7);g.stroke()}g.restore()}
// yon oynalar, ichida oq dubulg'ali haydovchi
const DER=[[.402,.745],[.425,.8],[.478,.875],[.565,.88],[.652,.845],[.662,.8],[.628,.6],[.48,.575]];for(const s of[-1,1]){const a=yon(DER,s);str(a,'#0b0c0c',22,1);const[,y0]=px(.5,s*tY(.5,.88)),[,y1]=px(.5,s*tY(.5,.58)),l=g.createLinearGradient(0,y0,0,y1);l.addColorStop(0,'#0a1216');l.addColorStop(1,'#22323a');fil(a,l);
g.save();chiz(a);g.closePath();g.clip();const[x,y]=px(.565,s*tY(.565,.745));g.fillStyle='#070b0d';g.beginPath();g.ellipse(x+26/q,y+s*88/q,92/q,70/q,0,0,7);g.fill();{const l=g.createRadialGradient(x+6/q,y-s*16/q,4/q,x,y,46/q);l.addColorStop(0,'#a3adb1');l.addColorStop(.7,'#7a8488');l.addColorStop(1,'#4d565a');g.fillStyle=l}g.beginPath();g.ellipse(x,y,50/q,41/q,0,0,7);g.fill();g.fillStyle='#141c20';g.beginPath();g.ellipse(x-40/q,y+s*2/q,15/q,17/q,0,0,7);g.fill();g.fillStyle='#1c2427';g.fillRect(x-30/q,y-s*2/q-2/q,46/q,4/q);
g.fillStyle='#7d98a022';g.fillRect(x-150/q,Math.min(y0,y1)-40/q,36/q,300/q);g.restore();
// qopqoq choklari, dum paneli
str(yon([[.385,.93],[.388,.7],[.41,.56],[.48,.535],[.64,.56],[.678,.8],[.68,.86]],s,0),P(.28),4);str(yon([[.745,.82],[.725,.62]],s,0),P(.35),3.5);str(yon([[.83,.74],[.83,.62]],s,0),P(.35),3)}
str([[.385,-tY(.385,.93)],[.385,tY(.385,.93)]],P(.28),4);str([[.68,-tY(.68,.86)],[.68,tY(.68,.86)]],P(.28),4);{const[x,y]=px(.535,0);for(const[w,k]of[[1,'#c8cccd'],[.72,'#0b0d0e']]){g.fillStyle=k;g.beginPath();g.ellipse(x,y,27*w/q,20*w/q,0,0,7);g.fill()}}
// yozuvlar: alohida bo'laklar, kuzov egriligiga yopishadi
const D=[],bolak=(x,y,w,h,f)=>{g.save();g.scale(1/q,1/q);g.beginPath();g.rect(x,y,w,h);g.clip();f();g.restore();return[x/q/CW,1-y/q/CH,(x+w)/q/CW,1-(y+h)/q/CH]};
const U1=bolak(4,1048,1240,72,()=>{g.fillStyle='#f4f6f6';g.font='800 62px Montserrat,Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';const t='ANDIJON DAVLAT TEXNIKA INSTITUTI',w=g.measureText(t).width;g.translate(624,1084);g.scale(Math.min(1.1,1200/w),1);g.fillText(t,0,0)}),
U2=bolak(4,1140,330,330,()=>belgi(g,169,1305,160)),
U3=bolak(344,1140,420,300,()=>{g.fillStyle='#f3f4f4';g.fillRect(344,1140,420,300);g.fillStyle='#2b3f86';g.textAlign='center';g.fillRect(494,1172,120,10);for(let i=0;i<5;i++)g.fillRect(500+i*24,1186,12,56);g.fillRect(480,1246,148,12);g.beginPath();g.moveTo(488,1170);g.quadraticCurveTo(554,1128,620,1170);g.fill();g.fillStyle='#1c2440';g.font='800 27px Montserrat,Arial,sans-serif';['O‘ZBEKISTON RESPUBLIKASI','OLIY TA’LIM, FAN VA','INNOVATSIYALAR','VAZIRLIGI'].forEach((s,i)=>g.fillText(s,554,1300+i*34,404))}),
U4=bolak(774,1140,240,150,()=>{g.fillStyle='#e9eded';g.font='italic 900 78px Montserrat,Arial,sans-serif';g.textAlign='center';g.fillText('ASTI',894,1226,210);g.fillRect(800,1240,188,7);g.font='700 25px Montserrat,Arial,sans-serif';g.fillText('MOTORSPORT',894,1274,190);for(let i=0;i<8;i++)if(i%2)g.fillRect(884+i*12,1150,12,9);else g.fillRect(884+i*12,1159,12,9)}),
U5=bolak(1024,1140,200,200,()=>{g.translate(1124,1240);g.rotate(-.5);[['#2747c9',0],['#17c0d8',1],['#d63a7a',2],['#2747c9',3]].forEach(([k,i])=>{g.save();g.rotate(i*PI/2);g.fillStyle=k;g.beginPath();g.moveTo(-6,-10);g.lineTo(-6,-72);g.lineTo(62,-72);g.lineTo(40,-46);g.lineTo(18,-46);g.lineTo(18,-10);g.fill();g.fillStyle='#fff8';g.fillRect(-6,-60,44,5);g.restore()})});
const SWC={BK:'#121414',TY:'#17181a',FI:P(.3),RD:'#cc2222',GY:'#5c6367',OR:'#e8742a'},SW=Object.keys(SWC);SW.forEach((n,i)=>{g.fillStyle=SWC[n];g.fillRect((1300+i*70)/q,1140/q,60/q,60/q)});const sw=n=>[(1330+SW.indexOf(n)*70)/q/CW,1-1170/q/CH];
g.save();g.translate(1420/q,1340/q);g.scale(110/q,110/q);g.fillStyle='#0f1112';g.beginPath();g.arc(0,0,1.15,0,7);g.fill();g.fillStyle='#e8742a';g.beginPath();g.arc(0,0,.95,0,7);g.fill();g.fillStyle='#16181a';g.beginPath();g.arc(0,0,.82,0,7);g.fill();g.strokeStyle='#8a9196';g.lineWidth=.025;for(let i=0;i<20;i++){g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(i*PI/10)*.82,Math.sin(i*PI/10)*.82);g.stroke()}g.fillStyle='#aab0b4';g.beginPath();g.arc(0,0,.16,0,7);g.fill();g.restore();
const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=small?4:8;
// ---- shakl
const V=[],U=[],I=[],Nn=[],tor=(fn,uv,a,b,yoq)=>{const o=V.length/3;for(let i=0;i<=a;i++)for(let j=0;j<=b;j++){V.push(...fn(i/a,j/b));U.push(...uv(i/a,j/b))}for(let i=0;i<a;i++)for(let j=0;j<b;j++){const p=o+i*(b+1)+j;yoq?I.push(p,p+b+1,p+1,p+1,p+b+1,p+b+2):I.push(p,p+1,p+b+1,p+1,p+b+2,p+b+1)}return o};
const hisob=(o,i0,tik)=>{const G=new T.BufferGeometry;G.setAttribute('position',new T.Float32BufferAttribute(V.slice(o*3),3));G.setIndex(I.slice(i0).map(i=>i-o));G.computeVertexNormals();const n=G.attributes.normal;tik?.(n);for(let i=0;i<n.count;i++)Nn.push(n.getX(i),n.getY(i),n.getZ(i))};
const nf=small?40:62,nt=small?32:52,fr=u=>u<.5?.5*(u*2)**1.5:1-.5*((1-u)*2)**1.15;// uchlarida zichroq
let i0=I.length,o=tor((u,v)=>nuq(fr(u),v-.5),(u,v)=>{const[x,y]=px(fr(u),v-.5);return[x/CW,1-y/CH]},nf,nt,1);hisob(o,i0,n=>{for(let i=0;i<=nf;i++){const a=i*(nt+1),b=a+nt,x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=Math.hypot(x,y,z)||1;for(const k of[a,b])n.setXYZ(k,x/l,y/l,z/l)}});
// orqa g'ildirak qanoti: tagida bitta tor «kil»
const KT=egri([[0,.3],[.12,.14],[.24,.075],[.6,.07],[.76,.13],[.9,.33],[1,.52]]),KE=egri([[0,.004],[.12,.075],[.35,.115],[.65,.095],[1,.004]]);i0=I.length;o=tor((u,v)=>{const f=.655+u*.3,y=KT(u),h=tg(f)+.09,s=v<.5?1:-1,k=v<.5?v*2:2-v*2;return[L/2-f*L,h+(y-h)*Math.min(1,k*1.12),s*KE(u)*(k>.9?Math.sqrt(Math.max(0,1-((k-.9)/.1)**2)):1)]},()=>sw('FI'),18,20,1);hisob(o,i0);
const nor=(f,t)=>{const e=.004,a=nuq(f-e,t),b=nuq(f+e,t),p=nuq(f,t-e),r=nuq(f,t+e),A=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),B=new T.Vector3(r[0]-p[0],r[1]-p[1],r[2]-p[2]);return B.cross(A).normalize()};
// yopishqoq: markazi (f,y), eni va bo'yi metrda, r — qiyaligi; tepa=1 bo'lsa tomda
const yop=(uv,f0,y0,w,h,s,r=0,tepa=0)=>{const i0=I.length,N=[],o=tor((u,v)=>{let a=(u-.5)*w,b=(.5-v)*h;const A=a*Math.cos(r)-b*Math.sin(r),B=a*Math.sin(r)+b*Math.cos(r);let f,t;if(tepa){f=f0+B/L;t=Math.sign(A)*tZ(f,Math.abs(A))}else{f=f0-s*A/L;t=s*tY(f,y0+B)}const p=nuq(f,t),n=nor(f,t);if(n.y*(p[1]-mr(f))+n.z*p[2]<0)n.negate();N.push(n);return[p[0]+n.x*.004,p[1]+n.y*.004,p[2]+n.z*.004]},(u,v)=>[uv[0]+(uv[2]-uv[0])*u,uv[1]+(uv[3]-uv[1])*v],16,6,1);for(const n of N)Nn.push(n.x,n.y,n.z);
// uchburchaklar tashqariga qarasin
const A=new T.Vector3().fromArray(V,I[i0]*3),B=new T.Vector3().fromArray(V,I[i0+1]*3).sub(A),C=new T.Vector3().fromArray(V,I[i0+2]*3).sub(A);if(B.cross(C).dot(N[0])<0)for(let i=i0;i<I.length;i+=3)[I[i+1],I[i+2]]=[I[i+2],I[i+1]]};
yop(U1,.45,.43,1.42,.0825,1,-.1);yop(U2,.165,.5,.3,.3,1);yop(U3,.17,.5,.34,.243,-1);yop(U4,.775,.655,.2,.125,1,-.12);yop(U5,.052,0,.17,.17,1,0,1);
const push=(G,n)=>{const q=G.index?G.toNonIndexed():G,p=q.attributes.position,m=q.attributes.normal,o=V.length/3;for(let i=0;i<p.count;i++){V.push(p.getX(i),p.getY(i),p.getZ(i));Nn.push(m.getX(i),m.getY(i),m.getZ(i));U.push(...sw(n));I.push(o+i)}};
// tomdagi kamera, qizil favqulodda tugma
{const x=L/2-.392*L,y=tp(.392);push(new T.BoxGeometry(.03,.05,.03).translate(x,y+.015,0),'BK');push(new T.BoxGeometry(.035,.045,.062).translate(x,y+.055,0),'GY');push(new T.CylinderGeometry(.013,.013,.02,12).rotateZ(PI/2).translate(x+.022,y+.058,.014),'BK');for(const s of[-1,1]){const p=nuq(.705,s*tY(.705,.79));push(new T.SphereGeometry(.021,10,8).translate(...p),'RD')}}
// g'ildirak uyasining ichi qora: tagidan bo'shliq ko'rinmaydi
const geo=new T.BufferGeometry;geo.setAttribute('position',new T.Float32BufferAttribute(V,3));geo.setAttribute('normal',new T.Float32BufferAttribute(Nn,3));geo.setAttribute('uv',new T.Float32BufferAttribute(U,2));geo.setIndex(I);
const t=.035,rr=R*.86,ty=new T.LatheGeometry([[rr,-t],[R*.96,-t],[R,-t*.5],[R,t*.5],[R*.96,t],[rr,t]].map(a=>new T.Vector2(...a)),24).rotateX(PI/2).toNonIndexed(),ds=new T.CircleGeometry(rr*1.01,24).translate(0,0,t*.7).toNonIndexed(),wg=new T.BufferGeometry,WU=[];for(let i=0;i<ty.attributes.position.count;i++)WU.push(...sw('TY'));{const a=ds.attributes.uv;for(let i=0;i<a.count;i++)WU.push((1310+a.getX(i)*220)/q/CW,1-(1450-a.getY(i)*220)/q/CH)}
for(const[n,k]of[['position',3],['normal',3]])wg.setAttribute(n,new T.Float32BufferAttribute([...ty.attributes[n].array,...ds.attributes[n].array],k));wg.setAttribute('uv',new T.Float32BufferAttribute(WU,2));
const x1=L/2-.3*L,x2=L/2-.795*L;return{d:EKO,geo,wg,tx,wheels:[[x1,.3,1,0,1,1],[x1,-.3,-1,0,1,1],[x2,.004,1,1,1,1],[x2,-.004,-1,1,1,1]],half:y=>y>.95?.05:.43}}
export const EKO={L,W,H,wh:R,ax:[L/2-.3*L,L/2-.795*L],tw:.07,glow:[.4,.13,.62,.03],mark:null,lak:.42,qur:ekomobil};
