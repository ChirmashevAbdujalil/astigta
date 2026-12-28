// Osmon, quyosh, aks etish, jonli maysa va yakuniy kadr effektlari (burchak soyasi, nur yoyilishi, rang)
import * as T from 'three';
import {U,NOISE,HALQA,YV} from './mat.js';
import {base,W,scene,nightOnly} from './world.js';
import {N,lawns} from './campus.js';
import {uNight} from './bino.js';
import {sirt} from './daraxt.js';
const quadCam=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2)),qs=new T.Scene;quad.frustumCulled=false;qs.add(quad);
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',C=c=>new T.Color(c);
export function makeGfx(R,cam,hemi,sun){
// ---- osmon
const sk={uTop:U.uTop,uHor:U.uHor,uB:U.uBul,uSun:{value:new T.Vector3(0,1,0)},uGlow:{value:C(0)},uN:{value:0},uC:{value:1},uEnv:{value:0},uT:U.uT};
const skyM=new T.ShaderMaterial({uniforms:sk,side:T.BackSide,depthWrite:false,fog:false,toneMapped:false,vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform vec3 uTop,uHor,uSun,uGlow;uniform float uN,uC,uT,uEnv,uB;varying vec3 vD;${NOISE}
void main(){vec3 d=normalize(vD);float h=max(d.y,0.),s=max(dot(d,uSun),0.);vec3 c=mix(uHor,uTop,pow(smoothstep(0.,.75,h),.62));c+=uGlow*(pow(s,7.)*.16+pow(s,70.)*.3);
float cl=0.;if(uC>.5&&d.y>.015){vec2 p=d.xz/(d.y+.16)*1.15+vec2(uT*.006,uT*.002);float n=vn(p)*.5+vn(p*2.1+3.)*.26+vn(p*4.3+8.)*.14+vn(p*8.7+1.)*.07+vn(p*17.+5.)*.035;cl=smoothstep(.5,.76,n)*smoothstep(.015,.16,d.y);float th=smoothstep(.5,.85,n);
vec3 lit=mix(vec3(1.05,1.04,1.02)+uGlow*(.1+pow(s,5.)*.45),mix(uHor,uTop,.35)*.95,th*.55);c=mix(c,mix(lit,uTop*2.1+uHor*.25,uN),cl*mix(.88,.5,uN));}
if(uB>0.){vec2 p=d.xz/(max(d.y,0.)+.22);float n=uC>.5?vn(p*.9+uT*.012)*.55+vn(p*2.3+4.+uT*.02)*.3+vn(p*5.1)*.15:.5;c=mix(c,mix(uHor,uTop,pow(smoothstep(0.,.8,h),.6))*mix(.78,1.22,mix(.5,n,smoothstep(.0,.2,d.y))),uB*.97);cl=max(cl,uB);}
if(uN>.5&&d.y>0.&&uEnv<.5){vec2 g=vec2(atan(d.z,d.x)*95.,d.y*150.),i=floor(g);float r=h21(i);vec2 o=vec2(h21(i+3.),h21(i+9.))*.6+.2;c+=step(.955,r)*smoothstep(.13,.0,length(fract(g)-o))*(.5+.5*sin(uT*2.+r*900.))*(1.-cl)*smoothstep(0.,.2,d.y)*1.6;}
if(uEnv<.5)c+=uGlow*(1.-uB)*(1.-cl*.85)*(uN>.5?smoothstep(.99955,.9997,s)*2.6:smoothstep(.9993,.9998,s)*9.);
if(uEnv>.5&&d.y<0.)c=mix(c,uHor*vec3(.34,.35,.33),smoothstep(0.,-.12,d.y));
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
const dome=new T.Mesh(new T.SphereGeometry(600,32,20),skyM);dome.renderOrder=-1;dome.frustumCulled=false;scene.add(dome);
const envS=new T.Scene;envS.add(new T.Mesh(new T.SphereGeometry(50,32,20),skyM));let pm=null,envs=[];
const DAY={top:C(0x2568bd),hor:C(0xbfdcf0),sun:C(0xffefd6),hemi:C(0xcfe3ff),gnd:C(0x8c8570)},WARM={top:C(0x4377b4),hor:C(0xf7c28c),sun:C(0xffb877),hemi:C(0xe6d6d2)},TUND=[{top:C(0x76828e),hor:C(0xb3bcc3)},{top:C(0x0b0e17),hor:C(0x23252d)}],NIGHT={top:C(0x0b1233),hor:C(0x2e3050),sun:C(0xa9b6ff),hemi:C(0x8f9ad8)};
let level=2,night=false,inside=false,dir=new T.Vector3(55,85,70).normalize(),gLast=0;
const smooth=x=>x*x*(3-2*x);
function light(mins){let f=(mins-420)/690;if(!(f>=0&&f<=1))f=.4;const w=night?0:smooth(Math.min(1,Math.max(0,Math.abs(2*f-1)*1.5-.5))),a=.35+f*(Math.PI-.7),e=night?.95:.44+.46*Math.sin(Math.PI*f);dir.set(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e));if(night)dir.set(.52,.5,-.7).normalize();
const A=night?NIGHT:DAY,g=level>1?1.22:1;const mx=(k,c)=>night?c.copy(A[k]):c.copy(DAY[k]).lerp(WARM[k],w);
mx('top',sk.uTop.value).multiplyScalar(g);mx('hor',sk.uHor.value).multiplyScalar(g);const bu=U.uBul.value,yo=U.uYom.value;if(bu>0){sk.uTop.value.lerp(TUND[+night].top,bu*.95);sk.uHor.value.lerp(TUND[+night].hor,bu*.95)}sk.uSun.value.copy(dir);U.uSun.value.copy(dir);sk.uGlow.value.copy(night?C(0xcdd8ff):mx('sun',C(0)));if(bu>0)sk.uGlow.value.multiplyScalar(1-bu*.9);sk.uN.value=+night;sk.uC.value=+(level>0);
if(!inside){scene.fog.color.copy(sk.uHor.value);{const v=[360,540,880][level]*(night?.8:1)*(1-.38*yo);scene.fog.near=v*(level>1?.30:.2);scene.fog.far=v}mx('hemi',hemi.color);hemi.groundColor.copy(DAY.gnd);hemi.intensity=night?.8:level>1?1.05:1.4;mx('sun',sun.color);sun.intensity=night?.7:level>1?4.15-w*.25:3.7-w*.4;if(bu>0){sun.intensity*=1-bu*.86;hemi.intensity*=1+bu*(night?-.2:.35);if(!night)hemi.color.lerp(TUND[0].hor,bu*.6)}}}
let bEnv=false;function env(){const k=+night+(bEnv=U.uBul.value>.5?2:0);if(!envs[k]){pm??=new T.PMREMGenerator(R);const c=sk.uC.value;sk.uEnv.value=1;envs[k]=pm.fromScene(envS,0,.1,100).texture;sk.uEnv.value=0;sk.uC.value=c}scene.environment=envs[k];scene.environmentIntensity=(night?.7:level>1?.8:.9)*(k>1&&!night?.9:1)}
// ---- maysa: kamera atrofida, faqat yashil yer ustida
const box=[-150,-240,590,125];let mask=null,grass=[],shaharMaysa=null,yangila=0;
function makeMask(){scene.position.set(0,0,0);const w=box[2]-box[0],h=box[3]-box[1],c=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,1,300);c.position.set((box[0]+box[2])/2,200,(box[1]+box[3])/2);c.up.set(0,0,-1);c.lookAt(c.position.x,0,c.position.z);c.updateMatrixWorld();
mask=new T.WebGLRenderTarget(2048,1010,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false});
const m=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,vertexShader:`varying vec3 vC,vP;varying float vU;void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
vC=color;vU=normalize(mat3(modelMatrix)*n).y;p=modelMatrix*p;vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,fragmentShader:`varying vec3 vC,vP;varying float vU;void main(){bool g=vC.g-max(vC.r,vC.b)>.02&&vU>.9&&vP.y<.4&&vP.y>-.2;gl_FragColor=g?vec4(vC,clamp((vP.y+.3)/.8,.02,1.)):vec4(0.);}`});
const vis=scene.children.map(o=>o.visible),nv=nightOnly.map(o=>o.visible),keep=new Set([base,W,N]),bg=scene.background,cc=new T.Color;R.getClearColor(cc);const ca=R.getClearAlpha();scene.children.forEach(o=>o.visible=keep.has(o));nightOnly.forEach(o=>o.visible=false);scene.overrideMaterial=m;scene.background=null;R.setClearColor(0,0);const sh=R.shadowMap.enabled;R.shadowMap.autoUpdate=false;R.setRenderTarget(mask);R.clear();R.render(scene,c);scene.overrideMaterial=null;const was=lawns.map(l=>l.material);lawns.forEach(l=>l.material=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{m:{value:l.material.map}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D m;varying vec2 vUv;void main(){vec3 c=texture2D(m,vUv).rgb;gl_FragColor=vec4(c,.6)*step(max(c.r,c.b)*1.6,c.g);}'}));
const only=[];N.children.forEach(o=>{if(!lawns.includes(o)){only.push([o,o.visible]);o.visible=false}});base.visible=W.visible=false;R.autoClear=false;R.render(scene,c);R.autoClear=true;only.forEach(([o,v])=>o.visible=v);lawns.forEach((l,i)=>{l.material.dispose();l.material=was[i]});R.setRenderTarget(null);R.shadowMap.autoUpdate=true;R.setClearColor(cc,ca);scene.overrideMaterial=null;scene.background=bg;scene.children.forEach((o,i)=>o.visible=vis[i]);nightOnly.forEach((o,i)=>o.visible=nv[i]);m.dispose()}
// shahar maysasi: atrofdagi yer yuqoridan suratga olinadi, qayer ko'k bo'lsa o'sha joyda shu rangda o't o'sadi
const YB=96,yer={rt:null,c:new T.OrthographicCamera(-YB/2,YB/2,YB/2,-YB/2,1,60),p:new T.Vector3(1e9,0,0),L:[]};
function yerSurat(p,S){yer.rt??=new T.WebGLRenderTarget(640,640,{type:T.HalfFloatType,generateMipmaps:false});yer.p.copy(p);const c=yer.c;c.layers.set(3);c.up.set(0,0,-1);const o=scene.position;c.position.set(p.x+o.x,30,p.z+o.z);c.rotation.set(-Math.PI/2,0,0);c.updateMatrixWorld();yer.L.length=0;scene.traverse(q=>{if(q.isLight)yer.L.push([q,q.intensity])});for(const[q]of yer.L){q.layers.enable(3);q.intensity=0}
const hc=hemi.color.clone(),gc=hemi.groundColor.clone(),n=uNight.value,ei=scene.environmentIntensity,f=[scene.fog.near,scene.fog.far],bg=scene.background,cc=new T.Color,ca=R.getClearAlpha(),au=R.shadowMap.autoUpdate,nu=R.shadowMap.needsUpdate;R.getClearColor(cc);hemi.color.set(0xffffff);hemi.groundColor.set(0xffffff);hemi.intensity=Math.PI;uNight.value=0;scene.environmentIntensity=0;scene.fog.near=1e6;scene.fog.far=2e6;scene.background=null;R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=false;R.setClearColor(0,0);
R.setRenderTarget(yer.rt);R.clear();R.render(scene,c);R.setRenderTarget(null);
for(const[q,i]of yer.L)q.intensity=i;hemi.color.copy(hc);hemi.groundColor.copy(gc);uNight.value=n;scene.environmentIntensity=ei;[scene.fog.near,scene.fog.far]=f;scene.background=bg;R.shadowMap.autoUpdate=au;R.shadowMap.needsUpdate=nu;R.setClearColor(cc,ca)}
function makeGrass(n,S,hgt,wid,blades,kent=0){const P=[],Q=[];for(let i=0;i<blades;i++){const a=i*2.4,r=.04+i*.028,x=Math.cos(a)*r,z=Math.sin(a)*r,c=Math.cos(a*1.7)*wid,s=Math.sin(a*1.7)*wid,h=.65+(i*37%10)/22;P.push(x-c,0,z-s,x+c,0,z+s,x+Math.cos(a)*.05*h,h,z+Math.sin(a)*.05*h);Q.push(0,1,0,0,1,0,0,1,0)}
const g=new T.InstancedBufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Q,3));const O=new Float32Array(n*3);let sd=11;const r=()=>(sd=sd*16807%2147483647)/2147483647;for(let i=0;i<n*3;i++)O[i]=r();g.setAttribute('aO',new T.InstancedBufferAttribute(O,3));g.instanceCount=n;
const u={uP:{value:new T.Vector3},uM:{value:kent?null:mask.texture},uB:{value:new T.Vector4(...box)},uT:U.uT},m=new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide});m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=`attribute vec3 aO;uniform vec3 uP;uniform sampler2D uM;uniform vec4 uB;uniform float uT;varying vec3 vG;\n`+s.vertexShader.replace('#include <begin_vertex>',`
vec2 w=(aO.xy+floor(uP.xz/${S.toFixed(1)}-aO.xy+.5))*${S.toFixed(1)};vec4 k=texture2D(uM,vec2((w.x-uB.x)/(uB.z-uB.x),(uB.w-w.y)/(uB.w-uB.y)));
float d=distance(w,uP.xz),f=(1.-smoothstep(${(S*.3).toFixed(1)},${(S*.5).toFixed(1)},d))*${kent?'smoothstep(.10,.30,(k.g-max(k.r*1.03,k.b))/max(k.g,.001))*(.45+aO.z*.95)':'step(.01,k.a)*(.6+aO.z*.7)'},sp=smoothstep(3.,-1.,abs(w.y+186.)-15.)*step(400.,w.x)*step(w.x,460.)*${kent?'0.':'1.'};f*=mix(1.,.4,sp);
float an=aO.z*40.,cs=cos(an),sn=sin(an);vec3 q=position;q.xz=mat2(cs,-sn,sn,cs)*q.xz*step(.001,f);float wd=(sin(uT*1.6+w.x*.35+w.y*.2)+sin(uT*3.9+w.x*1.3))*.035;
vec3 transformed=vec3(w.x+q.x+wd*q.y*f,${kent?'-.055':'k.a*.8-.31'}+q.y*${hgt.toFixed(3)}*f,w.y+q.z);vG=k.rgb*mix(.62,1.45,position.y)*mix(.85,1.15,fract(aO.z*7.3))*mix(vec3(1.),vec3(1.18,1.04,.7),aO.x*position.y*.6);`);
s.fragmentShader='varying vec3 vG;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=vG;').replace('#include <normal_fragment_begin>','vec3 normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 nonPerturbedNormal=normal;')};m.customProgramCacheKey=()=>'asti-grass'+S+hgt+kent;const o=new T.Mesh(g,m);o.frustumCulled=false;o.receiveShadow=true;o.visible=false;o.u=u;scene.add(o);return o}
// ---- yakuniy kadr
let rt=null,ao=null,bl=[],pw=0,ph=0;const HF=T.HalfFloatType,mk=(w,h,o={})=>new T.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:HF,depthBuffer:false,...o});
const sm=(f,u)=>new T.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:f,depthTest:false,depthWrite:false,toneMapped:false}),DEP=`uniform sampler2D tD;uniform vec2 uNF;float lz(vec2 u){float z=texture2D(tD,u).x*2.-1.;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));}`,NF={value:new T.Vector2(cam.near,cam.far)};
const aoM=sm(`${DEP}uniform vec2 uF,uPx;varying vec2 vUv;${NOISE}
vec3 vp(vec2 u){u=(floor(u/uPx)+.5)*uPx;return vec3((u*2.-1.)*uF,-1.)*lz(u);}
void main(){float z=lz(vUv);if(z>95.){gl_FragColor=vec4(1.,z,0.,1.);return;}vec2 c0=(floor(vUv/uPx-.01)+.5)*uPx;vec3 p=vp(c0);vec3 l=p-vp(c0-vec2(uPx.x,0.)),r=vp(c0+vec2(uPx.x,0.))-p,b=p-vp(c0-vec2(0.,uPx.y)),t=vp(c0+vec2(0.,uPx.y))-p;vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
float a=h21(gl_FragCoord.xy)*6.283,o=0.;for(int i=0;i<12;i++){float k=(float(i)+.5)/12.;float rd=mix(.12,1.5,k*k);vec2 u=c0+vec2(cos(a),sin(a))*rd/(z*2.*uF);a+=2.39996;vec3 v=vp(u)-p;float d=length(v);o+=max(0.,dot(n,v)/(d+1e-4)-.14-z*.004)*(1.-smoothstep(.7,2.2,d));}
gl_FragColor=vec4(mix(clamp(1.-o/12.*2.1,0.,1.),1.,smoothstep(55.,95.,z)),z,0.,1.);}`,{tD:{value:null},uNF:NF,uF:{value:new T.Vector2},uPx:{value:new T.Vector2}});
const dn=sm(`uniform sampler2D t;uniform vec2 uPx;uniform float uTh;varying vec2 vUv;void main(){vec3 c=vec3(0.);for(int x=-1;x<=1;x+=2)for(int y=-1;y<=1;y+=2){vec3 s=min(texture2D(t,vUv+vec2(x,y)*uPx).rgb,vec3(12.));if(uTh>0.){float l=max(s.r,max(s.g,s.b));s*=max(0.,l-uTh)/max(l,.001);}c+=s;}gl_FragColor=vec4(c*.25,1.);}`,{t:{value:null},uPx:{value:new T.Vector2},uTh:{value:0}});
const up=sm(`uniform sampler2D t;uniform vec2 uPx;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb*4.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)if(x!=0||y!=0)c+=texture2D(t,vUv+vec2(x,y)*uPx).rgb*(x==0||y==0?2.:1.);gl_FragColor=vec4(c/16.,1.);}`,{t:{value:null},uPx:{value:new T.Vector2}});up.blending=T.AdditiveBlending;up.transparent=true;
const fin=sm(`${DEP}uniform sampler2D t,tA,tB;uniform vec2 uPx;uniform float uBl,uN;varying vec2 vUv;${NOISE}
void main(){vec3 c=texture2D(t,vUv).rgb;float z=lz(vUv),a=0.,w=0.;for(int x=-2;x<=1;x++)for(int y=-2;y<=1;y++){vec2 s=texture2D(tA,vUv+(vec2(x,y)+.5)*uPx).xy;float k=max(.0001,1.-abs(s.y-z)/(.04*z+.05));a+=s.x*k;w+=k;}a/=w;
c*=mix(vec3(a),vec3(1.),vec3(.04,.02,0.)*(1.-a));c+=texture2D(tB,vUv).rgb*uBl;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
c=gl_FragColor.rgb;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.14);c=mix(c,c*c*(3.-2.*c),.2);vec2 v=vUv-.5;c*=1.-dot(v,v)*.34;c+=(h21(gl_FragCoord.xy)-.5)/255.;gl_FragColor=vec4(c,1.);}`,{t:{value:null},tA:{value:null},tB:{value:null},tD:{value:null},uNF:NF,uPx:{value:new T.Vector2},uBl:{value:.3}});fin.toneMapped=true;
// ho'l yo'ldagi aks: sahna kadrining o'zidan nur bo'ylab qidiriladi (faqat yomg'irdan keyin ishlaydi). Yo'l shaderi aks kuchini alfa kanaliga yozadi
const yoM=sm(`${DEP}uniform sampler2D t,uY;uniform vec2 uF;uniform mat4 uV,uW;uniform vec3 uTop,uHor;uniform float uT,uYom;varying vec2 vUv;${NOISE}${HALQA}
void main(){vec4 s=texture2D(t,vUv);float w=1.-s.a;gl_FragColor=vec4(s.rgb,1.);if(w<.02)return;float z=lz(vUv);if(z>170.)return;vec3 P=vec3((vUv*2.-1.)*uF,-1.)*z,W=(uW*vec4(P,1.)).xyz;float qo=smoothstep(.55,.95,w),near=1.-smoothstep(12.,30.,z);
vec2 nn=(texture2D(uY,W.xz/1.7).rg-.5)*.05*(1.-qo)+(vec2(vn(W.xz*2.3+uT*.8),vn(W.xz*2.1-uT*.7+7.))-.5)*.010*qo;if(uYom>0.)nn+=halqa(W.xz,uT)*.045*qo*uYom*near;float j=h21(gl_FragCoord.xy+fract(uT)*61.);nn+=(vec2(j,h21(gl_FragCoord.yx+9.))-.5)*.034*(1.-qo);
vec3 V=normalize(P),N=normalize((uV*vec4(nn.x,1.,nn.y,0.)).xyz),R=reflect(V,N),Rw=(uW*vec4(R,0.)).xyz;Rw.y=abs(Rw.y);float F=.03+.97*pow(1.-clamp(-dot(V,N),0.,1.),5.);
vec3 c=mix(uHor,uTop,pow(smoothstep(0.,.75,Rw.y),.62));{vec4 q=uV*vec4(Rw,0.);if(q.z<-.05){vec2 u=q.xy/(-q.z*uF)*.5+.5;if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.&&lz(u)>250.)c=mix(c,min(texture2D(t,u).rgb,vec3(9.)),smoothstep(0.,.1,u.x)*smoothstep(0.,.1,1.-u.x)*smoothstep(0.,.1,1.-u.y));}}float a=.12,b=a*(1.+j*.35);for(int i=0;i<26;i++){vec3 Q=P+R*b;if(Q.z>-.1)break;vec2 u=Q.xy/(-Q.z*uF)*.5+.5;if(u.x<0.||u.x>1.||u.y>1.||u.y<0.)break;float d=-Q.z-lz(u);
if(d>0.){if(d<b*.35+.3){float l=a,h=b;for(int k=0;k<4;k++){float m=(l+h)*.5;vec3 q=P+R*m;vec2 v=q.xy/(-q.z*uF)*.5+.5;if(-q.z-lz(v)>0.){h=m;u=v;}else l=m;}vec2 e=smoothstep(0.,.07,u)*smoothstep(0.,.07,1.-u);c=mix(c,min(texture2D(t,u).rgb,vec3(9.)),e.x*e.y);}break;}a=b;b*=1.27;}
gl_FragColor.rgb=mix(s.rgb,c,clamp(F*w,0.,1.)*(1.-smoothstep(100.,170.,z)));}`,{t:{value:null},tD:{value:null},uNF:NF,uY:{value:sirt('yoriq')},uF:{value:new T.Vector2},uV:{value:null},uW:{value:null},uTop:U.uTop,uHor:U.uHor,uT:U.uT,uYom:U.uYom});let hr=null;
const pass=(m,t,clear=true)=>{quad.material=m;R.setRenderTarget(t);const a=R.autoClear;R.autoClear=clear;R.render(qs,quadCam);R.autoClear=a};
function drop(){for(const x of[rt,ao,hr,...bl])if(x){x.depthTexture?.dispose();x.dispose()}rt=ao=hr=null;bl=[]}
function alloc(){const s=R.getDrawingBufferSize(new T.Vector2);if(rt&&s.x==pw&&s.y==ph)return;drop();pw=s.x;ph=s.y;rt=mk(pw,ph,{depthBuffer:true,samples:4,depthTexture:new T.DepthTexture(pw,ph,T.UnsignedIntType)});ao=mk(pw/2,ph/2,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});for(let i=0,w=pw,h=ph;i<5;i++){w/=2;h/=2;bl.push(mk(w,h))}}
const tiny=mk(1,1,{depthBuffer:true,samples:4});
return{dome,light,get dir(){return dir},
// shaderlarni oldindan, o'yinni to'xtatmasdan tayyorlaydi (aks holda birinchi kadr qotadi)
compile(q){R.setRenderTarget(q>1?tiny:null);const p=R.compileAsync(scene,cam);R.setRenderTarget(null);return p},
setNight(n){night=n;light(0);env()},inside(v){inside=v;dome.visible=!v},
quality(q){level=q;U.uQ.value=+(q>0);U.uSsr.value=+(q>1);if(q<2)drop();scene.environment=null;env();gLast=0;if(q>0){if(!mask)makeMask();if(!grass[q])grass[q]=q>1?makeGrass(20000,44,.19,.015,7):makeGrass(3500,28,.18,.02,4)}grass.forEach((g,i)=>g&&(g.visible=i==q&&!inside))},
tick(dt,p,mins){const gl=level>1?.36:1;if(gl!=gLast){gLast=gl;nightOnly.forEach(o=>{if(o.isSprite)o.material.opacity=gl})}U.uT.value+=dt;light(mins);if(U.uBul.value>.5!=!!bEnv)env();dome.position.set(cam.position.x,0,cam.position.z);if(level>1&&!inside){shaharMaysa??=makeGrass(34000,48,.21,.015,7,1);const g=shaharMaysa,q=cam.position,X=q.x*.3+p.x*.7,Z=q.z*.3+p.z*.7,uz=X<-140||X>588||Z<-245||Z>126;g.visible=uz;if(uz){const uzoq=Math.hypot(yer.p.x-X,yer.p.z-Z);yangila-=dt;if(uzoq>14||yangila<0||yer.v!=YV.n&&yangila<3.6){yangila=4;yer.v=YV.n;yerSurat(new T.Vector3(X,0,Z));g.u.uM.value=yer.rt.texture}const a=Math.round(X/48)*48,b=Math.round(Z/48)*48;g.position.set(a,0,b);g.u.uP.value.set(X-a,0,Z-b);const x=yer.p.x-a,z=yer.p.z-b;g.u.uB.value.set(x-YB/2,z-YB/2,x+YB/2,z+YB/2)}}else if(shaharMaysa)shaharMaysa.visible=false;
grass.forEach((g,i)=>{if(g){g.visible=i==level&&!inside&&p.x>-210&&p.x<660&&p.z>-310&&p.z<195;g.u.uP.value.set(cam.position.x*.35+p.x*.65,0,cam.position.z*.35+p.z*.65)}})},
// uzoqdagi joylarda videokarta hisobi aniq qolishi uchun butun sahna kamera atrofiga suriladi
render(){const c=cam.position,o=scene.position,near=Math.abs(c.x)<3000&&Math.abs(c.z)<3000;if(near)o.set(0,0,0);else if(Math.abs(c.x+o.x)>1500||Math.abs(c.z+o.z)>1500)o.set(-Math.round(c.x/1000)*1000,0,-Math.round(c.z/1000)*1000);const x=c.x,z=c.z;c.x+=o.x;c.z+=o.z;this.frame();c.x=x;c.z=z},
frame(){if(level<2){R.setRenderTarget(null);R.render(scene,cam);return}alloc();R.setRenderTarget(rt);R.render(scene,cam);const info={...R.info.render},D=rt.depthTexture;NF.value.set(cam.near,cam.far);const f=Math.tan(cam.fov*Math.PI/360);
aoM.uniforms.tD.value=D;aoM.uniforms.uF.value.set(f*cam.aspect,f);aoM.uniforms.uPx.value.set(1/pw,1/ph);pass(aoM,ao);
let kadr=rt.texture;if(U.uHol.value>.01){hr??=mk(pw,ph);const u=yoM.uniforms;u.t.value=kadr;u.tD.value=D;u.uF.value.set(f*cam.aspect,f);u.uV.value=cam.matrixWorldInverse;u.uW.value=cam.matrixWorld;pass(yoM,hr);kadr=hr.texture}
let src=kadr,w=pw,h=ph;bl.forEach((b,i)=>{dn.uniforms.t.value=src;dn.uniforms.uPx.value.set(.75/w,.75/h);dn.uniforms.uTh.value=i?0:night?.75:1.35;pass(dn,b);src=b.texture;w=b.width;h=b.height});
for(let i=bl.length-1;i;i--){up.uniforms.t.value=bl[i].texture;up.uniforms.uPx.value.set(1/bl[i].width,1/bl[i].height);pass(up,bl[i-1],false)}
fin.uniforms.t.value=kadr;fin.uniforms.tA.value=ao.texture;fin.uniforms.tB.value=bl[0].texture;fin.uniforms.tD.value=D;fin.uniforms.uPx.value.set(2/pw,2/ph);fin.uniforms.uBl.value=night?.34:.2;pass(fin,null);R.info.last=info}}}
