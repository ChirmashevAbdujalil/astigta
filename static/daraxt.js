// Daraxt va o'tlar. Daraxt shakllari Blenderda tayyorlangan (tools/daraxt.py → static/daraxt/): yaqinda to'liq shox-shabba, o'rtada yengil shakl, uzoqda surat.
import * as T from 'three';
import {U} from './mat.js';
const PI=Math.PI;
// yengil rejimda qiya qarash uchun qo'shimcha o'qishlar (anizotropiya) o'chiriladi
const hamma=[];let aniq=-1;export const aniqlik=l=>{if(l==aniq)return;aniq=l;for(const t of hamma){t.anisotropy=t==map||t==olis?1:[1,2,6][l];if(t.image)t.needsUpdate=true}};
const TEL=typeof matchMedia=='function'&&matchMedia('(pointer:coarse)').matches;
// yarim=1: telefonda rasm ikki barobar kichraytiriladi (videoxotira 4 barobar kam)
// Har rasm bir marta yuklanadi va hamma material bittasini ishlatadi. Fonda ochiladi (createImageBitmap): o'yin ichida birinchi ko'ringanda qotmaydi
const SURAT=new Map,yuk=[];export const suratlar=async()=>{await Promise.all(yuk);return[...SURAT.values()]};
export const sirt=(u,rang,yarim)=>{const k=[u,!!rang,!!yarim].join();let t=SURAT.get(k);if(t)return t;SURAT.set(k,t=new T.Texture);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(rang)t.colorSpace=T.SRGBColorSpace;hamma.push(t);
const y=(u.includes('/')?u:'sirt/'+u)+'.webp',o={premultiplyAlpha:'none',colorSpaceConversion:'none'};
yuk.push((async()=>{const r=await fetch(y);if(!r.ok)throw Error(y);let i=await createImageBitmap(await r.blob(),{...o,imageOrientation:'flipY'});if(yarim&&TEL){const s=await createImageBitmap(i,{...o,resizeWidth:i.width/2,resizeHeight:i.height/2,resizeQuality:'high'});i.close();i=s}t.flipY=false;t.image=i;t.needsUpdate=true})()
.catch(()=>new Promise(f=>new T.ImageLoader().load(y,i=>{t.flipY=true;t.image=i;t.needsUpdate=true;f()},undefined,f))));return t};
const map=sirt('barg',1),novda=sirt('daraxt/novda',1,1),qiya=sirt('daraxt/novda-n'),olis=sirt('daraxt/uzoq',1);for(const t of[map,novda,olis])t.wrapS=t.wrapT=T.ClampToEdgeWrapping;
// varaqdagi joylar: [u0,v0,u1,v1]
const OT=[.752,.252,.998,.498],XAS=[.752,.004,.998,.246];
// o't tuplari uchun
export const nightL={value:0};
export const leafM=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.42,alphaToCoverage:true});
leafM.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.uniforms.uQ=U.uQ;s.uniforms.uSun=U.uSun;
s.vertexShader='uniform float uT,uQ;varying float vBr,vHt;varying vec3 vWp;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vBr=step(.5,uv.x)*step(uv.y,.5)*step(uv.x,.75)*step(.25,uv.y);vHt=color.b;vWp=vec3(0.);
#ifdef USE_INSTANCING
{vec3 c=instanceMatrix[3].xyz;vWp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;float sw=max(0.,min(position.y,6.)-(uv.x>.75?0.:1.6))*(1.-vBr)*uQ*(uv.x>.75?.35:1.);transformed.x+=(sin(uT*1.3+c.x*.7+c.z)*.02+sin(uT*3.1+position.y*2.+position.x*3.+c.z)*.012)*sw;transformed.z+=(cos(uT*1.1+c.z*.6)*.018+sin(uT*2.7+position.z*3.)*.01)*sw;}
#endif`);
s.fragmentShader='uniform vec3 uSun;uniform float uQ,uNightL;varying float vBr,vHt;varying vec3 vWp;\n'+s.fragmentShader.replace('#include <map_fragment>',`vec4 tx=texture2D(map,vMapUv);
{vec2 d=fwidth(vMapUv)*1024.;float mp=max(0.,.5*log2(max(1e-6,dot(d,d))));if(vBr<.5)tx.a=clamp(tx.a*(1.+mp*.28),0.,1.);else tx.a=1.;}diffuseColor*=tx;`)
.replace('#include <color_fragment>',`if(vBr>.5&&vHt>1.9){diffuseColor.rgb=vec3(.74,.73,.69)*(.55+dot(tx.rgb,vec3(1.6)))*mix(.62,1.,smoothstep(.0,.35,vWp.y));}else{diffuseColor.rgb*=vColor.rgb;if(vBr<.5)diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,.74)*vec3(1.12,1.,1.02);}`)
.replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
.replace('#include <emissivemap_fragment>',`if(vBr<.5){vec3 v=normalize(vWp-cameraPosition);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.05,1.15,.45)*(.05+.34*pow(max(dot(v,uSun),0.),3.))*smoothstep(-.02,.2,uSun.y)*(1.-.92*uNightL);}`);s.uniforms.uNightL=nightL};
leafM.customProgramCacheKey=()=>'asti-daraxt';

