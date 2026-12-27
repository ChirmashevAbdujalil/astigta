// Haqiqiy Andijon: OpenStreetMap'dagi binolar, yo'llar, suv va daraxtlar o'yinchi atrofida bo'lak-bo'lak chiziladi.
// Ma'lumotni tools/city.py yasaydi (static/city/). Bino balandligi va bezagi taxminiy: OSM'da faqat chizmasi bor.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {U,NOISE,detail} from './mat.js';
import {scene,bake,dots,glow,sign,nightHooks,nightOnly,box,cyl} from './world.js';
const PI=Math.PI,HALF=5500,TILE=250,TN=44,CELL=50,CN=220,uNight={value:0};
export const LIMIT=5000,PLACES=[];
const HOUSE=0,FLATS=1,PUBLIC=2,FACTORY=3,SHOP=4,MOSQUE=5,CANOPY=6,RAIL=9,CANAL=10,RIVER=11,LINK=12;
let B=null,R=null,P=null,names=[],nodes=null,cells=null,cellAt=null,roadCell=null,tiles=null,group=new T.Group;scene.add(group);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// ---- materiallar: deraza, eshik, balkon va tom shader ichida chiziladi, shuning uchun har bir bino atigi bitta quti
const SIZE=`vSz=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vLc=position*vSz;vNm=normal;vI=aI;`;
function material(body,o={}){const m=new T.MeshStandardMaterial({roughness:.86,metalness:0,...o});m.onBeforeCompile=s=>{s.uniforms.uQ=U.uQ;s.uniforms.uNight=uNight;const V='flat varying vec3 vSz,vNm;varying vec3 vLc;flat varying vec4 vI;';
s.vertexShader='attribute vec4 aI;'+V+'\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+SIZE);
s.fragmentShader='uniform float uQ,uNight;'+V+NOISE+`float gGl=0.;vec2 gW=vec2(.01);vec3 gEm=vec3(0.);
float rc(vec2 p,vec2 c,vec2 h){vec2 d=abs(p-c)-h,w=gW;vec2 q=1.-smoothstep(-w*.5,w*.5,d);return q.x*q.y;}
vec3 pal(float r,vec3 a,vec3 b,vec3 c,vec3 d){return r<.25?a:r<.5?b:r<.75?c:d;}
`+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+body).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.12,gGl);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.55,gGl);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gEm;')};m.customProgramCacheKey=()=>'asti-city'+body.length;return m}
const WALL=material(`{
float k=vI.x,sd=vI.y,fl=max(1.,vI.z);vec3 c;bool top=vNm.y>.5;
if(top){float e=min(vSz.x*.5-abs(vLc.x),vSz.z*.5-abs(vLc.z));c=mix(vec3(.34,.33,.32),vec3(.5,.48,.45),vn(vLc.xz*.6+sd*90.))*mix(.8,1.1,vn(vLc.xz*.13+sd*30.));if(k==6.)c=vec3(.50,.55,.57);c=mix(c,vec3(.7,.68,.64),1.-smoothstep(.3,.36,e));}
else{bool side=abs(vNm.x)>.5;float L=side?vSz.z:vSz.x,x=(side?vLc.z*-vNm.x:vLc.x*vNm.z)+L*.5,y=vLc.y,H=vSz.y,sf=sd*61.+(side?3.:0.)+(vNm.x+vNm.z>0.?7.:0.);
gW=max(vec2(fwidth(x),fwidth(y)),vec2(.001));float bw=k==0.?3.1:k==1.?3.2:k==3.?5.5:k==4.?3.6:3.;float base=k==0.?.35:k==1.?.7:.5,fh=(H-base-(k==0.?.1:.5))/fl,n=max(1.,floor((L-.5)/bw)),b=(L-.5)/n,cx=(x-.25)/b,i=floor(cx),fy0=(y-base)/fh,j=floor(fy0);
vec2 q=vec2((cx-i-.5)*b,(fy0-j)*fh);bool in0=cx>0.&&cx<n&&j>=0.&&j<fl;float r=h21(vec2(i+sf*3.1,j+sf*7.7)),rb=h21(vec2(i+sf,sf*2.3)),r2=h21(vec2(sd*77.,3.));
float dist=max(fwidth(x),fwidth(y)),fine=1.-smoothstep(.04,.16,dist);
if(k==0.)c=r2<.2?vec3(.80,.76,.68):r2<.42?vec3(.72,.62,.48):r2<.6?vec3(.86,.85,.81):r2<.72?vec3(.66,.72,.74):r2<.86?vec3(.62,.45,.34):vec3(.78,.70,.55);
else if(k==1.)c=r2<.35?vec3(.76,.74,.70):r2<.6?vec3(.80,.72,.60):r2<.8?vec3(.63,.50,.42):vec3(.84,.83,.80);
else if(k==3.)c=pal(r2,vec3(.63,.62,.60),vec3(.70,.66,.58),vec3(.56,.44,.37),vec3(.62,.68,.72));
else if(k==4.)c=pal(r2,vec3(.84,.80,.72),vec3(.72,.70,.68),vec3(.78,.66,.52),vec3(.88,.87,.85));
else if(k==5.)c=vec3(.86,.80,.68);else if(k==6.)c=vec3(.72,.80,.82);else c=pal(r2,vec3(.86,.82,.72),vec3(.80,.72,.58),vec3(.76,.77,.77),vec3(.82,.66,.55));
bool brick=(k==0.||k==1.||k==3.)&&c.r>c.b*1.6;if(brick&&uQ>.5&&fine>0.){vec2 g=vec2(x/.26+step(.5,fract(y/.15))*.5,y/.075);vec2 f=fract(vec2(x/.26+mod(floor(y/.075),2.)*.5,y/.075));float mo=max(step(f.x,.06),step(f.y,.14));c*=mix(1.,mix(mix(.88,1.1,h21(floor(vec2(x/.26+mod(floor(y/.075),2.)*.5,y/.075)))),1.22,mo),fine*.7);}
if(k==1.&&!brick){float ln=max(1.-smoothstep(.02,.05,abs(q.y)),1.-smoothstep(.02,.05,abs(abs(q.x)-b*.5)));c*=1.-ln*.22*fine;}
c*=mix(.9,1.06,vn(vec2(x*.35,y*.3)+sf))*mix(.94,1.04,vn(vec2(x*3.,y*.7)+sf));
if(in0&&k!=6.){float w=0.,fr=0.,sh=0.;bool blind=(k==1.&&side&&L<17.)||(k==0.&&rb<.28)||(k==5.&&false);
bool stair=k==1.&&!side&&mod(i,4.)==2.,balc=k==1.&&!side&&(mod(i,4.)==0.||mod(i,4.)==1.)&&r2<.8&&j>0.;
bool shop=(k==4.)&&j==0.,gate=k==0.&&j==0.&&!blind&&rb>.86&&b>2.6;
if(shop){w=rc(q,vec2(0.,1.45),vec2(b*.5-.14,1.25));fr=rc(q,vec2(0.,1.45),vec2(b*.5-.06,1.33));float s2=h21(vec2(floor(i/2.)+sf,5.));vec3 sg=s2<.2?vec3(.75,.12,.1):s2<.4?vec3(.08,.3,.6):s2<.6?vec3(.06,.42,.25):s2<.8?vec3(.85,.55,.08):vec3(.2,.2,.24);float sn=rc(vec2(q.x,q.y),vec2(0.,fh-.42),vec2(b,.3));c=mix(c,sg,sn);
float tx=step(.35,vn(vec2(x*5.,sf)))*step(abs(q.y-fh+.42),.13)*sn*fine;c=mix(c,vec3(.95),tx);gEm+=uNight*sn*(sg*.9+tx*.7)*step(.3,s2+rb*.4);}
else if(gate){float g=rc(q,vec2(0.,1.25),vec2(1.25,1.25));vec3 gc=pal(r,vec3(.16,.30,.22),vec3(.35,.20,.12),vec3(.18,.28,.42),vec3(.22,.22,.24));gc*=.85+.3*step(.12,abs(fract(q.x/.62)-.5))*step(.1,abs(fract(q.y/1.2)-.5));c=mix(c,vec3(.8,.76,.7),rc(q,vec2(0.,1.3),vec2(1.42,1.42)));c=mix(c,gc,g);c=mix(c,vec3(.05),rc(q,vec2(0.,1.25),vec2(.025,1.25)));}
else if(!blind){vec2 h=k==3.?vec2(b*.42,.75):k==1.?(stair?vec2(.55,.62):vec2(mod(i,4.)==3.?.95:.72,.74)):k==2.?vec2(.82,.95):k==5.?vec2(.62,1.1):k==4.?vec2(1.05,.85):vec2(.68,.68);vec2 ct=vec2(0.,k==3.?fh*.62:k==5.?fh*.5:stair?fh*.95:fh*.5+.12);if(k==3.&&fl==1.&&rb>.8){ct=vec2(0.,1.7);h=vec2(1.7,1.7);}
h=min(h,vec2(b*.46,fh*.46));if(stair&&j==0.){ct=vec2(0.,1.15);h=vec2(.7,1.05);}
w=rc(q,ct,h);fr=rc(q,ct,h+.11);sh=rc(q,ct+vec2(0.,h.y*.72),vec2(h.x,h.y*.3));
if(k==5.){float ar=length(vec2(q.x/h.x,max(0.,q.y-ct.y-h.y*.35)/(h.y*.65)));w*=1.-smoothstep(.96,1.02,ar);fr*=1.-smoothstep(1.05,1.12,length(vec2(q.x/(h.x+.11),max(0.,q.y-ct.y-h.y*.35)/(h.y*.65+.11))));}
if(balc){float bh=rc(q,vec2(0.,.62),vec2(b*.5-.08,.55)),gz=step(.45,r);vec3 bc=pal(h21(vec2(r,sd)),vec3(.62,.70,.74),vec3(.74,.70,.62),vec3(.60,.42,.33),vec3(.72,.74,.70));float up=rc(q,vec2(0.,1.85),vec2(b*.5-.1,.68));c=mix(c,vec3(.10,.10,.11),up*(1.-gz));w=max(w*(1.-gz)*.0,up*gz);fr=max(fr*(1.-gz),up*gz);c=mix(c,bc*(.92+.12*step(.5,fract(q.x*4.))),bh);sh*=1.-gz;c*=1.-.35*rc(q,vec2(0.,.02),vec2(b*.5,.05));}}
if(stair&&j==0.)c=mix(c,vec3(.5,.5,.5),rc(q,vec2(0.,2.42),vec2(1.1,.09)));
vec3 fc=k==0.&&r2>.5?vec3(.42,.30,.2):vec3(.86,.86,.84);c=mix(c,fc,fr*.85);
if(w>0.){float mu=max(1.-smoothstep(.02,.045,abs(shop?mod(q.x+.9,1.8)-.9:q.x)),1.-smoothstep(.015,.04,abs(q.y-(k==1.?1.9:2.1))));vec3 gl=mix(vec3(.10,.13,.16),vec3(.2,.25,.29),r);float cur=step(.55,r)*smoothstep(.5,.46,abs(q.x)/b+.12*r);gl=mix(gl,vec3(.55,.52,.46)*(.85+.15*sin(q.x*50.)),cur*.45*fine);if(stair&&j==0.)gl=vec3(.24,.17,.12);c=mix(c,gl,w);gGl=w*(stair&&j==0.?.0:1.-cur*.5);c=mix(c,fc,w*mu*fine*.9);
float on=step(shop?.25:k==3.?.8:k==2.?.72:.52,h21(vec2(r*91.,sd*13.)))*w*(1.-mu*fine);vec3 wl=mix(vec3(1.,.68,.32),vec3(1.,.9,.72),h21(vec2(r*37.,2.)));if(shop)wl=vec3(1.,.93,.8);gEm+=uNight*on*wl*(shop?1.1:.85)*(.65+.35*vn(q*2.+r*9.));}
c*=1.-sh*.28*(1.-w*.3);}
if(k!=0.)c=mix(c,vec3(.66,.64,.6),smoothstep(H-.42,H-.38,y));
float pl=1.-smoothstep(base-.04,base+.02,y);c=mix(c,k==0.?c*.62:vec3(.42,.41,.40),pl*.8);c*=mix(.68,1.,smoothstep(0.,1.1,y+vn(vec2(x*1.6,sf))*.5));}
diffuseColor.rgb=c*c*mix(1.,.94,c.r);}`);
const ROOF=material(`{float r=vI.y,al=abs(vNm.z)>abs(vNm.x)?vLc.x:vLc.z;vec3 c=r<.46?vec3(.60,.59,.57):r<.62?vec3(.50,.36,.28):r<.74?vec3(.36,.46,.40):r<.84?vec3(.52,.22,.18):r<.92?vec3(.32,.42,.55):vec3(.70,.71,.72);
float gb=step(vNm.y,.15);float f=1.-smoothstep(.03,.14,fwidth(al));c*=1.+.16*sin(al*(r<.46?42.:21.))*f*(1.-gb);if(r<.46)c*=mix(1.,.8,step(.93,fract(al/1.1))*f);float g=vn(vec2(al*.5,vLc.y*2.)+r*70.);c*=mix(.72,1.12,g)*mix(.88,1.08,vn(vec2(al*4.,vLc.y*3.)+r*20.));
if(r>.46&&r<.62)c=mix(c,vec3(.42,.24,.14),smoothstep(.55,.8,g)*.7);if(gb>.5)c=mix(vec3(.50,.42,.33),vec3(.72,.68,.6),step(.5,r))*(.85+.2*step(.08,fract(vLc.z*4.)));if(vNm.y<-.1)c*=.35;diffuseColor.rgb=c*c;}`,{roughness:.72,side:T.DoubleSide});
// ---- andozalar (o'lchami 1 metr)
const unit=new T.BoxGeometry(1,1,1).translate(0,.5,0);{const i=[...unit.index.array];i.splice(18,6);unit.setIndex(i)}// tag yuzasi ko'rinmaydi
function roof(e){const a=[-.5,0,.5],b=[.5,0,.5],c=[.5,0,-.5],d=[-.5,0,-.5],l=[-.5+e,1,0],r=[.5-e,1,0],t=[a,b,r,a,r,l,c,d,l,c,l,r,b,c,r,d,a,l],g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(t.flat(),3));g.computeVertexNormals();return g}
const gable=roof(0),hip=roof(.3),dome=new T.SphereGeometry(.5,18,9,0,PI*2,0,PI/2),shaft=mergeGeometries([new T.CylinderGeometry(.34,.5,1,10).translate(0,.5,0).toNonIndexed(),new T.CylinderGeometry(.62,.62,.05,10).translate(0,.86,0).toNonIndexed(),new T.ConeGeometry(.42,.16,10).translate(0,1.08,0).toNonIndexed()]);
const paint=(g,...cs)=>{const n=g.attributes.position.count,a=new Float32Array(n*3),c=new T.Color;for(let i=0;i<n;i++){c.set(cs[Math.min(cs.length-1,cs.length*i/n|0)]);a.set([c.r,c.g,c.b],i*3)}g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');return g.index?g.toNonIndexed():g};
const blob=(r,d,x,y,z,sy,c)=>{const g=new T.IcosahedronGeometry(r,d),p=g.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),k=1+.17*Math.sin(X*4.1+x*9)*Math.cos(Z*3.7+Y*2.9+z);p.setXYZ(i,X*k,Y*k*sy,Z*k)}g.computeVertexNormals();return paint(g.translate(x,y,z),c)},trunk=(h,a,b,n)=>paint(new T.CylinderGeometry(a,b,h,n).translate(0,h/2,0),0x5d4a38);
const crown=(cy,gs,t)=>{const g=mergeGeometries(gs),p=g.attributes.position,n=g.attributes.normal,v=new T.Vector3,f=new T.Vector3;for(let i=0;i<p.count;i++){v.set(p.getX(i),(p.getY(i)-cy)*.8,p.getZ(i)).normalize();f.fromBufferAttribute(n,i);v.multiplyScalar(1.3).add(f).normalize();n.setXYZ(i,v.x,v.y,v.z)}return mergeGeometries([t,g])};
const TREE=[crown(3.9,[blob(1.35,1,0,4.7,0,.8,0x5a6f38),blob(1.1,1,1.05,3.9,.35,.8,0x4e6431),blob(1.05,1,-.9,4,-.55,.85,0x62743c),blob(1,1,-.25,3.7,1,.8,0x566a34),blob(.95,1,.3,3.6,-1.05,.8,0x4b6030)],trunk(3.6,.1,.19,6)),crown(3.9,[blob(1.5,0,.35,4.3,.2,.95,0x586d36),blob(1.3,0,-.75,3.9,-.3,.9,0x526833)],trunk(3,.1,.19,3))],POPLAR=[crown(6.6,[blob(.95,1,0,5,0,2.6,0x5b7038),blob(.75,1,.1,8,.05,3,0x64783e)],trunk(3,.1,.2,5)),crown(6.6,[blob(1.1,0,0,6.6,0,4.2,0x5c7139)],trunk(3,.1,.2,3))];
const LAMP=mergeGeometries([new T.CylinderGeometry(.06,.1,7.6,6).translate(0,3.8,0),new T.BoxGeometry(.09,.09,2.1).translate(0,7.6,1),new T.BoxGeometry(.26,.1,.6).translate(0,7.56,2)].map(g=>paint(g,0x4a4f55)));
const plain=new T.MeshLambertMaterial({color:0x3d9aa6}),pale=new T.MeshLambertMaterial({color:0xe5d8bb}),lampM=new T.MeshLambertMaterial({vertexColors:true}),leafM=detail(new T.MeshLambertMaterial({vertexColors:true}),'leaf');{const f=leafM.onBeforeCompile;leafM.onBeforeCompile=(s,r)=>{f(s,r);s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
if(uQ>.5&&vLP.y>2.4){vec3 gn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));float z=length(vViewPosition),fz=abs(dot(gn,vViewPosition/z)),n=vn(vLP.xy*8.+vLP.z*6.)*.6+vn(vLP.zy*15.+vLP.x*9.)*.4;if(n>.36+fz*.75+smoothstep(40.,130.,z))discard;}`)};leafM.customProgramCacheKey=()=>'asti-citytree'}
nightHooks.push(n=>uNight.value=+n);
// ---- yo'llar: bitta lenta ikki marta chiziladi (avval yo'lka va bordyur, keyin asfalt), chorrahalar o'zi ochiq chiqadi
function roadMat(edge){const m=new T.MeshLambertMaterial({color:0xffffff,polygonOffset:true,polygonOffsetFactor:edge?-1:-2,polygonOffsetUnits:edge?-8:-16,depthWrite:false});m.onBeforeCompile=s=>{s.uniforms.uQ=U.uQ;s.uniforms.uNight=uNight;const V='varying vec4 vR;varying float vK;varying vec2 vW;';
s.vertexShader='attribute vec4 aR;attribute vec3 aO;'+V+'\n'+s.vertexShader.replace('#include <begin_vertex>',`float ex=aO.z<.5?.25:aO.z<1.5?.5:aO.z<4.5?.55:aO.z<8.5?2.3:aO.z<9.5?.9:.7;${edge?'':'ex=0.;'}float hw=aR.z+ex;
vec3 transformed=position+vec3(aO.x,0.,aO.y)*hw;vR=vec4(aR.x*hw,aR.y,aR.z,aR.w);vK=aO.z;vW=transformed.xz;`);
s.fragmentShader='uniform float uQ,uNight;'+V+NOISE+`vec3 gEm=vec3(0.);float ln(float d,float w){float f=fwidth(d)*.8;return 1.-smoothstep(w-f*.5,w+f,abs(d));}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
{float u=vR.x,v=vR.y,hw=vR.z,L=vR.w,k=vK,au=abs(u);vec3 c;float n=fb(vW*.16),n2=vn(vW*3.1),fine=1.-smoothstep(.04,.2,fwidth(vW.x)+fwidth(vW.y));
${edge?`if(k>9.5)c=vec3(.40,.38,.33);else if(k>8.5)c=vec3(.21,.19,.17)*mix(.7,1.3,h21(floor(vW*9.)));else if(k>4.5){vec2 g=vW/vec2(.8,.4);g.x+=mod(floor(g.y),2.)*.5;vec2 f=fract(g);float mo=max(step(f.x,.04),step(f.y,.07));c=vec3(.40,.38,.355)*mix(1.,mix(mix(.86,1.1,h21(floor(g))),.72,mo),fine);float kb=1.-smoothstep(hw+.18,hw+.2,au);c=mix(c,vec3(.60,.59,.57),kb);}else c=vec3(.30,.265,.21);c*=mix(.78,1.12,n);`
:`if(k>9.5)c=vec3(.10,.19,.19);else if(k>8.5){float sl=step(.55,fract(v/.62))*step(au,1.3);c=vec3(.22,.20,.18)*mix(.7,1.3,h21(floor(vW*9.)));c=mix(c,vec3(.42,.40,.37),sl*fine);c=mix(c,vec3(.50,.48,.46),ln(au-.76,.045));}
else if(k<.5)c=vec3(.33,.30,.25);else{c=k<2.5?vec3(.21,.20,.185):vec3(.135,.137,.142);c*=mix(.74,1.16,n)*mix(.9,1.07,n2)*mix(1.,mix(.8,1.2,h21(floor(vW*22.))),fine);float wr=ln(abs(au-hw*.5)-.8,.35);c*=1.-wr*.08;if(k<2.5)c=mix(c,vec3(.30,.26,.20),smoothstep(.55,.75,n)*.6);
float md=smoothstep(7.,7.4,min(v,L-v));if(k>4.5&&md>0.){float one=step(.5,vI2);float d=one>.5?ln(u,.07)*step(.5,fract(v/8.)):(k>5.5?max(ln(u-.14,.06),ln(u+.14,.06)):ln(u,.07)*step(.45,fract(v/7.)));if(k>5.5&&one<.5&&hw>5.)d=max(d,ln(au-hw*.52,.06)*step(.5,fract(v/8.)));d=max(d,ln(au-hw+.3,.06));c=mix(c,vec3(.74,.73,.68),d*md*.85*mix(.6,1.,n2));}
if(k>4.5&&L>14.){float z=min(v,L-v);float zb=step(3.2,z)*step(z,6.2)*step(.5,fract(u/1.1+.25))*step(au,hw-.5);c=mix(c,vec3(.74,.73,.70),zb*step(.5,vZ)*.85);}}`}
if(uNight>.5&&k>4.5&&k<8.5){float g=(fract((v-18.)/36.+.5)-.5)*36.;gEm=vec3(1.,.68,.34)*c*1.5*exp(-g*g*.012-u*u*.012);}
diffuseColor.rgb=c;}`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gEm;');
s.vertexShader=s.vertexShader.replace('varying float vK;','varying float vK;flat varying float vI2;flat varying float vZ;attribute float aF;').replace('vK=aO.z;','vK=aO.z;vI2=mod(aF,2.);vZ=step(1.5,aF);');s.fragmentShader=s.fragmentShader.replace('varying float vK;','varying float vK;flat varying float vI2;flat varying float vZ;')};m.customProgramCacheKey=()=>'asti-road'+edge;return m}
const EDGE=roadMat(1),ASPH=roadMat(0);
const water=new T.MeshStandardMaterial({color:0x24474c,roughness:.08,metalness:.35,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4});water.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.vertexShader='varying vec2 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position.xz;');s.fragmentShader='uniform float uT;varying vec2 vW;'+NOISE+'\n'+s.fragmentShader.replace('#include <normal_fragment_maps>','normal=normalize(normal+(vec3(vn(vW*.9+uT*.5),0.,vn(vW*.8-uT*.4+9.))-vec3(.5,0.,.5))*.16);')};
// ---- yer: rangi OSM'dagi park, dala va mahallalardan olingan
const ground=new T.Mesh(new T.PlaneGeometry(HALF*2,HALF*2,88,88),detail(new T.MeshLambertMaterial({color:0x8d8468}),'ground'));ground.rotation.x=-PI/2;ground.position.y=-.055;ground.receiveShadow=true;ground.renderOrder=-.9;group.add(ground);
{const m=ground.material,f=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{f(s,r);s.fragmentShader=s.fragmentShader.replace('#include <alphamap_fragment>',`#include <alphamap_fragment>
if(uQ>.5){vec2 q=vWP.xz;vec3 c=diffuseColor.rgb;float a=fb(q*.09+4.),b=vn(q*1.7),h=vn(q*9.),gr=smoothstep(.47,.62,a*.7+b*.3)*mix(.55,1.,h);c=mix(c,vec3(.115,.15,.05)*mix(.7,1.35,h),gr*.8);c*=mix(.86,1.1,h)*mix(1.,.8,step(.93,h21(floor(q*14.))));diffuseColor.rgb=c;}`)};m.customProgramCacheKey=()=>'asti-yer'}
const outer=new T.Mesh(new T.PlaneGeometry(HALF*2+4000,HALF*2+4000,40,40),new T.MeshLambertMaterial({color:0x7c7f55}));outer.rotation.x=-PI/2;outer.position.y=-.5;outer.renderOrder=-.95;group.add(outer);

export async function loadCity(){
const[buf,js]=await Promise.all([fetch('city/shahar.bin').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}),fetch('city/shahar.json').then(r=>r.json())]);
new T.TextureLoader().load('city/yer.webp',t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;ground.material.map=t;ground.material.color.set(0xffffff);ground.material.needsUpdate=true});
const h=new Uint32Array(buf,0,6),[,n,m,pts,tn]=h;let o=24;const u16=k=>{const a=new Uint16Array(buf,o,k);o+=k*2;return a},u8=k=>{const a=new Uint8Array(buf,o,k);o+=k;return a};
const f=(a,k,s=0)=>Float32Array.from(a,v=>v*k-s);
B={n,x:f(u16(n),.2,HALF),z:f(u16(n),.2,HALF),w:f(u16(n),.05),d:f(u16(n),.05),a:f(u16(n),1e-4)};const rn=u16(m),rc=u16(m),xy=new Int16Array(buf,o,pts*2);o+=pts*4;const tx=u16(tn),tz=u16(tn);
Object.assign(B,{h:f(u8(n),.25),k:u8(n),s:u8(n),f:u8(n)});B.c=B.a.map(Math.cos);B.e=B.a.map(Math.sin);
const flag=u8(m),half=u8(m);P={n:tn,x:f(tx,.2,HALF),z:f(tz,.2,HALF),k:u8(tn),a:f(u8(tn),.025)};names=js.nomlar;for(const p of js.joylar)PLACES.push({t:p[0],g:p[1],c:[p[2],p[3]],road:[p[4],p[5]],yaw:p[6],w:p[7],at:[p[4]+Math.sin(p[6])*(p[7]+1.9),p[5]+Math.cos(p[6])*(p[7]+1.9)],go:[p[4]+Math.sin(p[6])*(p[7]-.8),p[5]+Math.cos(p[6])*(p[7]-.8)]});
// yo'llar va ular ustida yuradigan grafik
R=[];let q=0;const key=(x,z)=>x*65536+z,ids=new Map;nodes=[];const node=(x,z)=>{const k=key(x,z);let i=ids.get(k);if(i==null){ids.set(k,i=nodes.length);nodes.push({x:x*.2,z:z*.2,e:[]})}return i};
for(let i=0;i<m;i++){const c=rc[i],p=new Float32Array(c*2),s=new Float32Array(c);for(let j=0;j<c;j++){p[j*2]=xy[(q+j)*2]*.2;p[j*2+1]=xy[(q+j)*2+1]*.2;if(j)s[j]=s[j-1]+Math.hypot(p[j*2]-p[j*2-2],p[j*2+1]-p[j*2-1])}
const r={i,k:flag[i]&15,one:flag[i]>>4,n:names[rn[i]],p,s,L:s[c-1],w:half[i]*.1,a:-1,b:-1};if(r.k<=8||r.k==LINK){r.a=node(xy[q*2],xy[q*2+1]);r.b=node(xy[(q+c-1)*2],xy[(q+c-1)*2+1]);nodes[r.a].e.push(r);if(r.b!=r.a)nodes[r.b].e.push(r)}R.push(r);q+=c}
// to'qnashuv katagi: 50 metrlik katakda qaysi binolar bor
const cr=(x,z,rx,rz,fn)=>{const a=clamp((x-rx+HALF)/CELL|0,0,CN-1),b=clamp((x+rx+HALF)/CELL|0,0,CN-1),c=clamp((z-rz+HALF)/CELL|0,0,CN-1),d=clamp((z+rz+HALF)/CELL|0,0,CN-1);for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)fn(j*CN+i)};
cellAt=new Uint32Array(CN*CN+1);const each=fn=>{for(let i=0;i<n;i++){const c=Math.abs(B.c[i]),e=Math.abs(B.e[i]);cr(B.x[i],B.z[i],B.w[i]*c+B.d[i]*e+1.2,B.w[i]*e+B.d[i]*c+1.2,k=>fn(k,i))}};
each(k=>cellAt[k+1]++);for(let i=0;i<CN*CN;i++)cellAt[i+1]+=cellAt[i];cells=new Uint32Array(cellAt[CN*CN]);const at=cellAt.slice();each((k,i)=>cells[at[k]++]=i);
roadCell=new Map;for(const r of R)for(let j=1;j<r.s.length;j++){const a=r.p[j*2-2],b=r.p[j*2-1],c=r.p[j*2],d=r.p[j*2+1];cr((a+c)/2,(b+d)/2,Math.abs(a-c)/2+2,Math.abs(b-d)/2+2,k=>{let l=roadCell.get(k);if(!l)roadCell.set(k,l=[]);l.push(r,j)})}
// chizish bo'laklari
tiles=Array.from({length:TN*TN},()=>({b:[],p:[],r:[],s:[]}));const ti=(x,z)=>tiles[clamp((z+HALF)/TILE|0,0,TN-1)*TN+clamp((x+HALF)/TILE|0,0,TN-1)];for(let i=0;i<n;i++)ti(B.x[i],B.z[i]).b.push(i);for(let i=0;i<tn;i++)ti(P.x[i],P.z[i]).p.push(i);for(const p of PLACES)ti(...p.at).s.push(p);
for(const r of R)if(r.k!=LINK){let t=null,from=0;const c=r.s.length;for(let j=1;j<c;j++){const q=ti((r.p[j*2-2]+r.p[j*2])/2,(r.p[j*2-1]+r.p[j*2+1])/2);if(q!=t){if(t)t.r.push([r,from,j-1]);t=q;from=j-1}}t.r.push([r,from,c-1])}
const wg=[];for(const s of js.suv){const v=[];for(let i=0;i<s.length;i+=2)v.push(new T.Vector2(s[i],-s[i+1]));const g=new T.ShapeGeometry(new T.Shape(v));g.rotateX(-PI/2);wg.push(g)}if(wg.length){const w=new T.Mesh(mergeGeometries(wg),water);w.position.y=-.04;w.receiveShadow=true;w.renderOrder=-.5;group.add(w)}
city.ready=true}

// ---- bo'lak yasash
const M4=new T.Matrix4,col=new T.Color,EM=M4.elements,mat=(a,i,x,y,z,c,s,w,h,d)=>{EM[0]=c*w;EM[1]=0;EM[2]=s*w;EM[4]=0;EM[5]=h;EM[6]=0;EM[8]=-s*d;EM[9]=0;EM[10]=c*d;EM[12]=x;EM[13]=y;EM[14]=z;EM[3]=EM[7]=EM[11]=0;EM[15]=1;a.set(EM,i*16)};
function instances(g,m,n,info){if(!n)return null;const q=info?g.clone():g;if(info)q.setAttribute('aI',new T.InstancedBufferAttribute(new Float32Array(n*4),4));const o=new T.InstancedMesh(q,m,n);o.own=!!info;o.receiveShadow=true;return o}
function ribbon(list){const V=[],O=[],K=[],F=[],I=[];for(const[r,a,b]of list){const c=r.s.length,p=r.p,L=r.L,nx=[],nz=[];
const nrm=j=>{const i=clamp(j,1,c-1),dx=p[i*2]-p[i*2-2],dz=p[i*2+1]-p[i*2-1],l=Math.hypot(dx,dz)||1;return[-dz/l,dx/l]};
const zebra=e=>nodes[e]?.e.length>2?2:0,fl=r.one+(r.a>=0&&r.k>4&&r.k<8&&(zebra(r.a)||zebra(r.b))?2:0);
const vert=(x,z,ox,oz,u,v)=>{V.push(x,0,z);O.push(ox,oz,r.k);K.push(u,v,r.w,L);F.push(fl);return V.length/3-1};
let pl,pr;for(let j=a;j<=b;j++){const[ax,az]=nrm(j),[bx,bz]=nrm(j+1);let x=ax+bx,z=az+bz;const l=Math.hypot(x,z)||1;x/=l;z/=l;const k=1/Math.max(.5,x*ax+z*az);x*=k;z*=k;const X=p[j*2],Z=p[j*2+1],l0=vert(X,Z,-x,-z,-1,r.s[j]),r0=vert(X,Z,x,z,1,r.s[j]);if(j>a)I.push(pl,pr,l0,pr,r0,l0);pl=l0;pr=r0}
for(const[j,e]of[[0,-1],[c-1,1]])if(j==(e<0?a:b)){const[x,z]=nrm(e<0?1:c-1),X=p[j*2],Z=p[j*2+1],m=vert(X,Z,0,0,0,r.s[j]);let q=-1;for(let i=0;i<=5;i++){const t=i/5*PI,s=Math.cos(t),w=Math.sin(t)*e,ox=x*s+z*w,oz=z*s-x*w,g=vert(X,Z,ox,oz,s,r.s[j]);if(q>=0)e>0?I.push(m,g,q):I.push(m,q,g);q=g}}}
const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(V,3));const N=new Float32Array(V.length);for(let i=1;i<N.length;i+=3)N[i]=1;g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('aO',new T.Float32BufferAttribute(O,3));g.setAttribute('aR',new T.Float32BufferAttribute(K,4));g.setAttribute('aF',new T.Float32BufferAttribute(F,1));g.setIndex(I);g.computeBoundingSphere();g.boundingSphere.radius+=14;return g}
const RANK=[2,3,4,4.1,5,6,7,8,9,1,0,0];
function make(t,level){const g=new T.Group;t.g=g;t.trees=[];
if(t.b.length){const L=t.b,isPitch=i=>B.k[i]==HOUSE,G=L.filter(i=>isPitch(i)&&B.s[i]%5<3),H=L.filter(i=>isPitch(i)&&B.s[i]%5>2),Q=L.filter(i=>B.k[i]==FLATS&&B.w[i]>9),D=L.filter(i=>B.k[i]==MOSQUE&&B.d[i]>3.5);
const bx=instances(unit,WALL,L.length+Q.length,1),A=bx.geometry.attributes.aI.array,m=bx.instanceMatrix.array;L.forEach((i,j)=>{mat(m,j,B.x[i],-.09,B.z[i],B.c[i],B.e[i],B.w[i]*2,B.h[i]+.09,B.d[i]*2);A.set([B.k[i],B.s[i]/255,B.f[i],0],j*4)});
Q.forEach((i,j)=>{j+=L.length;mat(m,j,B.x[i]+B.c[i]*B.w[i]*.5,B.h[i]-.1,B.z[i]+B.e[i]*B.w[i]*.5,B.c[i],B.e[i],3,2.4,3);A.set([CANOPY,.5,1,0],j*4)});bx.castShadow=true;g.add(bx);
for(const[l,geo]of[[G,gable],[H,hip]])if(l.length){const o=instances(geo,ROOF,l.length,1),A=o.geometry.attributes.aI.array,m=o.instanceMatrix.array;l.forEach((i,j)=>{const s=B.s[i];mat(m,j,B.x[i],B.h[i]-.12,B.z[i],B.c[i],B.e[i],B.w[i]*2+.7,.5+B.d[i]*(.4+(s&3)*.06),B.d[i]*2+.9);A.set([0,(s*7%256)/255,0,0],j*4)});o.castShadow=true;g.add(o)}
if(D.length){const o=instances(dome,plain,D.length),q=instances(shaft,pale,D.length);D.forEach((i,j)=>{const r=Math.min(B.d[i],14)*.8;mat(o.instanceMatrix.array,j,B.x[i],B.h[i],B.z[i],1,0,r,r*1.15,r);const w=B.w[i]-1,d=B.d[i]-1;mat(q.instanceMatrix.array,j,B.x[i]+B.c[i]*w-B.e[i]*d,0,B.z[i]+B.e[i]*w+B.c[i]*d,1,0,2.2,B.h[i]+9,2.2)});o.castShadow=q.castShadow=true;g.add(o,q)}}
if(t.r.length){const q=ribbon([...t.r].sort((a,b)=>RANK[a[0].k]-RANK[b[0].k])),e=new T.Mesh(q,EDGE),a=new T.Mesh(q,ASPH);e.position.y=-.03;a.position.y=-.02;e.renderOrder=-.4;a.renderOrder=-.3;e.receiveShadow=a.receiveShadow=true;e.own=1;g.add(e,a)}
const S=level?1:2,tr=t.p.filter((i,j)=>P.k[i]<2&&j%S==0),po=t.p.filter((i,j)=>P.k[i]==2&&j%S==0),la=t.p.filter(i=>P.k[i]==3);
for(const[l,geo]of[[tr,TREE],[po,POPLAR]])if(l.length){const o=instances(geo[1],leafM,l.length);o.geos=geo;l.forEach((i,j)=>{const r=(i*2654435761>>>0)/4294967296,s=(P.k[i]==1?1.05:.78)+r*.5,a=r*39;mat(o.instanceMatrix.array,j,P.x[i],-.1,P.z[i],Math.cos(a),Math.sin(a),s,s*(1+(r*7%1)*.3),s);o.setColorAt(j,col.setRGB(.82+(r*13%1)*.5,.86+(r*5%1)*.28,.7+(r*3%1)*.4))});g.add(o);t.trees.push(o)}
if(la.length){const o=instances(LAMP,lampM,la.length),X=[],C=[];la.forEach((i,j)=>{const a=P.a[i];mat(o.instanceMatrix.array,j,P.x[i],-.1,P.z[i],Math.cos(a),-Math.sin(a),1,1,1);X.push(P.x[i]+Math.sin(a)*2,7.35,P.z[i]+Math.cos(a)*2);C.push(1,.74,.42)});g.add(o);const d=dots(X,C,3.4,g);d.visible=!!uNight.value;t.dots=d}
g.children.forEach(o=>o.isInstancedMesh&&o.computeBoundingSphere());group.add(g)}
const boards=new Map;function board(p){const g=new T.Group;g.position.set(p.at[0],0,p.at[1]);g.rotation.y=p.yaw+PI;const w=clamp(p.t.length*.21+.8,3,8.5);for(const s of[-1,1])cyl(.05,.06,3.1,0x4a5058,s*(w/2-.3),1.55,0,g,6);box(w+.16,1.06,.08,0xe9ebec,0,2.9,0,g);bake(g);const c={Masjid:'#1f7f93',Shifoxona:'#b8322f','Ta’lim':'#1f5fae',Bozor:'#b86a12',Savdo:'#b86a12','Bog‘':'#2a7d4a',Vokzal:'#41506a',Bekat:'#41506a',Zavod:'#59606a'}[p.g]??'#5a4a86';for(const s of[0,1])sign(p.t,w,.9,0,2.9,s?-.05:.05,c,'#fff',s?PI:0,g);group.add(g);return g}
const free=o=>{o.traverse(m=>{if(m.material?.map&&m.geometry?.type=='PlaneGeometry'){m.material.map.dispose();m.material.dispose()}if(m.isInstancedMesh){if(m.own)m.geometry.dispose();m.dispose()}else if(m.geometry)m.geometry.dispose()});o.removeFromParent()};
function drop(t){if(t.dots){nightOnly.splice(nightOnly.indexOf(t.dots),1);t.dots.material.dispose();t.dots=null}free(t.g);t.g=null}
const live=new Set;let lastLevel=-1;
export const city={ready:false,group,get R(){return R},get nodes(){return nodes},live,view:l=>[380,560,900][l],
tick(p,level,cam,all){if(!city.ready)return;const far=city.view(level)*(uNight.value?.8:1);if(level!=lastLevel){lastLevel=level;for(const t of live)drop(t);live.clear()}
const c=Math.ceil(far/TILE),I=(p.x+HALF)/TILE|0,J=(p.z+HALF)/TILE|0,want=[];for(let j=J-c;j<=J+c;j++)for(let i=I-c;i<=I+c;i++){if(i<0||j<0||i>=TN||j>=TN)continue;const x=i*TILE-HALF,z=j*TILE-HALF,d=Math.hypot(Math.max(x-p.x,0,p.x-x-TILE),Math.max(z-p.z,0,p.z-z-TILE)),t=tiles[j*TN+i];t.d=d;if(d<far&&!t.g)want.push(t)}
want.sort((a,b)=>a.d-b.d);const t0=performance.now();for(const t of want){if(!all&&performance.now()-t0>4&&t.d>60)break;make(t,level);live.add(t)}
for(const t of live){if(t.d==null||tdist(t,p)>far+160){drop(t);live.delete(t);continue}const near=t.dd<(level>1?120:level?30:-1);for(const o of t.trees)o.geometry=o.geos[near?0:1];for(const o of t.g.children)if(o.isInstancedMesh&&o.material!=lampM)o.castShadow=t.dd<70;
for(const q of t.s){const d=Math.hypot(q.at[0]-p.x,q.at[1]-p.z);if(d<260&&!boards.has(q))boards.set(q,board(q))}}
for(const[q,g]of boards)if(Math.hypot(q.at[0]-p.x,q.at[1]-p.z)>320){free(g);boards.delete(q)}},
// doirani binolardan itarib chiqaradi
push(o,r){let hit=0;const d0=Math.hypot(o.x,o.z);if(d0>LIMIT){o.x*=LIMIT/d0;o.z*=LIMIT/d0;hit=1}if(!cells)return hit;const c=clamp((o.z+HALF)/CELL|0,0,CN-1)*CN+clamp((o.x+HALF)/CELL|0,0,CN-1);for(let q=cellAt[c];q<cellAt[c+1];q++){const i=cells[q],dx=o.x-B.x[i],dz=o.z-B.z[i],C=B.c[i],S=B.e[i],u=dx*C+dz*S,v=-dx*S+dz*C,w=B.w[i],d=B.d[i],cu=clamp(u,-w,w),cv=clamp(v,-d,d);let a=u-cu,b=v-cv;const l=a*a+b*b;if(l>=r*r)continue;hit=1;let nu=u,nv=v;if(l>1e-6){const k=r/Math.sqrt(l);nu=cu+a*k;nv=cv+b*k}else if(w-Math.abs(u)<d-Math.abs(v))nu=(u<0?-1:1)*(w+r);else nv=(v<0?-1:1)*(d+r);o.x=B.x[i]+nu*C-nv*S;o.z=B.z[i]+nu*S+nv*C}return hit},
solid(x,y,z){if(!cells)return false;const c=clamp((z+HALF)/CELL|0,0,CN-1)*CN+clamp((x+HALF)/CELL|0,0,CN-1);for(let q=cellAt[c];q<cellAt[c+1];q++){const i=cells[q];if(y>B.h[i]+(B.k[i]==HOUSE?1.2:.1))continue;const dx=x-B.x[i],dz=z-B.z[i];if(Math.abs(dx*B.c[i]+dz*B.e[i])<B.w[i]+.25&&Math.abs(-dx*B.e[i]+dz*B.c[i])<B.d[i]+.25)return true}return false},
// eng yaqin yo'l: {r,s,x,z,d,dx,dz}
road(x,z,ok=r=>r.k<=8,far=1){if(!roadCell)return null;let best=null,bd=1e9;const I=(x+HALF)/CELL|0,J=(z+HALF)/CELL|0;for(let j=J-far;j<=J+far;j++)for(let i=I-far;i<=I+far;i++){const l=roadCell.get(j*CN+i);if(l)for(let q=0;q<l.length;q+=2){const r=l[q],k=l[q+1];if(!ok(r))continue;const p=r.p,ax=p[k*2-2],az=p[k*2-1],dx=p[k*2]-ax,dz=p[k*2+1]-az,L=dx*dx+dz*dz||1,t=clamp(((x-ax)*dx+(z-az)*dz)/L,0,1),X=ax+dx*t,Z=az+dz*t,d=Math.hypot(x-X,z-Z);if(d<bd){bd=d;const n=Math.sqrt(L);best={r,s:r.s[k-1]+n*t,x:X,z:Z,d,dx:dx/n,dz:dz/n}}}}return best},
point(r,s){const S=r.s;let j=1;while(j<S.length-1&&S[j]<s)j++;const a=(s-S[j-1])/((S[j]-S[j-1])||1),p=r.p,dx=p[j*2]-p[j*2-2],dz=p[j*2+1]-p[j*2-1],l=Math.hypot(dx,dz)||1;return[p[j*2-2]+dx*a,p[j*2-1]+dz*a,dx/l,dz/l]},
street(x,z){const q=city.road(x,z,r=>r.k<=8&&r.n);return q&&q.d<q.r.w+16?q.r.n:''},
// tasodifiy yo'l nuqtasi, o'yinchidan a..b metr narida
random(p,a,b,ok){for(let i=0;i<14;i++){const t=Math.random()*PI*2,d=a+Math.random()*(b-a),q=city.road(p.x+Math.sin(t)*d,p.z+Math.cos(t)*d,ok);if(q&&q.r.L>8)return q}return null},
// piyodalar uchun: yo'lka chetidagi nuqta
walk(p,a=8,b=75){const q=city.random(p,a,b,r=>r.k>2&&r.k<8);if(!q)return null;const s=Math.random()<.5?-1:1,o=q.r.w+(q.r.k>4?1.3:-.5);return{r:q.r,side:s,x:q.x-q.dz*s*o,z:q.z+q.dx*s*o}},
along(w){const s=Math.random()*w.r.L,[x,z,dx,dz]=city.point(w.r,s),o=w.r.w+(w.r.k>4?1.3:-.5);return[x-dz*w.side*o,z+dx*w.side*o]},
// A*: yo'llar bo'ylab eng qisqa yo'l. Natija: [[x,z],...]
route(from,to){if(!nodes)return null;const ok=r=>(r.k>0&&r.k<=8)||r.k==LINK,s=city.road(...from,ok,4),e=city.road(...to,ok,4);if(!s||!e)return null;if(s.r==e.r)return[from,[s.x,s.z],[e.x,e.z],to];
const cost=r=>r.L*(r.k==1?2.4:r.k==2||r.k==3?1.6:r.k==4?1.25:r.k==5?1.08:1)*(r.w<2?1.5:1),G=new Map,came=new Map,H=[],up=(f,n)=>{H.push([f,n]);let i=H.length-1;while(i){const p=i-1>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p}},pop=()=>{const t=H[0],l=H.pop();if(H.length){H[0]=l;let i=0;for(;;){let c=i*2+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[i][0]<=H[c][0])break;[H[i],H[c]]=[H[c],H[i]];i=c}}return t};
const h=n=>Math.hypot(nodes[n].x-e.x,nodes[n].z-e.z),put=(n,g,p)=>{if(g<(G.get(n)??1e9)){G.set(n,g);came.set(n,p);up(g+h(n),n)}},goal=new Map([[e.r.a,e.s]]);if(!e.r.one)goal.set(e.r.b,Math.min(goal.get(e.r.b)??1e9,e.r.L-e.s));
put(s.r.b,s.r.L-s.s,null);if(!s.r.one)put(s.r.a,s.s,null);let end=null,best=1e9;const done=new Set;while(H.length){const[f,n]=pop();if(f>=best)break;if(done.has(n))continue;done.add(n);const g=G.get(n);if(goal.has(n)&&g+goal.get(n)<best){best=g+goal.get(n);end=n}for(const r of nodes[n].e){if(!ok(r))continue;const back=r.one&&r.b==n&&r.a!=n;put(r.a==n?r.b:r.a,g+cost(r)*(back?5:1),[n,r])}}
if(end==null)return null;const out=[];let n=end;const cut=(r,a,b)=>{const L=[city.point(r,a).slice(0,2)];if(a<b){for(let j=0;j<r.s.length;j++)if(r.s[j]>a&&r.s[j]<b)L.push([r.p[j*2],r.p[j*2+1]])}else for(let j=r.s.length;j--;)if(r.s[j]<a&&r.s[j]>b)L.push([r.p[j*2],r.p[j*2+1]]);L.push(city.point(r,b).slice(0,2));return L};
const parts=[cut(e.r,end==e.r.a?0:e.r.L,e.s)];for(let c;(c=came.get(n));n=c[0])parts.push(cut(c[1],c[1].a==c[0]?0:c[1].L,c[1].a==c[0]?c[1].L:0));parts.push(cut(s.r,s.s,n==s.r.b?s.r.L:0));for(const q of parts.reverse())out.push(...q);return[from,...out,to]},
// mini-xaritaga chizish
draw(g,x,z,rad,k){if(!cells)return;const a=clamp((x-rad+HALF)/CELL|0,0,CN-1),b=clamp((x+rad+HALF)/CELL|0,0,CN-1),c=clamp((z-rad+HALF)/CELL|0,0,CN-1),d=clamp((z+rad+HALF)/CELL|0,0,CN-1),rs=new Set;g.lineCap='round';for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){const l=roadCell.get(j*CN+i);if(l)for(let q=0;q<l.length;q+=2)rs.add(l[q])}
for(const r of[...rs].sort((a,b)=>RANK[a.k]-RANK[b.k])){if(r.k==LINK)continue;g.strokeStyle=r.k>9?'#4d86a8':r.k==9?'#33363c':r.k>5?'#6d6a5c':'#5a5c60';g.lineWidth=Math.max(r.w*2,2/k);g.beginPath();for(let j=0;j<r.s.length;j++)g.lineTo(r.p[j*2],r.p[j*2+1]);g.stroke()}
const seen=new Set;for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)for(let q=cellAt[j*CN+i];q<cellAt[j*CN+i+1];q++)seen.add(cells[q]);for(const i of seen){const C=B.c[i],S=B.e[i],w=B.w[i],d=B.d[i],X=B.x[i],Z=B.z[i];g.fillStyle=B.k[i]==HOUSE?'#d9cdb2':'#f1ead6';g.beginPath();g.moveTo(X+C*w-S*d,Z+S*w+C*d);g.lineTo(X-C*w-S*d,Z-S*w+C*d);g.lineTo(X-C*w+S*d,Z-S*w-C*d);g.lineTo(X+C*w+S*d,Z+S*w-C*d);g.fill()}}};
const tdist=(t,p)=>{if(t.cx==null){const i=tiles.indexOf(t);t.cx=(i%TN)*TILE-HALF;t.cz=(i/TN|0)*TILE-HALF}return t.dd=Math.hypot(Math.max(t.cx-p.x,0,p.x-t.cx-TILE),Math.max(t.cz-p.z,0,p.z-t.cz-TILE))};
// ---- shahar qatnovi: mashinalar yo'l grafigi bo'ylab o'ng tomondan yuradi, chorrahada buriladi
export function traffic(body){const list=[],KINDS=[['nexia',0xf4f5f3],['matiz',0xe7d9a8],['nexia',0x20252c],['damas',0xf4f5f3],['nexia',0xf2c21b,{taxi:1}],['matiz',0xc92a2a],['nexia',0x8b8f94],['damas',0x9fc3d8],['nexia',0x7b1f26],['matiz',0x3a78b5],['nexia',0xe9ebec],['nexia',0x2d4a6b]];
const ok=r=>r.k>2&&r.k<=8,seat=c=>{const r=c.r,s=c.dir>0?c.s:r.L-c.s,[x,z,dx,dz]=city.point(r,clamp(s,0,r.L)),d=c.dir,o=r.one?r.w*c.side:Math.min(r.w*.5,2.6);return[x-dz*d*o,z+dx*d*o,Math.atan2(dx*d,dz*d)]};
return{list,tick(dt,p,on,count,others,night){if(!city.ready)return;while(list.length<count){const q=KINDS[list.length%KINDS.length],[g,h]=body(...q);g.traverse(m=>{if(nightOnly.includes(m))m.visible=night});g.visible=false;list.push({k:q[0],c:q[1],g,h,x:0,z:9e3,yaw:0,v:0,r:null,max:9})}
list.forEach((c,n)=>{if(!on||n>=count){c.g.visible=false;c.r=null;c.z=9e3;return}
if(!c.r||Math.hypot(c.x-p.x,c.z-p.z)>290){const q=city.random(p,c.r===null?60:150,250,r=>ok(r)&&(r.k>4||Math.random()<.3));if(!q)return;c.r=q.r;c.dir=q.r.one||Math.random()<.5?1:-1;c.s=c.dir>0?q.s:q.r.L-q.s;c.side=Math.random()<.5?.45:-.45;const[x,z,y]=seat(c);if(Math.hypot(x-p.x,z-p.z)<45){c.r=undefined;return}c.x=x;c.z=z;c.yaw=y;c.v=6}
let go=c.r.k>6?15:c.r.k>4?12:6.5;const left=c.r.L-c.s;if(left<14)go=Math.min(go,5+left*.3);const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);for(const o of others)if(o!=c&&o.g?.visible!==false){const dx=o.x-c.x,dz=o.z-c.z,a=dx*fx+dz*fz;if(a>0&&a<6+c.v*.9&&Math.abs(dx*fz-dz*fx)<1.9){const same=o.r?Math.cos(o.yaw-c.yaw)>-.3||o.i<n:true;if(same)go=a<5.5?0:Math.min(go,Math.max(0,(o.v??0)*.8))}}c.i=n;
c.wait=go==0?(c.wait??0)+dt:0;if(c.wait>3.5&&!c.r.one){c.dir=-c.dir;c.s=c.r.L-c.s;c.wait=0}if(c.wait>9&&Math.hypot(c.x-p.x,c.z-p.z)>40){c.r=undefined;c.wait=0;return}
c.v+=clamp(go-c.v,-14*dt,4*dt);c.s+=c.v*dt;let g=0;while(c.s>=c.r.L&&g++<6){const r=c.r,n=c.dir>0?r.b:r.a,E=nodes[n].e.filter(e=>ok(e)&&e!=r&&!(e.one&&e.a!=n));c.s-=r.L;if(!E.length){const back=nodes[n].e.find(e=>e==r);if(r.one||!back){c.r=undefined;return}c.dir=-c.dir;continue}
const[,,ax,az]=city.point(r,c.dir>0?r.L:0);const score=E.map(e=>{const[,,bx,bz]=city.point(e,e.a==n?0:e.L),s=e.a==n?1:-1,f=(ax*bx+az*bz)*c.dir*s;return Math.max(.02,f+.45)*(e.k>4?2.4:1)});let t=Math.random()*score.reduce((a,b)=>a+b),i=0;while((t-=score[i])>0&&i<E.length-1)i++;c.r=E[i];c.dir=E[i].a==n?1:-1}
const[x,z,y]=seat(c),k=1-Math.exp(-dt*7);c.x+=(x-c.x)*k;c.z+=(z-c.z)*k;const e=Math.atan2(Math.sin(y-c.yaw),Math.cos(y-c.yaw));c.yaw+=e*(1-Math.exp(-dt*5));c.g.visible=true;c.g.position.set(c.x,0,c.z);c.g.rotation.y=c.yaw-PI/2})}}}
