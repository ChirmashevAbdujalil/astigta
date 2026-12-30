// Amir Temur shoh ko'chasi bo'yidagi joylar: kafelar qatori, burchakdagi supermarket, ekranli bino va Pushkin bog'idagi charxpalak.
// Umumiy ko'rinishi 2026-yil sentabrdagi ikki havo suratidan, bino chizmalari OpenStreetMap'dan. Bezak, lavha va charxpalakning aniq o'rni taxminiy.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const PI=Math.PI,C=new T.Color,R=19,H=22.5;
const rang=(g,h)=>{if(g.index)g=g.toNonIndexed();g.deleteAttribute('uv');const n=g.attributes.position.count,a=new Float32Array(n*3);C.set(h);for(let i=0;i<n;i++)a.set([C.r,C.g,C.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g};
// charxpalak: aylanadigan qismi alohida mesh, chiroqlari doim yorug'
let mG,mB;export function charx(g){mG??=new T.MeshLambertMaterial({vertexColors:true});mB??=new T.MeshBasicMaterial({vertexColors:true});const L=[],B=[],q=(w,h,x,y,z,a,c,d=.12)=>L.push(rang(new T.BoxGeometry(w,h,d).rotateZ(a).translate(x,y,z),c)),N=20;
for(const z of[-1.1,1.1])for(let i=0;i<N;i++){const a=i/N*PI*2,b=(i+.5)/N*PI*2;q(R,.1,Math.cos(a)*R/2,Math.sin(a)*R/2,z,a,0xe8ecef);for(const r of[R,R*.72])q(2*r*Math.sin(PI/N)+.05,.16,Math.cos(b)*r*Math.cos(PI/N),Math.sin(b)*r*Math.cos(PI/N),z,b+PI/2,r==R?0x2a62c8:0xe8ecef)}
for(let i=0;i<N;i++){const a=i/N*PI*2;L.push(rang(new T.CylinderGeometry(.06,.06,2.2,5).rotateX(PI/2).translate(Math.cos(a)*R,Math.sin(a)*R,0),0xe8ecef),rang(new T.SphereGeometry(.95,8,6).translate(Math.cos(a)*(R+.2),Math.sin(a)*(R+.2),0),[0xd8423a,0xf0c040,0x3a8a58,0x3a6ac0][i%4]));for(const z of[-1.2,1.2])for(let k=1;k<=9;k++)B.push(rang(new T.BoxGeometry(.34,.34,.06).translate(Math.cos(a)*R*k/9,Math.sin(a)*R*k/9,z),k==9?0x4a7cff:k%3?0xf4f7ff:0x8fe0e8))}
L.push(rang(new T.CylinderGeometry(1,1,3.4,12).rotateX(PI/2),0xc9ced1));for(const[l,m]of[[L,mG],[B,mB]]){const o=new T.Mesh(mergeGeometries(l),m);o.position.y=H;o.castShadow=m==mG;o.onBeforeRender=()=>{o.rotation.z=performance.now()/9000};g.add(o);for(const x of l)x.dispose()}}
export function amir({SUVOQ,SHISHA,METAL,YOL,TOSH,NUR,MAYSA,YOGOCH,GISHT}){const out=[];
// ---- kafelar qatori: ko'chaga yon tomoni bilan turgan ikki qavatli yengil binolar
const LAV=['CHOYXONA','KAFE','LAG‘MON','OSH MARKAZI','SOMSA','GRILL','MUZQAYMOQ','SHASHLIK','FAST FOOD','DIMLAMA','BURGER','NONUSHTA','KOFE'];
for(let q=0;q<2;q++){const n=q?6:7,W=19.4;out.push({n:`Amir Temur kafelari ${q+1}`,x:1718,z:q?-247:-374,yaw:PI/2,r:72,d:[[0,0,n*W/2+1,20]],old:[[0,0,n*W/2+1,22]],c:Array.from({length:n},(_,i)=>[(i-(n-1)/2)*W,-2,9.4,30,7]),make(b){
b.flat(n*W+2,43,YOL,0xb4aea5,0,0);
for(let i=0;i<n;i++)b.at((i-(n-1)/2)*W,0,-2,0,()=>{const k=q*7+i,c=[0x6b4a34,0x4a3a30,0x7a5a40,0x55504c][k%4],l=[0xffa63a,0xff8a2a,0xffa63a,0x5a78ff,0xffa63a,0xb060ff][k%6];
b.box(9,3.1,22,SUVOQ,c,0,0,-4);b.box(9.4,.3,30,SUVOQ,0x3a3633,0,3.1,0);b.box(9,2.9,20,SUVOQ,c,0,3.4,-5);b.box(9.6,.3,31,SUVOQ,0x3a3633,0,6.5,0);
for(const s of[-1,1]){for(const z of[8,14.6])b.box(.18,6.5,.18,METAL,0x2c2a29,s*4.5,0,z);for(let z=-13;z<7;z+=5)b.box(.08,2,3.4,SHISHA,0x55707e,s*4.52,.6,z);for(let z=-13;z<4;z+=5)b.box(.08,1.7,3.4,SHISHA,0x55707e,s*4.52,4.1,z);
for(const y of[3.2,6.6])b.box(.06,.07,30,NUR,l,s*4.74,y,0);for(const y of[3.75,4.3])b.box(.05,.05,9.6,METAL,0x2c2a29,s*4.5,y,10)}
b.box(8.4,2.4,.1,SHISHA,0x55707e,0,.3,7.05);b.box(8.4,2.4,.1,SHISHA,0x55707e,0,3.6,5.05);for(const y of[3.75,4.3])b.box(9,.05,.05,METAL,0x2c2a29,0,y,14.7);for(const y of[3.2,6.6])b.box(9.4,.07,.06,NUR,l,0,y,15.1+(y>5?.45:0));for(const s of[-1,1])for(const z of[8,14.6])b.box(.05,6.2,.05,NUR,l,s*4.62,.2,z);
b.box(8,1,.15,SUVOQ,0x1f1c1a,0,5.4,15.3);b.text(LAV[k%LAV.length],.62,'#ffd9a0',0,5.6,15.4,0,7.4);
for(const s of[-2.4,0,2.4]){b.cyl(.5,.5,.05,YOGOCH,0x8a5a34,s,.72,11.4,10);b.cyl(.05,.05,.72,METAL,0x2c2a29,s,0,11.4,5);for(const e of[-.85,.85])b.box(.42,.45,.42,YOGOCH,0x6d4527,s,0,11.4+e)}
b.nuqta(0,3,15);if(i<n-1){b.daraxt(k%2?'archa':'chinor',W/2,13,k%2?.6:.6);for(let j=0;j<4;j++)b.sph(.1,.1,.1,NUR,l,W/2-1.5+j,3.4-Math.abs(j-1.5)*.2,13,[0,0,0],4)}})}})}
// ---- chorraha burchagidagi to'rt qavatli bino
out.push({n:'Amir Temur supermarketi',x:1818,z:-472.5,yaw:PI-.22,r:42,d:[[0,0,29,9]],old:[[0,11,28,4]],c:[[0,0,54,14,15]],make(b){const c=0xe6dcc6,o=0xf6f2e6;b.flat(58,7,YOL,0xb4aea5,0,10.4);
b.box(54,15,14,SUVOQ,c,0,0,0);b.cyl(7,7,15.6,SUVOQ,c,27,0,0,24);b.cyl(7.4,7.4,.5,SUVOQ,o,27,15.6,0,24);b.box(54.6,.5,14.8,SUVOQ,o,0,15,0);b.box(54,.35,.5,SUVOQ,o,0,4.2,7);b.box(54,.7,.2,TOSH,0x7a6a5c,0,0,7.05);
for(let i=0;i<13;i++){const x=-24.6+i*4.05;b.box(3.3,2.7,.1,SHISHA,0x55707e,x,.8,7.05);b.box(.5,10.6,.25,SUVOQ,o,x-2.02,4.4,7.05);for(let j=0;j<3;j++){b.win(1.9,2.1,x,5.3+j*3.3,7.08);b.box(2.3,.14,.2,SUVOQ,o,x,5.1+j*3.3,7.05)}}
for(let i=-3;i<=3;i++){const a=i*.42+.5;b.at(27+Math.sin(a)*7.02,0,Math.cos(a)*7.02,a,()=>{b.box(2.2,2.7,.08,SHISHA,0x55707e,0,.8,0);for(let j=0;j<3;j++)b.win(1.5,2.1,0,5.3+j*3.3,.05)})}
b.box(30,.06,.06,NUR,0xbff0c8,0,3.7,7.25);b.box(16,2.4,.4,SUVOQ,0xc42a24,6,15.6,6.4);b.text('SUPERMARKET',1.5,'#ffffff',6,16.05,6.65,0,14.5)}});
// ---- yo'l o'tkazgich yonidagi ekranli oq bino
out.push({n:'Amir Temur ekranli bino',x:1717.5,z:98.5,yaw:PI,r:30,d:[[0,0,22,8]],old:[[0,11,20,3]],c:[[0,0,40,12,8.6]],make(b){const c=0xeef0ef,t=0x3a4a4c;b.flat(42,6,YOL,0xb4aea5,0,9);b.box(40,8,12,SUVOQ,c,0,0,0);b.box(41,.7,13,SUVOQ,t,0,8,0);
for(let i=0;i<12;i++){const x=-18.2+i*3.3;b.box(1.5,6,.1,SHISHA,0x3c5058,x,1,6.03);b.box(.3,7.4,.3,SUVOQ,t,x+1.65,.3,6.05)}for(const x of[-14,0,14]){b.box(6,.5,2,SUVOQ,t,x,8.7,5.2);}
for(const s of[-1,1])for(const z of[-3.6,0,3.6]){b.box(.1,6,1.5,SHISHA,0x3c5058,s*20.03,1,z);b.box(.3,7.4,.3,SUVOQ,t,s*20.03,.3,z+1.8)}b.box(23,2.8,.5,SUVOQ,0x101216,1,9,3);for(let i=0;i<3;i++){b.box(6.9,2.4,.06,NUR,[0x2a3fb0,0x5a2a90,0x2a3fb0][i],-6.5+i*7.5,9.2,3.27);b.box(2.2,1.2,.05,NUR,0xd84a6a,-6.5+i*7.5,9.8,3.32)}b.text('ANDIJON',1.1,'#ffffff',1,9.9,3.4,0,6)}});
// ---- Pushkin bog'i: charxpalak, karusel, yo'l-yo'l soyabon
out.push({n:'Charxpalak',x:1833,z:-612,yaw:0,r:46,d:[],old:[[0,0,23,9],[2,38,12,12]],c:[[-9,0,3,7,3],[9,0,3,7,3],[2,38,10,10,3]],make(b){
b.flat(46,18,YOL,0xb7aea2,0,0);b.flat(4,22,YOL,0xb7aea2,2,19);b.disc(12,YOL,0xc9a79c,2,38);b.disc(9,YOL,0x94524a,2,38,7.6);
for(const z of[-2.6,2.6]){for(const s of[-1,1]){const l=Math.hypot(H,9);b.box(.55,l,.55,METAL,0xdfe4e6,s*4.5,(H-l)/2,z,0,s*Math.atan2(9,H))}b.box(10,.3,.3,METAL,0xdfe4e6,0,H*.45,z)}b.cyl(.5,.5,6,METAL,0xc9ced1,0,H,-3,10,{rx:PI/2});b.box(9,.7,4,TOSH,0xb7b0a4,0,0,0);
b.box(3,2.6,2.4,SUVOQ,0x2a62c8,-15,0,5);b.box(3.4,.2,2.8,SUVOQ,0xf4f3f0,-15,2.6,5);b.text('KASSA',.4,'#ffffff',-15,2.05,6.25);
b.at(2,0,38,0,()=>{b.cyl(5,5,.5,SUVOQ,0x8a4ab0,0,0,0,20);b.cyl(.5,.6,4.4,SUVOQ,0xf4e8c8,0,.5,0,12);b.cyl(.3,5.4,1.7,SUVOQ,0x9a5ac8,0,4.4,0,20);b.cyl(5.45,5.45,.35,SUVOQ,0xf0c040,0,4.1,0,20);for(let i=0;i<12;i++){const a=i*PI/6,x=Math.sin(a)*4.1,z=Math.cos(a)*4.1;b.cyl(.03,.03,3.6,METAL,0xe0c060,x,.5,z,5);b.sph(.28,.32,.6,SUVOQ,[0xd8423a,0xf4f3f0,0x3a8a58][i%3],x,1.5,z,[0,a+PI/2,0],5);b.sph(.13,.13,.13,NUR,0xffe0b0,Math.sin(a)*5.5,4.2,Math.cos(a)*5.5,[0,0,0],4)}b.nuqta(0,4,5.6)});
for(const[x,z]of[[-20,-8],[20,-8],[20,10],[-8,10],[-8,26],[13,24]])b.lamp(x,z,4.6,0x2a4a8a);for(const[x,z,t]of[[-21,16,'oqqaragay'],[-14,24,'tut'],[21,20,'chinor'],[18,30,'oqqaragay'],[-18,-13,'chinor'],[-6,-14,'oqqaragay'],[8,-14,'tut'],[20,-14,'oqqaragay'],[-12,40,'chinor'],[16,46,'tut']])b.daraxt(t,x,z,.95)},qosh:charx});
// darvoza: ikki minora va chiroqli ravoq
out.push({n:'Pushkin bog‘i darvozasi',x:1805,z:-586.2,yaw:-1.778,r:14,d:[],old:[[0,0,8,5]],c:[[-6.2,0,2.4,2.4,8],[6.2,0,2.4,2.4,8]],make(b){b.flat(16,9,YOL,0xc9a79c,0,-.5);
for(const s of[-1,1]){b.box(2.2,6.6,2.2,SUVOQ,0xf4efe2,s*6.2,0,0);b.box(2.5,.7,2.5,TOSH,0x7a6a5c,s*6.2,0,0);b.box(2.7,.35,2.7,SUVOQ,0x2a62c8,s*6.2,6.6,0);b.cyl(.1,1.5,2.2,SUVOQ,0x2a62c8,s*6.2,6.95,0,4,{ry:PI/4});b.sph(.22,.22,.22,NUR,0xfff0d0,s*6.2,9.25,0,[0,0,0],6);for(const x of[-1.12,1.12])b.box(.06,6,.06,NUR,0x8fd0ff,s*6.2+x,.6,1.12);b.nuqta(s*6.2,5,1.6)}
for(const[r,c]of[[5.2,0xff7a3a],[4.9,0xffd24a],[4.6,0x4ac8ff]])for(let i=0;i<18;i++){const a=(i+.5)*PI/18;b.box(r*PI/18+.03,.14,.14,NUR,c,Math.cos(a)*r,4.1+Math.sin(a)*r*.75,0,0,a+PI/2)}
b.box(9.4,1.1,.3,SUVOQ,0x1f4f9a,0,4.7,0);b.text('PUSHKIN BOG‘I',.72,'#ffffff',0,4.9,.2,0,8.6);b.text('PUSHKIN BOG‘I',.72,'#ffffff',0,4.9,-.2,PI,8.6)}});
return out}