const v3=(x,y,z)=>new T.Vector3(x,y,z);
// o't tupi: ko'k maysa va quruq xas
function tup(k,A){let sd=7+k;const r=()=>(sd=sd*16807%2147483647)/2147483647,P=[],N=[],C=[],V=[],w=k?.62:.55,h=k?.42:.24,t=k?.62:.8;for(let i=0;i<3;i++){const a=i*PI/3+r()*.4,x=Math.cos(a)*w/2,z=Math.sin(a)*w/2,q=[[-x,-.05,-z],[x,-.05,z],[x,h-.05,z],[-x,h-.05,-z]],uv=[[0,0],[1,0],[1,1],[0,1]];for(const m of[0,1,2,0,2,3]){const c=t*(m<2?.55:1.1);P.push(...q[m]);N.push(0,1,0);C.push(c,c,c);V.push(A[0]+(A[2]-A[0])*uv[m][0],A[1]+(A[3]-A[1])*uv[m][1])}}
const g=new T.BufferGeometry;for(const[n,a,s]of[['position',P,3],['normal',N,3],['color',C,3],['uv',V,2]])g.setAttribute(n,new T.Float32BufferAttribute(a,s));return g}
export const OTLAR=[OT,XAS].map((A,k)=>tup(k,A));
// ---- daraxt shakllari: d.json — [[baytdagi joyi, nuqtalar, indekslar] ×2, [eni, bo'yi], suratdagi o'rni]
const[D,J]=await Promise.all(['bin','json'].map(async k=>{const r=await fetch('daraxt/d.'+k);if(!r.ok)throw Error('daraxt/d.'+k+' '+r.status);return k=='bin'?r.arrayBuffer():r.json()}));
function shakl([o,n,m]){const g=new T.BufferGeometry,p=new Int16Array(D,o,n*4),P=new Float32Array(n*3),N=new Int8Array(D,o+n*12,n*4),K=new Uint8Array(D,o+n*16,n*4),Q=new Int8Array(n*4),A=new Uint8Array(n*4);for(let i=0;i<n;i++){for(let k=0;k<3;k++){P[i*3+k]=p[i*4+k]/1000;Q[i*4+k]=N[i*4+k]}A[i*4]=K[i*4];A[i*4+1]=K[i*4+1];A[i*4+2]=N[i*4+3]*100}
g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(D,o+n*8,n*2),2,true));g.setAttribute('normal',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(Q,4),3,0,true));g.setAttribute('aT',new T.BufferAttribute(A,4,true));g.setIndex(new T.BufferAttribute(new Uint16Array(D,o+n*20,m),1));return g}
const SH=Object.entries(J).map(([nom,[a,b,[w,h],i]])=>({nom:nom.slice(0,-1),g:[shakl(a),shakl(b)],w,h,i}));
// tur nomi → uning ko'rinishlari
const TUR={};SH.forEach((q,i)=>(TUR[q.nom]??=[]).push(i));
// ---- barg va tana
const uMk={value:new T.Vector3},uR={value:0};export const uOf={value:new T.Vector3};
// yaqindagi daraxtlar alohida, to'liqroq chiziladi: umumiy to'plamda ular yig'ib qo'yiladi
const YIG=`{vec2 d=ob.xz-uOf.xz-uMk.xz;if(dot(d,d)<uR*uR)`;
function bargli(yaqin){const m=new T.MeshLambertMaterial({map:novda,side:T.DoubleSide,alphaTest:.42,alphaToCoverage:true});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT:U.uT,uQ:U.uQ,uSun:U.uSun,uNightL:nightL,uNo:{value:qiya},uMk,uR,uOf});
s.vertexShader='uniform float uT,uQ,uR;uniform vec3 uMk,uOf;attribute vec4 aT;varying vec3 vT,vWp;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vT=vec3(aT.x*1.2,aT.y,aT.z*2.55);vWp=vec3(0.);
#ifdef USE_INSTANCING
{vec3 ob=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz,c=ob-uOf;float w=aT.y*uQ,g=.6+.4*sin(uT*.37+c.x*.02+c.z*.03);transformed.x+=(sin(uT*1.1+c.x*.7+c.z)*.10+sin(uT*2.9+position.y*1.7+position.x*2.+c.z)*.035)*w*g;transformed.z+=(cos(uT*.9+c.z*.6)*.08+sin(uT*2.5+position.z*2.3+position.y)*.03)*w*g;${yaqin?'':YIG+'transformed=vec3(0.,-50.,0.);}'}vWp=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;}
#endif`);
s.fragmentShader='uniform vec3 uSun;uniform float uQ,uNightL;uniform sampler2D uNo;varying vec3 vT,vWp;\n'+s.fragmentShader.replace('#include <map_fragment>',`vec4 tx=texture2D(map,vMapUv);bool leaf=vT.z<.5;
{vec2 d=fwidth(vMapUv)*${TEL?1024:2048}.;float mp=max(0.,.5*log2(max(1e-6,dot(d,d))));tx.a=leaf?clamp(tx.a*(1.+mp*.30),0.,1.):1.;}diffuseColor*=tx;`)
.replace('#include <color_fragment>',`if(vT.z>1.5){diffuseColor.rgb=vec3(.72,.715,.68)*(.62+dot(tx.rgb,vec3(1.35)))*mix(.55,1.,smoothstep(.0,.4,vWp.y));diffuseColor.rgb*=mix(1.,.5,smoothstep(1.3,1.42,vWp.y+tx.r*.3));}else{diffuseColor.rgb*=leaf?.26+.78*vT.x:vT.x;if(leaf)diffuseColor.rgb*=vColor.rgb*vec3(1.42,1.36,1.2);}`)
.replace('#include <normal_fragment_begin>',`float faceDirection=1.;vec3 normal=normalize(vNormal);
{vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);vec2 d=dFdx(vMapUv),e=dFdy(vMapUv);vec3 t=a*e.y-b*d.y,q=b*d.x-a*e.x;float l=max(dot(t,t),dot(q,q));if(l>1e-20&&uQ>.5){float k=inversesqrt(l)*sign(d.x*e.y-e.x*d.y);vec3 n=texture2D(uNo,vMapUv).xyz*2.-1.;normal=normalize(normal+(t*k*n.x+q*k*n.y)*(leaf?.85:1.1));}}
vec3 nonPerturbedNormal=normal;`)
.replace('#include <emissivemap_fragment>',`if(leaf){vec3 v=normalize(vWp-cameraPosition),ns=normalize((vec4(normal,0.)*viewMatrix).xyz);float day=smoothstep(-.02,.2,uSun.y)*(1.-.92*uNightL),t2=vT.x*vT.x;
totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.15,1.12,.42)*(.09+.55*pow(max(dot(v,uSun),0.),4.))*t2*day;totalEmissiveRadiance+=vec3(1.,.97,.88)*pow(max(dot(ns,normalize(uSun-v)),0.),22.)*.075*t2*day*uQ;}`)};
m.customProgramCacheKey=()=>'asti-barg'+yaqin;return m}
export const bargM=bargli(0),yaqinM=bargli(1);
// ---- uzoqdagi surat: kameraga burilib turadi, ikki tomonining qaysi biri ko'rinsa o'shani oladi
const olisG=new T.PlaneGeometry(1,1).translate(0,.5,0),olisM=new T.MeshLambertMaterial({map:olis,side:T.DoubleSide,alphaTest:.4,alphaToCoverage:true});
olisM.onBeforeCompile=s=>{Object.assign(s.uniforms,{uSun:U.uSun,uNightL:nightL,uMk,uR,uOf});s.vertexShader='uniform float uR;uniform vec3 uMk,uOf;attribute vec4 aO;varying vec3 vWp;\n'+s.vertexShader.replace('#include <uv_vertex>','').replace('#include <defaultnormal_vertex>','vec3 transformedNormal=vec3(0.,0.,1.);').replace('#include <project_vertex>',`vec3 ob=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz,dc=cameraPosition-ob;vec2 h=normalize(dc.xz+1e-4);vec3 R3=vec3(h.y,0.,-h.x),F3=vec3(h.x,0.,h.y),U3=normalize(vec3(0.,1.,0.)-F3*clamp(dc.y/length(dc.xz)*.55,-.2,.55));
float an=atan(h.x,h.y)-aO.w,cv=cos(an),sv=sin(an),b=step(abs(cv),abs(sv)),fl=mix(sign(cv),sign(sv),b);vec2 q=vec2(position.x*fl+.5,position.y);float ce=aO.x*2.+b;vMapUv=vec2((mod(ce,8.)+mix(.008,.992,q.x))/8.,1.-(floor(ce/8.)+1.-mix(.008,.992,q.y))/4.);
vWp=ob+R3*position.x*aO.y+U3*position.y*aO.z;vNormal=normalize((viewMatrix*vec4(R3*position.x*1.7+vec3(0.,position.y*1.5-.35,0.)+F3*.75,0.)).xyz);${YIG}vWp=vec3(0.,-900.,0.);}vec4 mvPosition=viewMatrix*vec4(vWp,1.);gl_Position=projectionMatrix*mvPosition;`);
s.fragmentShader='uniform vec3 uSun;uniform float uNightL;varying vec3 vWp;\n'+s.fragmentShader.replace('#include <map_fragment>',`vec4 tx=texture2D(map,vMapUv);{vec2 d=fwidth(vMapUv)*vec2(2048.,1024.);tx.a=clamp(tx.a*(1.+max(0.,.5*log2(max(1e-6,dot(d,d))))*.22),0.,1.);}diffuseColor*=tx;`).replace('#include <color_fragment>','diffuseColor.rgb*=vColor.rgb*vec3(.84,.92,.90);')
.replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
.replace('#include <emissivemap_fragment>','{vec3 v=normalize(vWp-cameraPosition);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.15,1.12,.42)*(.03+.3*pow(max(dot(v,uSun),0.),4.))*smoothstep(-.02,.2,uSun.y)*(1.-.92*uNightL);}')};olisM.customProgramCacheKey=()=>'asti-olis';
// ---- guruh: bir joydagi daraxtlar. L: [x,z,o'lcham,tur nomi,yer balandligi]
const guruhlar=new Set;let yangi=1;
const M=new T.Matrix4,Qt=new T.Quaternion,Y=new T.Vector3(0,1,0),S3=new T.Vector3,P3=new T.Vector3,c3=new T.Color;
const tasodif=i=>{const r=Math.sin(i*127.1+311.7)*43758.5453;return r-Math.floor(r)};
export function guruh(L,parent,x0=0,z0=0){const n=L.length,o=new T.InstancedMesh(olisG.clone(),olisM,n),a=new Float32Array(n*4),B=[];let X=0,Z=0,r=0;
L.forEach(([x,z,s=1,tur='chinor'],i)=>{const k=tasodif(x*1.31+z*2.17),V=TUR[tur],t=V[Math.floor(tasodif(x*.73-z*1.9)*V.length)],q=SH[t],sy=s*(.92+tasodif(z*3.3+x)*.2),an=k*6.283,c=[.86+tasodif(x+z*5)*.30,.88+tasodif(x*7-z)*.22,.80+tasodif(z*9+x*2)*.26];B.push([x,z,s,sy,an,t,c]);o.setMatrixAt(i,M.makeTranslation(x,-.08,z));o.setColorAt(i,c3.setRGB(...c));a.set([q.i,q.w*s,q.h*sy,an],i*4);X+=x/n;Z+=z/n});
for(const[x,z]of B)r=Math.max(r,Math.hypot(x-X,z-Z));o.geometry.setAttribute('aO',new T.InstancedBufferAttribute(a,4));o.boundingSphere=new T.Sphere(v3(X,6,Z),r+13);o.receiveShadow=false;parent.add(o);
const g={o,B,x:X+x0,z:Z+z0,r,parent,orta:null};guruhlar.add(g);yangi=1;return g}
const ortaYasa=g=>{const by={};for(const b of g.B)(by[b[5]]??=[]).push(b);g.orta=Object.entries(by).map(([t,L])=>{const m=toplam(SH[t].g[1],bargM,L.length);L.forEach((b,i)=>qoy(m,i,b));m.boundingSphere=g.o.boundingSphere;m.castShadow=m.receiveShadow=true;g.parent.add(m);return m})};
const toplam=(geo,mat,n)=>{const m=new T.InstancedMesh(geo,mat,n);m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3),3);return m};
const qoy=(m,i,[x,z,s,sy,an,,c],E)=>{M.compose(P3.set(x,-.08,z),Qt.setFromAxisAngle(Y,an),S3.set(s,sy,s));if(E)M.premultiply(E);m.setMatrixAt(i,M);m.setColorAt(i,c3.setRGB(...c))};
const ortaBuz=g=>{for(const m of g.orta??[]){m.removeFromParent();m.dispose()}g.orta=null};
export function guruhBuz(g){ortaBuz(g);g.o.removeFromParent();g.o.geometry.dispose();g.o.dispose();guruhlar.delete(g);yangi=1}
export const ek=(L,tur,parent,x0=0,z0=0)=>guruh(L.map(([x,z,s=1])=>[x,z,s,tur]),parent,x0,z0);
// ---- har kadrda: qaysi guruh qanday ko'rinishda, yaqindagi daraxtlar hovuzi
const hovuz=new T.Group,SIG=[[16,14],[30,36],[40,72]];let H=null,oxl=-1;const oxp=v3(1e9,0,0);
export function lodlar(p,level,scene){aniqlik(level);if(scene&&!hovuz.parent){scene.add(hovuz);uOf.value=scene.position}
for(const g of guruhlar){const d=Math.hypot(g.x-p.x,g.z-p.z)-g.r,orta=level>1&&d<62;if(orta&&!g.orta)ortaYasa(g);else if(g.orta&&(d>170||level<2))ortaBuz(g);g.o.visible=!orta;if(g.orta)for(const m of g.orta){m.visible=orta;m.castShadow=d<42}}
if(!yangi&&level==oxl&&Math.hypot(p.x-oxp.x,p.z-oxp.z)<(level>1?3:2))return;yangi=0;if(level!=oxl||!H){for(const m of H??[]){m.removeFromParent();m.dispose()}oxl=level;H=SH.map(q=>{const m=toplam(q.g[level>1?0:1],yaqinM,SIG[level][1]);m.castShadow=level==1;m.receiveShadow=true;m.count=0;m.frustumCulled=false;hovuz.add(m);return m})}
oxp.set(p.x,0,p.z);const[R,N]=SIG[level],L=[],of=uOf.value;for(const g of guruhlar){if(Math.hypot(g.x-p.x,g.z-p.z)-g.r>R)continue;g.parent.updateWorldMatrix(true,false);const E=g.parent.matrixWorld.clone();E.elements[12]-=of.x;E.elements[14]-=of.z;for(const b of g.B){P3.set(b[0],0,b[1]).applyMatrix4(E);const d=Math.hypot(P3.x-p.x,P3.z-p.z);if(d<R)L.push([d,b,E])}}
L.sort((a,b)=>a[0]-b[0]);uR.value=L.length>N?(L[N-1][0]+L[N][0])/2:R;L.length=Math.min(L.length,N);uMk.value.set(p.x,0,p.z);hovuz.position.set(p.x,0,p.z);const n=SH.map(()=>0),K=new T.Matrix4().makeTranslation(-p.x,0,-p.z);for(const[,b,E]of L){const t=b[5];qoy(H[t],n[t]++,b,E.clone().premultiply(K))}
H.forEach((m,t)=>{m.count=n[t];m.visible=n[t]>0;m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true})}
