// Daraxt va o'tlar: tanasi haqiqiy po'stloq suratidan, toji esa haqiqiy barglardan yig'ilgan shoxchalardan (static/sirt/barg.webp, tools/sirt.py).
import * as T from 'three';
import {U} from './mat.js';
const PI=Math.PI;
// yengil rejimda qiya qarash uchun qo'shimcha o'qishlar (anizotropiya) o'chiriladi
const hamma=[];let aniq=-1;export const aniqlik=l=>{if(l==aniq)return;aniq=l;for(const t of hamma){t.anisotropy=t==map?1:[1,2,6][l];if(t.image)t.needsUpdate=true}};
export const sirt=(u,rang)=>{const t=new T.TextureLoader().load('sirt/'+u+'.webp');t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(rang)t.colorSpace=T.SRGBColorSpace;hamma.push(t);return t};
const map=sirt('barg',1);map.wrapS=map.wrapT=T.ClampToEdgeWrapping;
// varaqdagi joylar: [u0,v0,u1,v1]
const CH=[.004,.504,.496,.996],TUT=[.504,.504,.996,.996],TER=[.004,.004,.496,.496],B1=[.506,.256,.619,.494],B2=[.631,.256,.744,.494],IGNA=[.504,.004,.746,.246],OT=[.752,.252,.998,.498],XAS=[.752,.004,.998,.246];
// barg soyada to'q, quyosh ortidan urganda yorqin ko'rinadi; tananing pasti oqlangan (rang.b>1.9)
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
export const nightL={value:0};
// ---- shakl yig'uvchi
function builder(seed){let sd=seed;const r=()=>(sd=sd*16807%2147483647)/2147483647,P=[],N=[],C=[],V=[];
const push=(p,n,c,u,v)=>{P.push(p.x,p.y,p.z);N.push(n.x,n.y,n.z);C.push(...c);V.push(u,v)};
return{r,
// egri quvur: nuqtalar va radiuslar bo'yicha
tube(pts,rad,k,B,white=0){const X=new T.Vector3,Y=new T.Vector3,D=new T.Vector3,ring=pts.map((p,i)=>{D.copy(pts[Math.min(i+1,pts.length-1)]).sub(pts[Math.max(i-1,0)]).normalize();X.set(1,0,0).addScaledVector(D,-D.x).normalize();Y.crossVectors(D,X);const o=[];for(let j=0;j<=k;j++){const a=j/k*PI*2,n=X.clone().multiplyScalar(Math.cos(a)).addScaledVector(Y,-Math.sin(a));o.push([p.clone().addScaledVector(n,rad[i]*(1+(i?0:.35*Math.max(0,Math.sin(a*3))))),n])}return o});
for(let i=0;i<pts.length-1;i++)for(let j=0;j<k;j++){const q=[ring[i][j],ring[i][j+1],ring[i+1][j+1],ring[i+1][j]],y0=(i%2),u=f=>B[0]+(B[2]-B[0])*(f<=k/2?f/(k/2):2-f/(k/2)),w=[u(j),u(j+1)],h=[B[1]+(B[3]-B[1])*(y0?1:0),B[1]+(B[3]-B[1])*(y0?0:1)];for(const m of[0,1,2,0,2,3]){const c=i<white?4:1;push(q[m][0],q[m][1],[1,1,c],w[m==1||m==2?1:0],h[m>1?1:0])}}},
// shoxcha kartasi: markaz, qaragan tomoni, o'lchami; soyalash toj markazidan tashqariga
card(c,dir,s,A,mid,tone,h=s){const n=dir.clone().normalize(),a=r()*PI*2,X=new T.Vector3(0,1,0).cross(n);if(X.lengthSq()<.01)X.set(1,0,0);X.normalize();const Y=n.clone().cross(X),x=X.clone().multiplyScalar(Math.cos(a)).addScaledVector(Y,Math.sin(a)),y=Y.clone().multiplyScalar(Math.cos(a)).addScaledVector(X,-Math.sin(a)),q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>c.clone().addScaledVector(x,i*s/2).addScaledVector(y,j*h/2).addScaledVector(n,-.12*s)),f=r()<.5;
const o=c.clone().addScaledVector(n,.16*s),e=[[0,1],[1,2],[2,3],[3,0]],uv=[[0,0],[1,0],[1,1],[0,1]],put=(p,u,v)=>{const m=p.clone().sub(mid);m.y*=.8;m.normalize().addScaledVector(n,.35).normalize();const t=tone(p);push(p,m,[t,t,t],A[0]+(A[2]-A[0])*(f?1-u:u),A[1]+(A[3]-A[1])*v)};
for(const[i,j]of e){put(q[i],...uv[i]);put(q[j],...uv[j]);put(o,.5,.5)}},
quad(c,x,h,A,t){const n=new T.Vector3(0,1,0),b=[c.clone().addScaledVector(x,-.5),c.clone().addScaledVector(x,.5)],u=b.map(p=>p.clone().setY(p.y+h)),q=[b[0],b[1],u[1],u[0]],uv=[[0,0],[1,0],[1,1],[0,1]];for(const m of[0,1,2,0,2,3]){const k=t*(m<2?.55:1.1);push(q[m],n,[k,k,k],A[0]+(A[2]-A[0])*uv[m][0],A[1]+(A[3]-A[1])*uv[m][1])}},
done(){const g=new T.BufferGeometry;for(const[k,a,n]of[['position',P,3],['normal',N,3],['color',C,3],['uv',V,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));return g}}}
const v3=(x,y,z)=>new T.Vector3(x,y,z);
// h — tana balandligi, lobes — toj bo'laklari [x,y,z,radius,yassilik], n — karta soni, s — karta o'lchami
function make(seed,h,rad,lobes,n,s,A,B,near,white){const b=builder(seed),{r}=b,top=lobes.reduce((a,l)=>Math.max(a,l[1]+l[3]*l[4]),0),low=lobes.reduce((a,l)=>Math.min(a,l[1]-l[3]*l[4]),99),mid=v3(0,low+(top-low)*.36,0),k=near?8:4;
const bend=(r()-.5)*.3,at=y=>v3(Math.sin(y*.8+seed)*.06*y/h+bend*(y/h)**2*.5,y,Math.cos(y*.7+seed)*.06*y/h);
const ys=near?[0,.35,1.45,h*.72,h]:[0,1.45,h];b.tube(ys.map(at),ys.map(y=>rad*(1-.38*y/h)*(y?1:1.25)),k,B,white?(near?2:1):0);
const tone=p=>{const y=(p.y-low)/(top-low);let e=9;for(const l of lobes){const d=Math.hypot(p.x-l[0],(p.y-l[1])/l[4],p.z-l[2])/l[3];e=Math.min(e,d)}return(.66+.62*Math.min(1,y*1.25))*(.62+.42*Math.min(1,Math.min(e,1.1)))*1.12};
if(near)for(const l of lobes){const e=v3(l[0],l[1]+l[3]*.1,l[2]),a=at(h*(.72+r()*.24));b.tube([a,a.clone().lerp(e,.55).add(v3(0,-.12*l[3],0)),e],[rad*.5,rad*.3,rad*.1],5,B)}
const vol=lobes.reduce((a,l)=>a+l[3]**2,0);for(const l of lobes){const m=Math.max(1,Math.round(n*l[3]**2/vol));for(let i=0;i<m;i++){const y=1-2*(i+.5)/m,a=i*2.39996+r()*.6,q=Math.sqrt(1-y*y),d=v3(Math.cos(a)*q,y,Math.sin(a)*q),f=near?(i%4?.86+r()*.18:.45):.62+r()*.25,c=v3(l[0]+d.x*l[3]*f,l[1]+d.y*l[3]*l[4]*f,l[2]+d.z*l[3]*f);d.x+=(r()-.5)*1.1;d.y+=(r()-.5)*1.1+.25;d.z+=(r()-.5)*1.1;b.card(c,d,s*(.8+r()*.45),A,mid,tone)}}
return b.done()}
const pair=(seed,h,rad,L,n,s,A,B,white,fn=.2,fs=1.75)=>[make(seed,h,rad,L,n,s,A,B,1,white),make(seed,h,rad,L,Math.max(9,n*fn|0),s*fs,A,B,0,white)];
export const CHINOR=pair(5,3.3,.2,[[0,5.1,0,1.55,.9],[1.15,4.1,.4,1.2,.8],[-1,4.2,-.6,1.2,.85],[-.3,3.9,1.1,1.1,.8],[.35,3.8,-1.15,1.05,.8]],72,1.75,CH,B1,1),
TUTZ=pair(9,2.5,.18,[[0,4,0,1.7,.72],[.95,3.4,-.5,1.15,.75],[-.85,3.5,.7,1.2,.75]],62,1.55,TUT,B2,1),
TERAK=pair(3,3.4,.17,[[0,3.6,0,.75,1.5],[.08,5.4,0,.9,1.7],[0,7.6,.05,.8,1.7],[.05,9.7,0,.52,1.8]],64,1.3,TER,B1,0,.17,1.9);
// qarag'ay va archa: ignabargli shoxchalar, pastga qarab kengayadi
function igna(seed,h,y0,R,n,s,rad,near,white){const b=builder(seed),{r}=b,mid=v3(0,y0+(h-y0)*.3,0),tone=p=>(.6+.5*(p.y-y0)/(h-y0))*(.62+.5*Math.min(1,Math.hypot(p.x,p.z)/(R*(1.05-(p.y-y0)/(h-y0)))));b.tube((near?[0,1.45,h*.5,h*.96]:[0,h*.96]).map(y=>v3(0,y,0)),near?[rad*1.15,rad,rad*.7,rad*.12]:[rad,rad*.12],near?7:4,B2,white&&near?1:0);
for(let i=0;i<n;i++){const t=(i+.5)/n,u=1-Math.sqrt(1-t),a=i*2.39996+r()*.7,q=R*(1.02-u)*(.55+r()*.35),c=v3(Math.cos(a)*q,y0+(h-y0)*u+s*.15,Math.sin(a)*q),k=s*(1.12-u*.55);b.card(c,v3(Math.cos(a)*.75,.9+r()*.3,Math.sin(a)*.75),k,IGNA,mid,tone,k)}return b.done()}
export const QARAGAY=[igna(21,12,4.2,2.5,70,2.1,.26,1),igna(21,12,4.2,2.3,16,3.4,.26,0)],
// ko'cha qarag'ayi: tanasi oqlangan, toji kengroq va past
OQQARAGAY=[igna(27,10.6,3.1,3,74,2.2,.24,1,1),igna(27,10.6,3.1,2.8,17,3.6,.24,0)],ARCHA=[igna(33,4.6,.35,1.15,34,1.15,.1,1),igna(33,4.6,.35,1.05,10,1.9,.1,0)];
// katakdan tashqaridagi (kampus) daraxtlar: [x,z,o'lcham]. Uzoqda va sekin qurilmada yengil shakl
export const ormon=[];
export function ek(L,geos,parent,x0=0,z0=0){const o=new T.InstancedMesh(geos[1],leafM,L.length),m=new T.Matrix4,q=new T.Quaternion,Y=new T.Vector3(0,1,0),c=new T.Color;let X=0,Z=0;L.forEach(([x,z,s=1],i)=>{const r=(i*2654435761>>>0)/4294967296;o.setMatrixAt(i,m.compose(v3(x,-.05,z),q.setFromAxisAngle(Y,i*1.7),v3(s,s*(.94+r*.18),s)));o.setColorAt(i,c.setRGB(.88+(r*13%1)*.28,.9+(r*5%1)*.18,.85+(r*3%1)*.2));X+=x/L.length;Z+=z/L.length});o.castShadow=o.receiveShadow=true;o.computeBoundingSphere();parent.add(o);ormon.push({o,geos,x:X+x0,z:Z+z0,r:o.boundingSphere.radius});return o}
export const lodlar=(p,level)=>{aniqlik(level);for(const w of ormon)w.o.geometry=w.geos[Math.hypot(w.x-p.x,w.z-p.z)-w.r<[-1e9,30,110][level]?0:1]};
// o't tupi: ko'k maysa va quruq xas
export const OTLAR=[OT,XAS].map((A,k)=>{const b=builder(7+k);for(let i=0;i<3;i++){const a=i*PI/3+b.r()*.4;b.quad(v3(0,-.05,0),v3(Math.cos(a)*(k?.62:.55),0,Math.sin(a)*(k?.62:.55)),k?.42:.24,A,k?.62:.8)}return b.done()});
