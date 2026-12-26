// Yangi kampus — institut taqdimotidagi bosh reja (render) asosida. Bino nomlari va o'lchamlari taxminiy.
import * as T from 'three';
import {detail} from './mat.js';
import {nightHooks,solid,bake,box as wbox,cyl as wcyl,add as wadd,sign,letters,glow,flat,cobble,asph,canvas,rnd,scene,glass} from './world.js';
export const lawns=[],N=new T.Group(),CX=430;N.position.x=CX;scene.add(N);
const PI=Math.PI,WH=0xf1f2f0,GY=0xc5cad0,DK=0x39424e,GR=0x5d8f3c,box=(w,h,d,c,x,y,z,p=N)=>wbox(w,h,d,c,x,y,z,p),cyl=(a,b,h,c,x,y,z,n=20)=>wcyl(a,b,h,c,x,y,z,N,n),add=(g,m,x,y,z)=>wadd(g,m,x,y,z,N),S=(x,z,w,d,h=20)=>solid(CX+x,z,w,d,h);
const G=[],L=[],B=[];// derazalar: oddiy, yonuvchi, ko'k oyna
function win(cx,cz,w,d,R,y0,f,fh,{gx=3,ww=1.7,wh=1.7,s='snew',to}={}){for(const[k,len,off,a]of[['s',w,d/2,0],['n',w,d/2,PI],['e',d,w/2,PI/2],['w',d,w/2,-PI/2]])if(s.includes(k)){const n=Math.max(1,Math.floor((len-.8)/gx));for(let i=0;i<n;i++)for(let j=0;j<f;j++){const u=(i-(n-1)/2)*gx,A=R+a,o=off+.07;(to??(rnd()<.3?L:G)).push([cx+Math.cos(A)*u+Math.sin(A)*o,y0+j*fh+fh/2,cz-Math.sin(A)*u+Math.cos(A)*o,A,ww,wh])}}}
const lawn=(x,z,w,d,c=GR)=>{box(w+.5,.12,d+.5,0xd5d6d2,x,.04,z);box(w,.16,d,c,x,.05,z)};
const flatN=(t,w,d,x,y,z,s)=>flat(t,w,d,x,y,z,s,N);
flatN(asph,276,266,0,.03,-89,7);flatN(cobble,12,100,0,.06,-11,3);flatN(cobble,70,14,0,.07,-64,3);flatN(cobble,68,7,0,.065,-17,3);
// daraxtlar
const T1=[],T2=[],tree=(x,z,s=1,k=1)=>(k?T1:T2).push([x,z,s]),row=(x0,z0,x1,z1,st,s=1,k=1,j=.4)=>{const n=Math.max(1,Math.round(Math.hypot(x1-x0,z1-z0)/st));for(let i=0;i<=n;i++)tree(x0+(x1-x0)*i/n+(rnd()-.5)*j,z0+(z1-z0)*i/n+(rnd()-.5)*j,s*(.85+rnd()*.3),k)};
for(const s of[-1,1]){lawn(s*141,-92,10,268);row(s*138.6,38,s*138.6,-222,5,1.5);row(s*143,38,s*143,-222,5.6,1.8);S(s*140,-92,4,268,5)}lawn(0,-227,280,9);row(-134,-225,134,-225,5,1.5);row(-134,-229,134,-229,5.6,1.8);S(0,-227,280,4,5);
for(const s of[-1,1]){lawn(s*68,40.5,108,5);box(107,.1,.9,0xf2f2ea,s*68,.12,40.5)}
// GULZOR
{const fl=canvas(512,700,g=>{g.fillStyle='#4e8a37';g.fillRect(0,0,512,700);g.lineCap='round';for(let k=0;k<2;k++)for(let i=0;i<7;i++){g.strokeStyle=i%2?'#eef3e2':'#9cc76a';g.lineWidth=9;g.beginPath();const y=k*350;g.moveTo(500,40+y+i*13);g.bezierCurveTo(330-i*10,60+y+i*16,480-i*22,250+y,210+i*16,330+y);g.stroke()}for(const[x,y,r,c]of[[170,120,95,'#e0559a'],[190,240,60,'#f0c02f'],[150,470,100,'#e8536b'],[230,610,95,'#6f3fc0'],[380,560,55,'#f0c02f']]){for(let i=0;i<260;i++){const a=rnd()*6.3,q=Math.sqrt(rnd())*r;g.fillStyle=rnd()<.7?c:['#fff','#ffd64f','#ff8fbd'][rnd()*3|0];g.beginPath();g.arc(x+Math.cos(a)*q,y+Math.sin(a)*q,8,0,7);g.fill()}g.strokeStyle='#f3f6ea';g.lineWidth=7;g.beginPath();g.arc(x,y,r+8,0,7);g.stroke()}});
const P=[];for(const s of[-1,1])for(const z of[4,-38]){box(26.6,.3,36.6,0xe4e4dc,s*18,.05,z);const m=add(new T.PlaneGeometry(26,36),detail(new T.MeshLambertMaterial({map:fl}),'lawn'),s*18,.23,z);m.rotation.x=-PI/2;m.scale.x=-s;lawns.push(m);m.material.side=T.DoubleSide;m.castShadow=false;for(const[u,v,r,c]of[[.33,.17,4.6,[0xe0559a,0xff9cc8]],[.37,.34,3,[0xf0c02f]],[.29,.67,4.8,[0xe8536b,0xff8f7a]],[.45,.87,4.4,[0x7a49cc,0xb58af0]],[.74,.8,2.6,[0xf0c02f,0xffe27a]]])for(let i=0;i<34;i++){const a=rnd()*6.3,q=Math.sqrt(rnd())*r;P.push([s*18-s*(u-.5)*26+Math.cos(a)*q,.38+rnd()*.2,z+(v-.5)*36+Math.sin(a)*q,c[rnd()*c.length|0]])}}
const bush=new T.Group;wadd(new T.IcosahedronGeometry(.34,1),0x000000,0,-.02,0,bush).scale.y=.7;for(let i=0;i<30;i++){const a=i*2.4,r=.4*Math.sqrt((i+.5)/30),f=wadd(new T.IcosahedronGeometry(.062+i%3*.012,0),i%7?0xffffff:0xfff0b8,Math.cos(a)*r,.24-r*r*1.1+i%4*.035,Math.sin(a)*r,bush);f.rotation.set(i,i*2,0);f.scale.y=.6}bake(bush);
const o=new T.InstancedMesh(bush.children[0].geometry,detail(new T.MeshLambertMaterial({vertexColors:true}),'flower'),P.length),m=new T.Matrix4,c=new T.Color;P.forEach((q,i)=>{o.setMatrixAt(i,m.makeTranslation(q[0],q[1],q[2]));o.setColorAt(i,c.set(q[3]))});N.add(o);for(const s of[-1,1])row(s*32.3,24,s*32.3,-55,7,.7)}
// BOSH BINO: gumbazli markaz va ikki qanot
{const z0=-93.5;for(const s of[-1,1]){const a=s*.95,dx=Math.sin(a),dz=Math.cos(a),R=a,c=(q,h,w,d,col,y,off=0)=>{const b=box(w,h,d,col,dx*q+dz*off,y,z0+dz*q-dx*off);b.rotation.y=R;return b};
c(27,16,15,34,WH,8);c(27,1.2,16.5,36,GY,16.6);c(26,2.2,9,30,WH,18.2);c(26,.5,6,28,DK,19.5);c(43.6,18.5,18,2.6,WH,9.25);for(const k of[-6,0,6])c(45,16,2,1.2,GY,8,k);
win(dx*27,z0+dz*27,15,34,R,.6,4,3.8,{gx:2.6,ww:2.3,wh:3,s:'ew',to:B});for(let q=14;q<46;q+=5)S(dx*q,z0+dz*q,12,12,18);
const w=add(new T.CircleGeometry(40,24,PI*1.5+(s>0?.16:-.8),.64),GR,0,.1,z0);w.rotation.x=-PI/2;w.castShadow=false}
cyl(18,18,17,WH,0,8.5,z0,40);cyl(20,20,1.3,GY,0,17.4,z0,40);cyl(16,18,3,WH,0,19.4,z0,8);cyl(13.5,15.5,1.2,DK,0,21.4,z0,8);add(new T.SphereGeometry(13.5,32,10,0,6.3,0,PI/2),0xa9c3d6,0,21.8,z0).scale.y=.36;S(0,z0,30,30,22);
cyl(5.5,5.5,14,glass,0,7,z0+19,28);for(let i=0;i<5;i++)cyl(5.8,5.8,.35,WH,0,.4+i*3.4,z0+19,28);cyl(6.4,6.4,.9,WH,0,14.4,z0+19,28);S(0,z0+18,11,12,15);
box(27,2.6,1.4,WH,0,17.2,z0+22.5);for(const s of[-1,1])box(1,16,1,WH,s*12.8,8,z0+22.5);letters('ANDIJON DAVLAT TEXNIKA INSTITUTI',26,1.7,0,17.2,z0+23.25,0x1f4f94,0xdfe8ff,N);
for(let i=0;i<3;i++)cyl(8.2-i*.7,8.2-i*.7,.2,0xd9d9d4,0,.1+i*.2,z0+19,28);glow(0x4a63c8,30,0,17,z0+25,N,8);glow(0xffd9a0,14,0,5,z0+27,N,8)}
// oddiy blok
function block(x,z,w,d,f,o={}){const H=f*3.6+1;box(w,H,d,o.c??WH,x,H/2,z);box(w+.8,.5,d+.8,o.roof??GY,x,H+.2,z);box(w+.3,.7,d+.3,0x8c929a,x,.35,z);S(x,z,w,d,H);win(x,z,w,d,0,.8,f,3.6,o.w);return H}
for(const s of[-1,1]){
// old qatordagi o'quv binolari: ustunli kirish, ko'k oyna
{const x=s*48,z=14,H=block(x,z,24,18,4);box(9,12,.6,glass,x,6.6,z+9.1);win(x,z+.5,9,18,0,.8,3,3.8,{gx:2.2,ww:2,wh:3.3,s:'s',to:B});for(const k of[-5.6,5.6])box(1.3,H,1.6,WH,x+k,H/2,z+9.6);box(9.4,.8,4.6,WH,x,4.6,z+12);for(const k of[-4,4]){box(.8,4.4,.8,WH,x+k,2.2,z+13.6);S(x+k,z+13.6,.8,.8,4)}sign(s<0?'1-O‘QUV BINOSI':'2-O‘QUV BINOSI',7.6,.65,x,4.6,z+14.33,'#1f4f94','#fff',0,N);box(16,1.6,12,WH,x,H+1.1,z);glow(0xffd9a0,8,x,3,z+13,N,5)}
// orqadagi uzun bino
{const x=s*44,z=-30;block(x,z,18,46,5);box(13,3,30,WH,x,20.6,z-5);box(14,.5,31,GY,x,22.2,z-5);box(3,9,12,WH,x-s*10,4.5,z-4);win(x-s*10,z-4,3,12,0,.6,2,4,{gx:3.6,ww:3,wh:3,s:s<0?'e':'w',to:B});S(x-s*10,z-4,3,12,9);if(s<0)sign('TALABALAR OSHXONASI',9,.9,-32.3,7.6,z-4,'#b8432f','#fff',PI/2,N);lawn(s*55,z,2.4,46);row(s*55,-9,s*55,-51,5,1.05)}
// silindrli uzun bino
{const x=s*86,z=14,H=18.6;box(40,H,14,0x3c4a5c,x,H/2,z);S(x,z,40,14,H);cyl(9.5,9.5,H,0x3c4a5c,s*112,H/2,z,36);S(s*112,z,17,17,H);for(let i=0;i<=5;i++){const y=.7+i*3.6;box(40.8,1.5,14.8,WH,x,y,z);cyl(9.95,9.95,1.5,WH,s*112,y,z,36)}for(let i=0;i<9;i++)for(const k of[-1,1])box(.7,H,.5,WH,x-18+i*4.5,H/2,z+k*7.2);cyl(9,9.8,.8,GY,s*112,H+1.1,z,36);box(39,.6,13,GY,x,H+1,z);box(5,H+2.4,1.2,0x5c93c4,s*99,H/2+1,z+7.6);win(x,z,40,14,0,.7,5,3.6,{gx:4.5,ww:3.7,wh:1.9,s:'sn'});lawn(s*90,25.4,54,3.4);row(s*64.5,25.4,s*115,25.4,4.6,1.1)}
// yon minora va ikki orqa minora
const tower=(x,z,w,d,ax)=>{for(let i=-1;i<=1;i++){const h=i?50:55,X=x+(ax?0:i*w/3),Z=z+(ax?i*d/3:0),ww=ax?w:w/3-.5,dd=ax?d/3-.5:d;box(ww,h,dd,WH,X,h/2,Z);win(X,Z,ww,dd,0,2.4,14,3.4,{gx:2.6,ww:1.5,wh:1.8});box(ax?w+.5:2,h,ax?2:d+.5,0x49566a,X,h/2-.5,Z);box(ww+1,.6,dd+1,GY,X,h+.3,Z);box(ww*.72,3,dd*.72,WH,X,h+2,Z);const r=box(ww*.95,.5,dd*.95,0x7f8c9a,X,h+4,Z);r.rotation[ax?'x':'z']=.1}S(x,z,w,d,55);box(ax?6:8,.5,ax?8:6,GY,x-(ax?s*(w/2+2):0),4,z+(ax?0:d/2+2));sign('TALABALAR TURAR JOYI',7.6,.7,x-(ax?s*(w/2+5.1):0),4,z+(ax?0:d/2+5.1),'#1f4f94','#fff',ax?-s*PI/2:0,N);glow(0xffd9a0,9,x-(ax?s*(w/2+3):0),3,z+(ax?0:d/2+4),N,5)};
tower(s*110,-34,15,36,1);tower(s*34,-136,36,15,0);lawn(s*32,-116,44,4);row(s*13,-116,s*52,-116,4.4,1);
// kichik binolar
block(s*62,-184,12,26,2,{roof:DK});box(4,3,8,WH,s*54.5,1.5,-184);S(s*54.5,-184,4,8,3)}
// chap: soatli bino; o'ng: ko'k oynali bino
{const H=block(-80,-86,44,18,3);box(30,2.4,10,GY,-80,H+1.4,-86);box(11,H+1.4,6,WH,-80,H/2+.7,-76);S(-80,-76,11,6,12);win(-80,-76,11,6,0,1,2,4,{gx:3.2,ww:2.8,wh:3.2,s:'s',to:B});const c=add(new T.CylinderGeometry(1.5,1.5,.3,24),0xffffff,-80,10.6,-72.9);c.rotation.x=PI/2;box(.12,1.1,.1,DK,-80,11,-72.7);box(.8,.12,.1,DK,-79.6,10.6,-72.7);sign('KUTUBXONA',8,.9,-80,8.6,-72.9,'#1f4f94','#fff',0,N);glow(0xffd9a0,10,-80,4,-70,N,6)}
{const x=80,z=-84;box(40,11,16,glass,x,5.5,z);win(x,z,40,16,0,.8,2,4.6,{gx:3.3,ww:2.9,wh:4,to:B});for(let i=0;i<8;i++)box(1,11,1.2,WH,x-19.5+i*5.57,5.5,z+8.3);box(41.5,1.6,18,WH,x,11.4,z);box(40,.6,16.6,0x3b3f78,x,12.4,z);S(x,z,40,17,12);sign('SPORT MAJMUASI',11,1.1,x,11.4,z+9.06,'#1f4f94','#fff',0,N);glow(0xbcd4ff,24,x,5,z+11,N,8)}
// sport maydonchalari
const court=(x,z,w,d,c,b)=>{box(w,.14,d,b,x,.06,z);box(w-2,.16,d-2,c,x,.07,z);for(const[a,e,X,Z]of[[w-3,.12,x,z-d/2+1.6],[w-3,.12,x,z+d/2-1.6],[.12,d-3,x-w/2+1.6,z],[.12,d-3,x+w/2-1.6,z],[.12,d-3,x,z]])box(a,.18,e,0xffffff,X,.075,Z);const r=add(new T.RingGeometry(1.5,1.65,24),0xffffff,x,.175,z);r.rotation.x=-PI/2;for(const k of[-1,1]){cyl(.06,.06,3,DK,x+k*(w/2-1.4),1.5,z,6);box(.1,1,1.6,0xffffff,x+k*(w/2-1.7),3,z)}},quad=(x,z,a,b)=>[[-1,-1,0xc23a35],[1,-1,0x59a6cf],[-1,1,0xe0ab3f],[1,1,0x3b6b3a]].forEach(([i,j,c])=>court(x+i*a/2,z+j*b/2,a-.6,b-.6,c,0x2b4f96));
quad(-82,-34,17,15);quad(82,-34,17,15);quad(74,-110,18,12);
// STADION
export const ST={x:CX,z:-186};{const z=-186,sh=(l,r)=>{const s=new T.Shape;s.moveTo(-l,-r);s.lineTo(l,-r);s.absarc(l,0,r,-PI/2,PI/2);s.lineTo(-l,r);s.absarc(-l,0,r,PI/2,PI*1.5);return s},f=(s,c,y)=>{const m=add(new T.ShapeGeometry(s,24),c,0,y,z);m.rotation.x=-PI/2;m.castShadow=false};
f(sh(24,24),0xd9927a,.07);f(sh(24,23),0xb84a3a,.1);for(const r of[21.6,20.2,18.8,17.4]){const s=sh(24,r);s.holes.push(sh(24,r-.12));f(s,0xf5e9e2,.13)}f(sh(24,16),0xd8607a,.14);
for(let i=0;i<8;i++)box(6.5,.04,30,i%2?0x4f9a3c:0x5cab46,-22.75+i*6.5,.17,z);const ln=(w,d,x,q)=>box(w,.03,d,0xffffff,x,.2,z+q);ln(52,.14,0,15);ln(52,.14,0,-15);for(const x of[-26,0,26])ln(.14,30,x,0);for(const s of[-1,1]){ln(.14,14,s*19,0);ln(7,.14,s*22.5,7);ln(7,.14,s*22.5,-7);for(const k of[-1,1])box(.14,2.6,.14,0xffffff,s*26,1.4,z+k*4);box(.14,.14,8.1,0xffffff,s*26,2.7,z);const n=add(new T.PlaneGeometry(8,2.6),new T.MeshBasicMaterial({color:0xffffff,wireframe:false,transparent:true,opacity:.28,side:T.DoubleSide}),s*27.4,1.4,z);n.rotation.y=PI/2;n.castShadow=false}
const c=add(new T.RingGeometry(3.6,3.75,32),0xffffff,0,.215,z);c.rotation.x=-PI/2;box(1,.05,8,0xffffff,0,.12,z+20);
for(let i=0;i<4;i++){box(60,.45,1,[0x4a9fd0,0xffffff][i%2],0,.3+i*.45,z-25.4-i)}S(0,z-26.9,60,4,2);for(const a of[-1,1])for(const b of[-1,1]){cyl(.15,.25,15,GY,a*46,7.5,z+b*21,8);box(3,1.6,.3,WH,a*46,15,z+b*21);glow(0xe8f0ff,8,a*46,15,z+b*20.6,N);S(a*46,z+b*21,.5,.5,3)}}
// avtoturargohlar
const cp=[],cc=[0xf4f5f3,0xe9ebec,0x20252c,0x8b8f94,0x7b1f26,0x3a78b5,0xe7d9a8];function park(x,z,w,d){for(let a=-w/2+3;a<=w/2-3;a+=11)for(let b=-d/2+2;b<=d/2-2;b+=3){box(5,.03,.1,0xe8ebee,x+a,.06,z+b);if(rnd()<.4&&b<d/2-4)cp.push([x+a,z+b+1.5])}}
park(-104,-182,46,48);park(104,-182,46,48);park(114,-92,20,56);park(-116,-92,16,56);
{const g=new T.Group;const P=(pts,w,c)=>wadd(new T.ExtrudeGeometry(new T.Shape(pts.map(a=>new T.Vector2(...a))),{depth:w,bevelEnabled:false}),c,0,0,-w/2,g);P([[-2.1,.35],[2.1,.35],[2.15,.75],[1.1,.95],[-2.1,.98]],1.6,0xffffff);P([[-1.6,.95],[1.05,.95],[.4,1.48],[-1.05,1.48]],1.35,0x26323f);for(const a of[-1.35,1.35])wbox(.62,.62,1.66,0x14161a,a,.32,0,g);bake(g);const o=new T.InstancedMesh(g.children[0].geometry,bake.car,cp.length),m=new T.Matrix4,c=new T.Color;cp.forEach((q,i)=>{o.setMatrixAt(i,m.makeTranslation(q[0],.03,q[1]));o.setColorAt(i,c.set(cc[rnd()*7|0]));S(q[0],q[1],4.3,1.7,1.5)});o.castShadow=true;N.add(o)}
for(const s of[-1,1]){for(const[x0,x1,z]of[[78,126,-156],[78,126,-210],[80,124,-148]]){lawn(s*(x0+x1)/2,z,x1-x0,2.6);row(s*x0,z,s*x1,z,4.4,1.1)}lawn(s*75,-183,3,46);row(s*75,-162,s*75,-204,4.4,1.1);lawn(s*46,-101,8,12);row(s*44,-97,s*44,-105,4,.9);row(s*48,-97,s*48,-105,4,.9);for(const x of[37,59])tree(s*x,27,.9);lawn(s*82,-64,40,2.4);row(s*64,-64,s*100,-64,5,.8);
for(let z=20;z>-60;z-=20){cyl(.07,.1,4,GY,s*4.6,2,z,8);const b=add(new T.SphereGeometry(.3,12,8),new T.MeshBasicMaterial({color:0xf5f3ea}),s*4.6,4.1,z);glow(0xfff0d0,4,s*4.6,4.1,z,N)}
box(15,1.5,1,0xe9e6da,s*17,.9,42);box(15.4,.4,1.4,DK,s*17,.2,42);letters(s<0?'YANGI KAMPUS':'TEXNIKA INSTITUTI',12.5,1,s*17,.95,42.55,0x1f4f94,0xdfe8ff,N);S(s*17,42,15.4,1.2,2)}
for(let x=-300;x<=126;x+=18){cyl(.08,.12,8,0x3a3f44,x,4,53.3,8);box(.2,.12,2.6,0x3a3f44,x,8,54.4);glow(0xb8935c,3.6,x,7.8,55.4,N)}
// ko'cha bo'yidagi shahar (taxminiy)
for(let i=0;i<9;i++)block(-218+i*42,108+i%2*6,32,12,4+i%4,{c:[0xd9c7a6,0xcfb8a0,0xe4dccb,0xc9d0d0][i%4]});for(let x=-296;x<140;x+=13)tree(x,76.4,1.2,0);for(let i=0;i<26;i++)tree(-262+rnd()*105,34-rnd()*95,1.1+rnd()*.7,i%2);
// daraxtlarni joylash
const plant=(L,mk)=>{const g=new T.Group;mk(g);bake(g);const o=new T.InstancedMesh(g.children[0].geometry,bake.leaf,L.length),d=new T.Object3D;L.forEach((q,i)=>{d.position.set(q[0],0,q[1]);d.scale.setScalar(q[2]);d.rotation.y=i*1.7;d.updateMatrix();o.setMatrixAt(i,d.matrix)});o.castShadow=o.receiveShadow=true;N.add(o)};
plant(T1,g=>{wcyl(.1,.16,1,0x6b4a38,0,.5,0,g,5);for(const[r,h,y,c]of[[1.25,2.2,1.6,0x3f7a35],[1,2,2.7,0x4a8a3c],[.65,1.7,3.8,0x5a9c45]])wadd(new T.ConeGeometry(r,h,8),c,0,y,0,g)});
plant(T2,g=>{wcyl(.14,.24,3,0x6d5238,0,1.5,0,g,6);for(const[x,y,z,r]of[[0,4.2,0,1.6],[1,3.5,.4,1.1],[-.9,3.6,-.5,1.2]])wadd(new T.IcosahedronGeometry(r,1),0x5f8a3c,x,y,z,g)});
bake(N,bake.w);
{const mk=(A,m)=>{const o=new T.InstancedMesh(new T.PlaneGeometry(1,1),m,A.length),d=new T.Object3D;A.forEach((q,i)=>{d.position.set(q[0],q[1],q[2]);d.rotation.y=q[3];d.scale.set(q[4],q[5],1);d.updateMatrix();o.setMatrixAt(i,d.matrix)});N.add(o)},M=(c,e)=>detail(new T.MeshStandardMaterial({color:c,roughness:.1,metalness:.78,emissive:e,emissiveIntensity:0,polygonOffset:c!=0x566c82,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),'glass'),l=M(0x566c82,0xffc873),b=M(0x5a9fd8,0x9fc4ff);nightHooks.push(n=>{l.emissiveIntensity=n?.8:0;b.emissiveIntensity=n?.4:0});mk(G,M(0x566c82,0));mk(L,l);mk(B,b)}
