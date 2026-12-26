// Kampus: darvoza, panjara, yotoqxona, archa — institut rasmlari asosida; qolgan binolar taxminiy.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {detail} from './mat.js';
export const scene=new T.Scene(),W=new T.Group(),base=new T.Group(),lights=[],solids=[],nightOnly=[],nightHooks=[];scene.add(W,base);
let sd=7;export const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
const mats={};export const M=c=>mats[c]??=Object.assign(new T.MeshLambertMaterial({color:c}),{userData:{b:1}});
export const glass=detail(new T.MeshStandardMaterial({color:0x53687e,roughness:.09,metalness:.82}),'glass');
export function add(g,m,x,y,z,p=W){const o=new T.Mesh(g,typeof m=='number'?M(m):m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
export const box=(w,h,d,c,x,y,z,p)=>add(new T.BoxGeometry(w,h,d),c,x,y,z,p);
export const cyl=(a,b,h,c,x,y,z,p,n=10)=>add(new T.CylinderGeometry(a,b,h,n),c,x,y,z,p);
const ball=(r,c,x,y,z,p,d=1)=>add(new T.IcosahedronGeometry(r,d),c,x,y,z,p);
export const solid=(x,z,w,d,h=20)=>solids.push([x-w/2,z-d/2,x+w/2,z+d/2,h]);
// bitta rangli qismlarni bitta meshga birlashtirish (tezlik uchun)
export function bake(g,mat){g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),L=[],gs=[];g.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.material.userData.b)L.push(o)});
for(const o of L){let q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();q.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));q.deleteAttribute('uv');const n=q.attributes.position.count,a=new Float32Array(n*3),c=o.material.color;for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);q.setAttribute('color',new T.BufferAttribute(a,3));gs.push(q);o.removeFromParent()}
if(gs.length){const m=new T.Mesh(mergeGeometries(gs),mat??bake.m);m.castShadow=m.receiveShadow=true;g.add(m)}return g}
bake.m=detail(new T.MeshLambertMaterial({vertexColors:true}),'cloth');bake.w=detail(new T.MeshLambertMaterial({vertexColors:true}),'world');bake.leaf=detail(new T.MeshLambertMaterial({vertexColors:true}),'leaf');bake.car=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.18,envMapIntensity:1.1});
export function canvas(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
const fit=(g,t,x,y,w,s,f='900')=>{g.font=`${f} ${s}px Montserrat,Arial,sans-serif`;const m=g.measureText(t).width;if(m>w)g.font=`${f} ${s*w/m}px Montserrat,Arial,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y)};
export function plane(t,w,h,x,y,z,ry=0,p=W,o={}){const m=add(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map:t,...o}),x,y,z,p);m.rotation.y=ry;m.castShadow=false;return m}
export const sign=(t,w,h,x,y,z,bg,fg,ry=0,p=W)=>plane(canvas(1024,Math.round(1024*h/w),(g,a,b)=>{g.fillStyle=bg;g.fillRect(0,0,a,b);g.fillStyle=fg;fit(g,t,a/2,b/2,a*.94,b*.7)}),w,h,x,y,z,ry,p);
// hajmli harflar: kunduzi to'q, kechasi yonadi
export function letters(t,w,h,x,y,z,day,night,p=W){const tx=canvas(2048,Math.round(2048*h/w),(g,a,b)=>{g.fillStyle='#fff';fit(g,t,a/2,b/2,a*.98,b*.95)});const ms=[];for(let i=0;i<6;i++){const m=new T.MeshBasicMaterial({map:tx,transparent:true,alphaTest:.35,color:day});const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.position.set(x,y,z+i*.035);p.add(o);ms.push(m)}
nightHooks.push(n=>ms.forEach((m,i)=>m.color.set(n?(i==5?night:0x4a5cff):day)))}
const glowT=canvas(64,64,g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.25,'#ffffffa0');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,64,64)});
export function glow(c,s,x,y,z,p=W,sy=s){const o=new T.Sprite(new T.SpriteMaterial({map:glowT,color:c,blending:T.AdditiveBlending,depthWrite:false,fog:false}));o.scale.set(s,sy,1);o.position.set(x,y,z);p.add(o);nightOnly.push(o);return o}
export function dots(P,C,size,p=scene,night=true){const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));const o=new T.Points(g,new T.PointsMaterial({size,map:glowT,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));p.add(o);if(night)nightOnly.push(o);return o}
export function inst(g,m,ps,p=W,ry){const o=new T.InstancedMesh(g,m,ps.length),d=new T.Object3D;ps.forEach((q,i)=>{d.position.set(q[0],q[1],q[2]);d.rotation.y=ry??q[3]??0;d.updateMatrix();o.setMatrixAt(i,d.matrix)});o.castShadow=o.receiveShadow=true;o.frustumCulled=false;p.add(o);return o}
const I=c=>new T.MeshLambertMaterial({color:c});
const SL=0x4a5564,CR=0xf1eed8,GR=0x8b929b,WH=0xe9ebea,DK=0x20262f;
// yer
// to'q choklar, qirrasi yorug' g'ishtchalar va mayda zarralar; bump xaritasi sifatida ham ishlaydi
export const cobble=canvas(1024,1024,g=>{g.scale(2,2);g.fillStyle='#7b7a76';g.fillRect(0,0,512,512);let k=5;const r=()=>(k=k*16807%2147483647)/2147483647;for(let y=0;y<16;y++){const c=[];for(let x=0;x<8;x++)c.push(r());for(let x=-1;x<9;x++){const q=c[(x+8)%8],v=150+q*44|0,w=q*10|0,X=x*64+(y%2)*32+2,Y=y*32+2;g.fillStyle=`rgb(${v+w},${v+4},${v+3-w})`;g.beginPath();g.roundRect(X,Y,60,28,3);g.fill();g.fillStyle='#ffffff2e';g.fillRect(X+2,Y+1,56,2);g.fillStyle='#0000001f';g.fillRect(X+2,Y+25.5,56,2)}}for(let i=0;i<16000;i++){g.fillStyle=r()>.5?'#ffffff16':'#0000001a';g.fillRect(r()*512,r()*512,1.3,1.3)}});cobble.bs=2.4;
export const asph=canvas(1024,1024,g=>{let k=9;const r=()=>(k=k*16807%2147483647)/2147483647;g.fillStyle='#626366';g.fillRect(0,0,1024,1024);for(let i=0;i<70000;i++){const v=66+r()*66|0;g.fillStyle=`rgba(${v},${v},${v+3},.5)`;const s=1+r()*2.4;g.fillRect(r()*1024,r()*1024,s,s)}g.strokeStyle='#2c2d30a0';g.lineCap='round';for(let i=0;i<5;i++){let x=150+r()*700,y=150+r()*700,a=r()*6.3;g.lineWidth=1.2+r()*1.4;g.beginPath();g.moveTo(x,y);for(let j=0;j<14;j++){a+=(r()-.5)*1.1;x+=Math.cos(a)*22;y+=Math.sin(a)*22;g.lineTo(x,y)}g.stroke()}});asph.bs=1.5;
export const flat=(t,w,d,x,y,z,s,p=W)=>{const q=t.clone();q.wrapS=q.wrapT=T.RepeatWrapping;q.repeat.set(w/s,d/s);const o=add(new T.PlaneGeometry(w,d),detail(new T.MeshLambertMaterial({map:q,bumpMap:q,bumpScale:t.bs??1}),'ground'),x,y,z,p);o.rotation.x=-Math.PI/2;o.castShadow=false};
box(2400,.2,1800,0x6f8a4c,200,-.14,0,base);flat(asph,1500,16,250,.02,62,6,base);flat(cobble,712,10,224,.05,49,3,base);flat(cobble,712,5,224,.05,72.5,3,base);
flat(cobble,12,98,-5,.04,-5,3);flat(cobble,96,10,2,.035,-12,3);flat(cobble,30,20,14,.036,34,3);flat(cobble,26,12,-20,.036,34,3);flat(cobble,80,9,-2,.034,-24,3);
for(let x=-300;x<800;x+=8)box(3.5,.02,.18,0xf4f4ee,x,.03,62,base);for(let i=0;i<8;i++)box(.7,.02,14,0xf4f4ee,3+i*1.2,.035,62);
for(const z of[54,70])for(const[a,b]of z==54?[[-125,-10.5],[1,419],[441,580]]:[[-125,580]])box(b-a,.16,.3,0xc9c9c4,(a+b)/2,.06,z,base);
// DARVOZA
{const z=44,p=new T.Group;p.position.z=z;W.add(p);
box(27,1.9,6,CR,0,5.65,0,p);box(27.3,.45,6.3,SL,0,6.75,0,p);box(27.2,.35,6.2,SL,0,4.6,0,p);box(26.4,.1,5.6,WH,0,4.4,0,p);
letters('ANDIJON DAVLAT TEXNIKA INSTITUTI',23.5,1.45,.3,5.68,3.03,0x1c2536,0xffffff,p);
for(const[x,w]of[[-11.9,3.2],[11.9,3.2]]){box(w,1.1,4.6,CR,x,3.85,0,p);box(w+.2,.4,4.8,SL,x,3.2,0,p);for(const a of[-1,1])for(const b of[-1,1])box(.45,3,.45,SL,x+a*(w/2-.2),1.6,b*2,p);box(w+.1,.9,4.7,DK,x,.45,0,p);solid(x,z,w,4.8,7)}
box(5.4,1.1,4.6,CR,3.4,3.85,0,p);box(5.6,.3,4.8,SL,3.4,3.25,0,p);box(5.1,1.7,4.3,glass,3.4,2.35,0,p);box(5.4,.9,4.6,CR,3.4,1.1,0,p);box(5.6,.65,4.8,DK,3.4,.32,0,p);for(const a of[-2.6,-.9,.9,2.6])for(const b of[-1,1])box(.22,2.6,.12,SL,3.4+a,2.2,b*2.2,p);solid(3.4,z,5.6,4.8,7);
for(let i=0;i<4;i++){box(.22,1.05,1.5,0x9aa3ab,6.9+i*1.05,.55,0,p)}
const fil=canvas(512,512,g=>{g.lineCap='round';g.strokeStyle='#39424d';g.lineWidth=16;g.strokeRect(8,120,496,384);g.beginPath();g.moveTo(8,120);g.quadraticCurveTo(300,-10,504,60);g.lineTo(504,500);g.stroke();g.save();g.beginPath();g.rect(16,120,480,290);g.clip();g.fillStyle='#c4c9cc';for(let i=0;i<330;i++){g.save();g.translate(rnd()*512,100+rnd()*320);g.rotate(rnd()*6.3);g.beginPath();g.ellipse(0,0,19,5,0,0,7);g.fill();g.restore()}g.restore();g.lineWidth=12;g.beginPath();g.moveTo(8,500);g.quadraticCurveTo(200,240,504,400);g.stroke();g.beginPath();g.moveTo(8,130);g.quadraticCurveTo(330,190,504,400);g.stroke();g.lineWidth=7;for(let i=0;i<8;i++){g.beginPath();g.ellipse(70+i*56,455,15,32,0,0,7);g.stroke()}});
for(const s of[-1,1]){const h=new T.Group;h.position.set(s<0?-10.2:.45,0,-1);h.rotation.y=s<0?1.9:1.25;p.add(h);plane(fil,4.6,4,2.3,2.1,0,0,h,{alphaTest:.5,side:T.DoubleSide}).castShadow=true}
box(8.6,3.6,.2,WH,18.6,2.4,.1,p);plane(canvas(1024,430,g=>{const l=g.createLinearGradient(0,0,1024,0);l.addColorStop(0,'#9fd6f0');l.addColorStop(1,'#f5fafc');g.fillStyle=l;g.fillRect(0,0,1024,430);[['#1eb5e8',0],['#fff',26],['#2fae4e',52]].forEach(([c,o])=>{g.strokeStyle=c;g.lineWidth=26;g.beginPath();g.moveTo(40+o,0);g.bezierCurveTo(260+o,140,-30+o,260,150+o,430);g.stroke()});g.fillStyle='#1c4f8f';['MUSTAQILLIK —','MUQADDAS NE’MAT,','ULKAN MAS’ULIYAT.'].forEach((t,i)=>fit(g,t,610,110+i*80,720,64));for(let i=0;i<70;i++){g.fillStyle=['#d8344a','#ef6a7c','#4a8a3f'][i%3];g.beginPath();g.arc(rnd()*1024,390+rnd()*40,11,0,7);g.fill()}}),8.4,3.4,18.6,2.4,.22,0,p);solid(18.6,z,9,1,4);
glow(0x4c5cff,30,0,5.8,z+3.6,W,6);glow(0xffffff,6,9,3,z-2,W,3)}
// PANJARA
const garP=[],garC=[],warm=[[1,.55,.12],[1,.68,.25],[1,.5,.1]],putDot=(x,y,z,c)=>{garP.push(x,y,z);garC.push(...c)};
{const leaf=canvas(256,384,g=>{g.strokeStyle='#4a4037';g.lineWidth=14;g.strokeRect(7,7,242,370);g.strokeStyle='#b39a72';g.lineCap='round';g.lineWidth=8;for(const[x,y,r]of[[20,360,0],[236,250,2],[20,190,1],[236,90,3]])for(let i=-6;i<=6;i++){const a=(r%2?-1:1)*0+(x<128?-.8:-2.35)+i*.13;g.beginPath();g.moveTo(x+Math.cos(a)*34,y+Math.sin(a)*34);g.quadraticCurveTo(x+Math.cos(a+.1)*90,y+Math.sin(a+.1)*90,x+Math.cos(a)*(165-Math.abs(i)*9),y+Math.sin(a)*(165-Math.abs(i)*9));g.stroke()}});
const pan=[],post=[],fin=[];const seg=(a,b)=>{for(let x=a;x<b-.1;x+=2)pan.push([x+1,1.75,44]);for(let x=a;x<=b;x+=4){post.push([x,1.6,44]);fin.push([x,3.15,44])}box(b-a,.5,.7,0x4f545c,(a+b)/2,.25,44);solid((a+b)/2,44,b-a,.7,3);for(let x=a;x<b;x+=.17){const n=1+rnd()*4|0;for(let k=0;k<n;k++)putDot(x,2.95-k*.13,44.12,warm[k%3])}
for(let x=a+3;x<b;x+=8){const q=add(new T.TorusGeometry(.42,.1,6,16),0x2f6b3a,x,1.9,44.15);q.castShadow=false;for(let i=0;i<16;i++)putDot(x+Math.cos(i*.4)*.42,1.9+Math.sin(i*.4)*.42,44.28,[[1,1,1],[.4,1,.5],[1,.3,.3]][i%3]);for(const s of[-1,1]){const b2=add(new T.ConeGeometry(.17,.36,4),0xc21f2b,x+4+s*.17,2.5,44.2);b2.rotation.z=s*Math.PI/2}}};
seg(-121,-21);seg(23,107);
inst(new T.PlaneGeometry(1.75,2.4),new T.MeshLambertMaterial({map:leaf,alphaTest:.45,side:T.DoubleSide}),pan);inst(new T.BoxGeometry(.24,3,.24),I(SL),post);inst(new T.SphereGeometry(.15,8,6),I(SL),fin);
for(const x of[-14.4,-17.6,-20.8]){box(.95,3.3,.95,0xddd3ba,x,1.65,44);const g=new T.MeshBasicMaterial({color:0xf5f3ea});add(new T.SphereGeometry(.4,14,10),g,x,3.7,44);glow(0xfff0c8,2.4,x,3.7,44)}
box(7,.5,.7,0x4f545c,-17.4,.25,44);solid(-17.2,44,8,1,3);inst(new T.PlaneGeometry(1.9,2.4),new T.MeshLambertMaterial({map:leaf,alphaTest:.45,side:T.DoubleSide}),[[-16,1.75,44],[-19.2,1.75,44]]);
for(let x=-13.4;x<13.4;x+=.16){const n=2+rnd()*5|0;for(let k=0;k<n;k++)putDot(x,4.4-k*.14,47.15,warm[k%3])}}
// BINOLAR
function banded(x,z,w,d,f,o={}){const p=new T.Group;p.position.set(x,0,z);p.rotation.y=o.ry??0;W.add(p);const H=1.4+f*3.4+.6,s=Math.abs(Math.sin(o.ry??0))>.5;solid(x,z,s?d:w,s?w:d,H);
box(w,H,d,GR,0,H/2,0,p);box(w+.25,1.4,d+.25,0x767d85,0,.7,0,p);for(let k=1;k<=f;k++){box(w+.4,1.15,d+.4,WH,0,1.4+k*3.4-.1,0,p);box(w+.6,.12,d+.6,0xf6f6f2,0,1.4+k*3.4-.65,0,p)}box(w+.7,.35,d+.7,SL,0,H+.15,0,p);
const G=[],P=[],Lt=[],n=Math.floor(w/2.6);for(let k=0;k<f;k++)for(let i=0;i<n;i++)for(const s of[-1,1]){const a=(i-(n-1)/2)*2.6,y=1.4+k*3.4+1.45;(rnd()<.25?Lt:G).push([a,y,s*d/2]);if(i<n-1)P.push([a+1.3,y,s*(d/2+.06)]);if(i<n-1&&s>0&&i%2==k%2&&!o.dim){const q=new T.Vector3(a+1.3,y+.1,d/2+.35).applyAxisAngle(new T.Vector3(0,1,0),o.ry??0);glow(0xfff4d6,1.7,x+q.x,q.y,z+q.z,W,3)}}
const lit=new T.MeshStandardMaterial({color:0x53687e,roughness:.12,metalness:.75,emissive:0xffc873,emissiveIntensity:0});nightHooks.push(n=>lit.emissiveIntensity=n?.75:0);
inst(new T.BoxGeometry(1.15,2.2,.12),glass,G,p);inst(new T.BoxGeometry(1.15,2.2,.12),lit,Lt,p);inst(new T.BoxGeometry(1.1,2.2,.1),I(0xb3b9be),P,p);return p}
// yotoqxona
{const p=banded(-38,20,40,15,8);box(6,29.5,13,glass,22.5,14.75,-.5,p);for(let i=0;i<9;i++)box(6.2,.12,13.2,SL,22.5,1+i*3.4,-.5,p);solid(-15.5,20,6,13,29);
box(17,1.7,7.5,WH,14,5.3,10.5,p);box(17.3,.3,7.8,SL,14,6.25,10.5,p);box(17.2,.25,7.7,SL,14,4.4,10.5,p);letters('TALABALAR TURAR JOYI',12,1.05,14,5.35,14.3,0x1c2536,0x3346ff,p);for(const a of[6.4,11.4,16.6,21.6]){box(.7,4.4,.7,0xc9cedb,a,2.2,13.6,p);solid(-38+a,33.6,.7,.7,4)}box(5,3.2,.2,glass,14,2.6,7.8,p);glow(0x3a3aa8,18,-24,4.5,30,W,7)}
// past oq bino, yashil chiziq
box(46,6.5,16,WH,-90,3.25,20);box(46.8,.5,16.8,SL,-90,6.7,20);box(46.9,.28,16.9,0x9ad23c,-90,5.9,20);inst(new T.BoxGeometry(5,2.4,.1),glass,[-106,-98,-90,-82,-74].map(x=>[x,2.6,28.05]));solid(-90,20,47,17,7);
// yo'l-yo'l devorli zal, qizil zinapoya
{const p=new T.Group;p.position.set(14,0,12);W.add(p);box(26,13,20,GR,0,6.5,0,p);for(const y of[2.6,6.6,10.6])box(26.3,1.9,20.3,WH,0,y,0,p);box(26.8,.5,20.8,SL,0,13.2,0,p);for(let i=0;i<5;i++)box(8,.22,3.2-i*.6,0xa33b32,5,.11+i*.22,11.5-i*.3,p);box(5.2,3.6,.3,glass,5,2.9,10.2,p);box(7,.3,3,SL,5,5,11.2,p);solid(14,12,26.6,20.6,13);
plane(canvas(512,512,g=>{g.fillStyle='#12805a';g.fillRect(0,0,512,512);g.fillStyle='#fff';['YAGONA VATAN,','YAGONA XALQ BO‘LIB,','YANGI HAYOT VA','KELAJAK YARATAMIZ!'].forEach((t,i)=>fit(g,t,256,270+i*52,450,42));g.strokeStyle='#e6c25a';g.lineWidth=12;g.beginPath();g.arc(256,130,72,0,7);g.stroke();fit(g,'35',256,134,120,78)}),4.6,4.6,-7,6,10.25,0,p)}
// o'ngdagi kulrang o'quv binosi
{const p=new T.Group,w=54,d=14;p.position.set(62,0,10);W.add(p);box(w,14.6,d,0x737e8c,0,7.3,0,p);box(w+.6,.5,d+.6,WH,0,14.7,0,p);box(w+.3,1,d+.3,0x4b525c,0,.5,0,p);const A=[],B=[];for(let k=0;k<4;k++)for(let i=0;i<16;i++)for(const s of[-1,1]){const q=[(i-7.5)*3.3,k*3.4+2.7,s*d/2];A.push(q);for(const e of[-.8,0,.8])B.push([q[0]+e,q[1],s*(d/2+.05)])}inst(new T.BoxGeometry(2.7,2,.16),I(0xf2f4f5),A,p);const lg=detail(glass.clone(),'glass');nightHooks.push(n=>{lg.emissive.set(0xcfe0ff);lg.emissiveIntensity=n?.3:0});inst(new T.BoxGeometry(.68,1.8,.14),lg,B,p);solid(62,10,w,d,15)}
banded(-46,-34,50,13,3,{ry:0});{const p=banded(16,-40,46,15,2,{dim:1});box(22,1.4,.2,SL,0,7.2,7.95,p);letters('AXBOROT-RESURS MARKAZI',20,1,0,7.2,8.1,0xf1eed8,0xffffff,p)}banded(70,-34,40,13,1,{dim:1});
// qarag'aylar
function pine(x,z,s=1){const p=new T.Group;p.position.set(x,0,z);p.scale.setScalar(s);W.add(p);cyl(.16,.32,9,0x6b4a38,0,4.5,0,p,7);const c=[0x26492f,0x2f5737,0x1f3f2b];for(let i=0;i<11;i++){const t=i/10,r=2.5*(1-t*.75),a=i*2.4,o=ball(1.25*(1.15-t*.5),c[i%3],Math.cos(a)*r*.75,4.8+t*7,Math.sin(a)*r*.75,p);o.scale.y=.75;const q=o.geometry.attributes.position;for(let j=0;j<q.count;j++){const k=1+.25*Math.sin(q.getX(j)*9.1+q.getY(j)*7.3+q.getZ(j)*5.7);q.setXYZ(j,q.getX(j)*k,q.getY(j)*k,q.getZ(j)*k)}o.geometry.computeVertexNormals()}solids.push([x-.4,z-.4,x+.4,z+.4,3])}
for(const[x,z]of[[31,38],[37,33],[43,39],[49,34],[56,39],[63,34],[70,39],[78,35],[88,38],[30,28],[40,25],[53,26],[68,26],[84,26],[-14,-20],[4,-20],[30,-20],[46,-20],[-28,-4],[-44,-4],[-60,-4],[100,30],[104,10]])pine(x,z,.85+rnd()*.35);
// YANGI YIL ARCHASI
export const tree=[-18,3.5];{const[x,z]=tree,p=new T.Group;p.position.set(x,0,z);W.add(p);const c=[0x1f5a34,0x2b6b3c];for(let i=0;i<7;i++)add(new T.ConeGeometry(2.3-i*.28,2.4,14),c[i%2],0,1.9+i*1.05,0,p);add(new T.TorusGeometry(.42,.13,8,16),0x2f8a45,0,10,0,p);
const P=[],C=[],pal=[[1,.75,.2],[1,1,1],[.75,.9,1],[1,.3,.25],[.4,1,.5]];for(let i=0;i<620;i++){const t=i/620,a=i*2.399,r=2.55*(1-t)+.35;P.push(x+Math.cos(a)*r,1+t*8.6,z+Math.sin(a)*r);C.push(...pal[i%7<3?i%2:i%5])}tree.pts=dots(P,C,.42);for(let i=0;i<60;i++){const t=i/60,a=i*1.7,r=2.4*(1-t)+.35;ball(.13,[0xd12b34,0xe2b22e,0xd8dde2][i%3],Math.cos(a)*r,1+t*8,Math.sin(a)*r,p,1)}
const bn=(bg,fg,f2)=>canvas(512,220,g=>{g.fillStyle=bg;g.fillRect(0,0,512,220);g.fillStyle='#ffffffc0';for(let i=0;i<40;i++){g.beginPath();g.arc(rnd()*512,rnd()*220,2+rnd()*3,0,7);g.fill()}g.font='italic 900 74px Georgia,serif';g.textAlign='center';g.fillStyle=fg;g.fillText('Yangi yil',256,95);g.fillStyle=f2;g.fillText('muborak!',256,170)}),b=[bn('#f4f1ec','#d23a2c','#1f5a50'),bn('#232c86','#ffffff','#f3d44a')];
for(let i=0;i<6;i++){const a=i*Math.PI/3;plane(b[i%2],3.5,1.5,Math.sin(a)*3.03,.8,Math.cos(a)*3.03,a,p,{side:T.DoubleSide})}solid(x,z,6.4,6.4,2);glow(0x6b5528,14,x,5,z)}
// chiroqlar, butalar, o'rindiqlar
for(const[x,z]of[[-12,-6],[2.5,-6],[-12,34],[2.5,30],[-30,-18],[36,-12],[-2,-30],[25,30]]){cyl(.07,.1,3.2,SL,x,1.6,z);add(new T.SphereGeometry(.28,12,8),new T.MeshBasicMaterial({color:0xf5f3ea}),x,3.35,z);glow(0xeaf0ff,4.5,x,3.35,z);solids.push([x-.15,z-.15,x+.15,z+.15,3])}
for(let x=-108;x<=108;x+=18){cyl(.08,.12,8,0x3a3f44,x,4,53.3);box(.2,.12,2.6,0x3a3f44,x,8,54.4);glow(0xb8935c,3.6,x,7.8,55.4)}
for(const[x,z,c]of[[-27,4,[1,.35,.8]],[-31,5,[.6,.5,1]],[-24,10.5,[1,.5,.4]],[-11.6,14,[1,.35,.8]]]){for(let i=0;i<9;i++){const o=cyl(.02,.04,1.7,0x7a4a42,x+Math.cos(i)*.3,.9,z+Math.sin(i)*.3);o.rotation.set(Math.sin(i)*.35,0,-Math.cos(i)*.35)}for(let i=0;i<40;i++){const a=rnd()*6.3,r=rnd()*.8;putDot(x+Math.cos(a)*r,.7+rnd()*1.3,z+Math.sin(a)*r,c)}}
dots(garP,garC,.26);
for(const x of[-34,-24,20,30]){box(2.4,.12,.7,0x9b6a3c,x,.55,-16);box(2.4,.6,.1,0x9b6a3c,x,1,-16.35);for(const a of[-1,1])box(.12,.55,.6,DK,x+a,.27,-16)}
// shahar tomoni (taxminiy)
{const cc=[0xd9c7a6,0xcfb8a0,0xe4dccb,0xc9d0d0],g=[],l=[];const blk=(x,z,w,d,f,c)=>{const H=f*3.2+1;box(w,H,d,c,x,H/2,z);box(w+.5,.4,d+.5,0x8d8678,x,H+.2,z);solid(x,z,w,d,H);for(let k=0;k<f;k++)for(let i=0;i<w/3.4-1;i++)for(const s of[-1,1])(rnd()<.35?l:g).push([x-w/2+2.6+i*3.4,k*3.2+2.4,z+s*d/2])};
for(let i=0;i<9;i++)blk(-168+i*42,106+i%2*6,32,12,4+i%3,cc[i%4]);for(const s of[-1,1])for(let i=0;i<4;i++)blk(s*(136+i%2*10),-60+i*30,24,12,3+i%3,cc[i]);for(let i=0;i<6;i++)blk(-110+i*44,-78,34,12,3+i%4,cc[(i+1)%4]);
inst(new T.BoxGeometry(1.7,1.6,.14),glass,g);const m=new T.MeshLambertMaterial({color:0x4a5866,emissive:0xffc266,emissiveIntensity:0});nightHooks.push(n=>m.emissiveIntensity=n?.9:0);inst(new T.BoxGeometry(1.7,1.6,.14),m,l)}
[[8,'DORIXONA','#2a7d4a',0xe9dfca],[24,'NON • SOMSA','#b8432f',0xddd2be],[40,'OZIQ-OVQAT','#1f7f93',0xe6d9c6]].forEach(([x,t,b,c])=>{box(14,4.2,8,c,x,2.1,84);box(13,2.4,.2,glass,x,1.7,80);sign(t,12,1.1,x,3.6,79.85,b,'#fff',Math.PI);solid(x,84,14,8,4);glow(0xffd9a0,13,x,2.4,78.6,W,5)});
{const p=new T.Group;p.position.set(-40,0,85);W.add(p);box(26,.5,13,0xa98b66,0,.25,0,p);box(26,4.6,.4,0xe8d9b8,0,2.5,6.3,p);for(let i=0;i<6;i++){cyl(.17,.24,4.3,0x7a4a26,-12+i*4.8,2.6,-6,p);box(1.1,.3,.5,0x8d5a30,-12+i*4.8,4.6,-6,p)}box(28,.45,15,0x7a4a26,0,5,0,p);add(new T.ConeGeometry(12,2.6,4,1).rotateY(Math.PI/4),0x2a8fa3,0,6.5,0,p).scale.set(1.7,1,.92);sign('CHOYXONA «ANDIJON»',14,1.2,0,4.2,-7.6,'#1f7f93','#ffe9a8',Math.PI,p);
for(const x of[-8.5,0,8.5]){box(4,.9,3,0x8d5a30,x,.7,-2.5,p);box(3.8,.12,2.8,0xa92f3a,x,1.18,-2.5,p);box(1.4,.35,.9,0xc98f55,x,1.4,-2.5,p);box(4,.8,.15,0x8d5a30,x,1.6,-1,p);cyl(.16,.2,.3,0x2456a6,x,1.72,-2.5,p)}solid(-40,85,26,12.5,5);glow(0xffc070,22,-40,2.6,79,W,6)}
for(let x=-104;x<110;x+=13)if(x<-56||x>-24){cyl(.16,.28,3,0x6d5238,x,1.5,74.4,W,7);for(let i=0;i<4;i++)ball(1.1+rnd()*.5,[0x5f7a3a,0x8a8a3c,0x54703a][i%3],x+(rnd()-.5)*1.8,3.6+rnd()*1.5,74.4+(rnd()-.5)*1.4)}
bake(W,bake.w);bake(base,bake.w);
// chiroq manbalari
for(const[c,i,x,y,z,r,b]of[[0xffb765,110,0,3.6,52,34,[430,5,-62]],[0xffd890,45,-13,4,0,24,[430,5,-20]],[0x8d8dff,30,-24,2.4,39,24,[464,4,-124]],[0xe6ecff,80,2,5,-8,34,[430,12,-180]],[0xffb765,80,-40,3.4,75,28,[430,4,34]]]){const l=new T.PointLight(c,i,r,1.6);l.position.set(x,y,z);scene.add(l);lights.push([l,[x,y,z],b]);nightHooks.push(n=>l.intensity=n?i:0)}
