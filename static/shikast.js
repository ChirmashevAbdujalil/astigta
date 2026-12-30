// Mashina shikasti: urilgan joyi eziladi, motor kuchsizlanadi, tutaydi. Faqat erkin sayrda hisoblanadi (missiyalar muvozanati buzilmasin).
// c.zar — 0 (butun) .. 100 (motor o'chgan). O'z mashinasiniki profilda saqlanadi (esda mz)
import * as T from 'three';
import {scene} from './world.js';
import {get} from './mashina.js';
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),R=Math.random;
export function makeShikast({sayr,esda,damas,cars,say,beep,urilgan}){
// ---- tutun: 28 ta sprayt navbat bilan ishlatiladi (drift tutuni ham shu yerdan)
let tx;const P=[];let pi=0;const tutun=(x,y,z,c=0x9a9a9a,s=.6,o=.45)=>{tx??=(()=>{const a=document.createElement('canvas');a.width=a.height=64;const g=a.getContext('2d'),l=g.createRadialGradient(32,32,2,32,32,31);l.addColorStop(0,'#fff');l.addColorStop(.5,'#ffffff80');l.addColorStop(1,'#fff0');g.fillStyle=l;g.fillRect(0,0,64,64);return new T.CanvasTexture(a)})();
const n=pi++%28,q=P[n]??=(()=>{const m=new T.Sprite(new T.SpriteMaterial({map:tx,transparent:true,depthWrite:false}));scene.add(m);return{m}})();q.t=0;q.s=s;q.o=o;q.m.visible=true;q.m.material.color.setHex(c);q.m.position.set(x+(R()-.5)*.3,y,z+(R()-.5)*.3)};
// ---- ezish: urilish nuqtasi atrofidagi uchlar ichkariga siljiydi; shakl umumiy bo'lgani uchun shu mashinaga nusxa olinadi
const ez=(c,nx,nz,k)=>{const o=c.g?.children[0];if(!o?.isMesh||o.isInstancedMesh||c.skin?.k=='ot')return;const d=get(c.skin?.k??c.k)?.d;if(!d)return;const s=Math.sin(c.yaw),q=Math.cos(c.yaw),dx=-(nx*s+nz*q),dz=-(-nx*q+nz*s),L=d.L/2,W=d.W/2,t=Math.min(L/(Math.abs(dx)||1e-6),W/(Math.abs(dz)||1e-6)),px=dx*t,pz=dz*t;
const u=c.g.userData;if(!u.asl){u.asl=o.geometry;o.geometry=o.geometry.clone()}const g=o.geometry,a=g.attributes.position,A=u.asl.attributes.position,N=g.attributes.normal,E=[];
for(let i=0;i<a.count;i++){const x=A.getX(i),y=A.getY(i),z=A.getZ(i),e=Math.hypot(x-px,z-pz,(y-.65)*.7);if(e>1)continue;const h=.5+.5*Math.sin(x*7.1+px*9)*Math.sin(y*6.3+z*4.7+pz*9),w=(1-e)*(1-e)*(3-2*(1-e))*k*(.6+h*.7),X=a.getX(i)-dx*w,Z=a.getZ(i)-dz*w;if(Math.hypot(X-x,Z-z)>.38)continue;a.setXYZ(i,X,a.getY(i)-w*.08*h,Z);E.push(i)}
if(!E.length)return;a.needsUpdate=true;const v=N.array.slice(),I=g.index;if(g.userData.z)g.setIndex(new T.BufferAttribute(I.array.slice(0,g.userData.z[0][1]),1));g.computeVertexNormals();g.setIndex(I);const y=g.attributes.normal,yangi=E.map(i=>[i,y.getX(i),y.getY(i),y.getZ(i)]);y.array.set(v);for(const[i,m,n,l]of yangi)y.setXYZ(i,m,n,l);y.needsUpdate=true};
let sov=0,acc=0,saq=0;const Z={tutun,
kuch:c=>sayr()&&c.zar>40?c.zar>=100?.22:1-(c.zar-40)/60*.5:1,holat:c=>c?.zar>15?Math.round(100-c.zar):null,
urildi(c,nx,nz,v){const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;const y=c.yaw+(c.sl||0),vn=-v*(Math.sin(y)*nx+Math.cos(y)*nz);if(vn<5||sov>0||!sayr()||c.skin?.k=='ot')return;sov=.45;const o=c.zar||0;c.zar=cl(o+(vn-3)*1.35*(c.big?.5:1),0,100);ez(c,nx,nz,cl(vn*.019,.08,.36));beep(vn>14?70:120,55);urilgan?.(vn);const x=c.x-nx*1.8,z=c.z-nz*1.8;for(let i=0;i<3;i++)tutun(x,.7,z,0xb8b0a4,.5);
if(o<100&&c.zar>=100)say(c===damas?'Motor o‘chdi! Telefondan evakuator chaqir yoki ustaxonagacha amalla':'Motor o‘chdi! Boshqa mashina top');else if(o<55&&c.zar>=55)say('Motor tutayapti: ustaxonaga bor');if(c===damas)saq=1},
tuzat(c){c.zar=0;const u=c.g.userData,o=c.g.children[0];if(u.asl){o.geometry.dispose();o.geometry=u.asl;u.asl=null}if(c===damas)esda('mz',0)},
yukla(){damas.zar=esda('mz')||0},
tick(dt,p,L=[]){sov-=dt;if(saq&&(saq+=dt)>3){saq=0;esda('mz',Math.round(damas.zar||0))}for(const q of P)if(q.m.visible){q.t+=dt;const k=q.t/1.5;if(k>=1){q.m.visible=false;continue}q.m.position.y+=dt*.9;q.m.scale.setScalar(q.s*(1+k*2.6));q.m.material.opacity=q.o*(1-k)}
if((acc-=dt)<0){acc=.13;for(const c of[...cars,...L])if(c.zar>50&&c.g.visible&&Math.hypot(c.x-p.x,c.z-p.z)<90&&R()<(c.zar-30)/70){const d=get(c.skin?.k??c.k)?.d,f=(d?.L??4)*.34;tutun(c.x+Math.sin(c.yaw)*f,(c.y||0)+(d?.H??1.5)*.66,c.z+Math.cos(c.yaw)*f,c.zar>85?0x2c2a28:0xa8a8a8,.5,.5)}}}};return Z}
