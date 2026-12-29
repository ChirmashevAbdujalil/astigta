// Binolar ko'rinishi: devor, deraza, balkon, darvoza, peshtaxta va tomlar. Bino — bitta quti: deraza chuqurligi, xona ichi va pardalar shader ichida
// nur bo'ylab hisoblanadi. Balkon, karniz, konditsioner, gaz quvuri kabi bo'rtib turgan qismlar esa alohida qutichalar (qismlar, mayda).
import * as T from 'three';
import {darvoza} from './darvoza.js';
import {U,NOISE} from './mat.js';
export const HOUSE=0,FLATS=1,PUBLIC=2,FACTORY=3,SHOP=4,MOSQUE=5,CANOPY=6,BALCONY=7,COOLER=8,PLAIN=9,CORNICE=10;
export const uNight={value:0};
// do'kon peshlavhalari: qaysi oynaga qaysi biri tushishi shader va JS da bir xil hisoblanadi (peshlavha())
export const PESHLAVHA=['OZIQ-OVQAT','DORIXONA','SARTAROSHXONA','GO‘ZALLIK SALONI','MILLIY TAOMLAR','QURILISH MOLLARI','KIYIM-KECHAK','MOBIL ALOQA','XO‘JALIK MOLLARI','ISSIQ NON','KANSELYARIYA','AVTO EHTIYOT QISMLAR','SOMSA · CHOY','MEBEL SALONI','OYOQ KIYIMLAR','TELEFON TA’MIRI','ZARGARLIK','BOLALAR DUNYOSI','GILAMLAR','FAST-FUD','GO‘SHT DO‘KONI','MAISHIY TEXNIKA','STOMATOLOGIYA','KIR YUVISH','PARDALAR','SHIRINLIKLAR','OPTIKA','GULLAR','NOTARIUS','KOMPYUTER XIZMATI','MATOLAR','CHOYXONA'],peshlavha=(s,yon,musbat,un)=>(un*11+s%256*7+(yon?3:0)+(musbat?5:0))%32;
const tex=u=>{const t=new T.TextureLoader().load('city/'+u);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t},uP={value:tex('../sirt/devor.webp')},uE={value:tex('../sirt/eski.webp')},uS={value:null};
// haqiqiy sirt suratlari, 14 qatlam (tools/devorlar.py): 0-1 suvoq, 2 yorilgan bo'yoq, 3 sariq g'isht, 4 pushti g'isht, 5 qizil g'isht, 6 beton panel, 7 travertin, 8 fasad taxtasi, 9 profnastil, 10 shifer, 11 granit, 12 loy suvoq, 13 cherepitsa
const N0=14,TEL=typeof matchMedia=='function'&&matchMedia('(pointer:coarse)').matches,qatlam=(f,bosh)=>{const s=TEL?256:512,v=x=>{const t=new T.DataArrayTexture(x,x.length>99?s:1,x.length>99?s:1,N0);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=x.length>99?T.LinearMipmapLinearFilter:T.LinearFilter;t.generateMipmaps=x.length>99;t.anisotropy=8;t.needsUpdate=true;return t},u={value:v(new Uint8Array(Array(N0).fill(bosh).flat()))};
const im=new Image;im.onload=()=>{const c=document.createElement('canvas');c.width=s;c.height=s;const g=c.getContext('2d',{willReadFrequently:true}),D=new Uint8Array(s*s*4*N0);for(let i=0;i<N0;i++){g.drawImage(im,0,i*512,512,512,0,0,s,s);D.set(g.getImageData(0,0,s,s).data,i*s*s*4)}const o=u.value;u.value=v(D);o.dispose()};im.src='sirt/'+f;return u};
export const uDc=qatlam('devorlar.webp',[128,128,128,255]),uDn=qatlam('devorlar-n.webp',[128,128,255,255]);
// peshtaxtalar: 2 ustun, 16 qator
{const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d'),B=['#b3221c','#14539c','#0e6b3c','#c8720c','#26282e','#6b1f63','#0c7c86','#f2f0ea'];
PESHLAVHA.forEach((t,i)=>{const x=i%2*512,y=(i>>1)*64,b=B[(i*5+(i>>3))%8],w=b=='#f2f0ea';g.fillStyle=b;g.fillRect(x,y,512,64);g.fillStyle=w?'#b3221c':'#ffffff22';g.fillRect(x,y+58,512,6);g.fillStyle=w?'#15305c':i%5==1?'#ffd34d':'#fff';let s=40;do g.font=`800 ${s}px Inter,Arial,sans-serif`;while(g.measureText(t).width>440&&s-->16);g.textAlign='center';g.textBaseline='middle';g.fillText(t,x+256,y+31)});
const t=uS.value=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;t.anisotropy=8}
// aI = [tur, urug' (0–255), qavat, rang (5-5-4 bit) + ko'chaga qaragan tomon * 16384]
export const pack=(r,g,b,s=0)=>Math.round(r*31)+Math.round(g*31)*32+Math.round(b*15)*1024+s*16384,hex=(h,s)=>pack((h>>16)/255,(h>>8&255)/255,(h&255)/255,s);
const V='flat varying vec3 vSz,vNm,vRc,vSu,vTw;flat varying float vSd;flat varying vec4 vI;varying vec3 vLc,vVw;';
export function material(body,o={}){const m=new T.MeshStandardMaterial({roughness:.88,metalness:0,...o});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uQ:U.uQ,uSsr:U.uSsr,uSun:U.uSun,uNight,uP,uS,uE,uDc,uDn});
s.vertexShader='attribute vec4 aI;uniform vec3 uSun;'+V+'\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
{vec3 a=instanceMatrix[0].xyz,b=instanceMatrix[2].xyz;vSz=vec3(length(a),length(instanceMatrix[1].xyz),length(b));a/=vSz.x;b/=vSz.z;vLc=position*vSz;vNm=normal;vI=aI;vSd=floor(aI.w/16384.);
float k=mod(aI.w,16384.);vRc=vec3(mod(k,32.)/31.,mod(floor(k/32.),32.)/31.,floor(k/1024.)/15.);vec3 d=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz-cameraPosition;
vVw=vec3(dot(d,a),d.y,dot(d,b));vSu=vec3(dot(uSun,a),uSun.y,dot(uSun,b));vTw=abs(normal.x)>abs(normal.z)?b*-sign(normal.x):a*sign(normal.z);}`);
s.fragmentShader='uniform float uQ,uNight,uSsr;uniform sampler2D uP,uS,uE;uniform highp sampler2DArray uDc,uDn;'+V+NOISE+`float gGl=0.;vec2 gW=vec2(.01),gB=vec2(0.);vec3 gEm=vec3(0.);
float rc(vec2 p,vec2 c,vec2 h){vec2 d=abs(p-c)-h,q=1.-smoothstep(-gW*.5,gW*.5,d);return q.x*q.y;}
float arch(vec2 p,vec2 c,vec2 h){float m=rc(p,c,h),y=max(0.,p.y-c.y-h.y*.25)/(h.y*.75),x=abs(p.x-c.x)/h.x;return m*(1.-smoothstep(1.-gW.x*2.,1.+gW.x*2.,length(vec2(x,y))+x*y*.22));}
// surat qatlami: rang ko'paytuvchisi va sirt qiyaligi (l — qatlam, m — metrda, z — surat eni)
vec3 dvr(float l,vec2 m,float z,float k,inout vec2 b){vec3 p=vec3(m/z,l),n=texture(uDn,p).rgb;b=(n.rg-.5)*k;return texture(uDc,p).rgb*2.*mix(.72,1.,n.b);}
float star(vec2 p){p=abs(fract(p)-.5);return min(max(p.x,p.y),(p.x+p.y)*.7071);}
// derazadagi aks: qarshidagi uylar va daraxtlar osmondan to'qroq
vec3 aks(vec3 v,float x,float s){float t=v.x/max(v.z,.15),e=v.y/length(v.xz),a=(x+t*26.)/6.5+s*3.,b=.05+.20*h21(vec2(floor(a),s))+.05*vn(vec2(a*9.,2.)),d=.04+.24*vn(vec2(a*1.7+5.,s))*(.75+.25*vn(vec2(a*14.,7.)));if(uQ<.5)return vec3(mix(.30,1.,smoothstep(-.012,.02,e-max(b,d))));float g=x+t*26.,h=e*26.;vec2 w=fract(vec2(g/2.9,h/3.1));float uy=h21(vec2(floor(a),s+2.)),dz=step(.28,w.x)*step(w.x,.72)*step(.3,w.y)*step(w.y,.75);
vec3 bn=mix(mix(vec3(.62,.54,.42),vec3(.70,.68,.62),uy),vec3(.16,.18,.21),dz*.8),dr=mix(vec3(.10,.17,.05),vec3(.26,.36,.11),vn(vec2(g*2.1,h*2.6))),os=mix(vec3(.66,.76,.86),vec3(1.12,1.12,1.08),smoothstep(.42,.72,fb(vec2(g*.05+s,h*.13))));
vec3 q=mix(bn*(1.-.45*uNight),dr*(1.-.4*uNight),smoothstep(-.012,.012,d-b));return mix(q*.95,os,smoothstep(-.012,.02,e-max(b,d)));}
vec3 pal(float r,vec3 a,vec3 b,vec3 c,vec3 d){return r<.25?a:r<.5?b:r<.75?c:d;}
`+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+body).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.06,gGl);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,1.,gGl);').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(vTw*gB.x+vec3(0.,gB.y,0.),0.)).xyz);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gEm;')};
const key='asti-bino'+body.length;m.customProgramCacheKey=()=>key;return m}
// JS tomoni ham xuddi shu hisob bilan balkon va eshiklarni joylaydi: bays(), style()
const BW=[3.1,3.2,3,5.5,3.6,3,3];
export const bays=(k,L)=>{const n=Math.max(1,Math.floor((L-.5)/BW[k]));return[n,(L-.5)/n]},base=k=>k==HOUSE?.35:k==FLATS?.7:.5,storey=(k,H,f)=>(H-base(k)-(k==HOUSE?.1:.5))/f;
// ko'p qavatli uy turi: 0–2 panel, 3–4 bo'yalgan panel, 5–7 oq g'isht, 8–9 pishiq g'isht, 10 yangi uy
export const style=(s,f)=>f>6?10:s%10,balconies=s=>s%9!=4;
export const WALL=material(`{
float k=vI.x,wq=floor(vI.y/256.),sd=vI.y-wq*256.,fl=max(1.,vI.z),s0=sd/255.;vec3 c;bool top=vNm.y>.5;
if(k>8.5&&!(k>9.5&&top)){vec2 p=abs(vNm.x)>.5?vLc.zy:abs(vNm.y)>.5?vLc.xz:vLc.xy;c=(k>9.5?vec3(.74,.72,.68):vRc)*mix(.86,1.08,texture2D(uP,p*.4+s0).b);}
else if(k>7.5&&k<8.5){c=vec3(.86,.86,.84);vec2 p=vLc.xy-vec2(-.12,vSz.y*.5);gW=vec2(max(fwidth(p.x),.001));if(abs(vNm.z)>.5){float r=length(p);c=mix(c,vec3(.16)*(1.+step(.5,fract(r*22.))*1.6),1.-smoothstep(.21,.21+gW.x,r));c*=1.-.4*rc(vLc.xy,vec2(vSz.x*.36,vSz.y*.5),vec2(.012,vSz.y*.4));}else if(abs(vNm.x)>.5)c*=.75+.25*step(.4,fract(vLc.y*24.));c*=mix(.8,1.05,texture2D(uP,vLc.xy+s0*7.).b);}
else if(top){vec2 q=vLc.xz;float e=min(vSz.x*.5-abs(q.x),vSz.z*.5-abs(q.y)),n=texture2D(uP,q*.045+s0*7.).b,m=texture2D(uP,q*.4).b;c=k==7.?vec3(.55,.54,.52):vRc*mix(.72,1.2,n)*mix(.88,1.1,m);if(k!=7.){vec2 g=abs(fract(q/vec2(1.,9.)+vec2(0.,floor(q.x)*.37))-.5);c*=1.-.14*step(.485,g.x);c=mix(c,vec3(.68,.66,.62),1.-smoothstep(.26,.3,e));c*=mix(.72,1.,smoothstep(.3,.9,e));}}
else{bool side=abs(vNm.x)>.5;vec3 Tl=side?vec3(0.,0.,-vNm.x):vec3(vNm.z,0.,0.);float L=side?vSz.z:vSz.x,x=dot(vLc,Tl)+L*.5,y=vLc.y,H=vSz.y,sf=sd*61.+(side?3.:0.)+(vNm.x+vNm.z>0.?7.:0.);bool st=abs((side?(vNm.x>0.?2.:3.):vNm.z>0.?0.:1.)-vSd)<.5;
gW=max(vec2(fwidth(x),fwidth(y)),vec2(.001));float px=max(gW.x,gW.y),fine=(1.-smoothstep(.04,.17,px))*step(.5,uQ),mid=1.-smoothstep(.12,.5,px);
vec3 vt=vec3(dot(vVw,Tl),vVw.y,-dot(vVw,vNm));float cs=clamp(vt.z/length(vt),.02,1.);vec2 sl=clamp(vt.xy/max(vt.z,.001),vec2(-3.5),vec2(3.5));vec3 su=vec3(dot(vSu,Tl),vSu.y,dot(vSu,vNm));vec2 ss=su.z>.03?clamp(su.xy/su.z,vec2(-6.),vec2(6.)):vec2(0.);
vec3 pt=texture2D(uP,vec2(x,y)/1.7+s0*3.).rgb,bt=vec3(.5);float big=texture2D(uP,vec2(x,y)/11.+s0*5.).b,run=texture2D(uP,vec2(x*.35+s0,y*.021)).b;vec2 bmp=(pt.rg-.5)*.55;
if(k==7.){
// balkon: pastda to'siq, tepasi oynavand yoki ochiq
bool gz=fl>1.5;float r=s0,hp=min(H,1.08);c=vRc;float ty=mod(sd,4.);if(ty<1.){float w=x*41.9;c*=.9+.1*cos(w)*fine;bmp=vec2(sin(w)*.45*fine,0.);}else if(ty<2.){c=mix(c,vec3(.80,.68,.52),.6)*dvr(3.,vec2(x,y),2.,1.5,bmp);}else if(ty<3.){float w=abs(fract(x/.9)-.5);c*=1.-.25*smoothstep(.45,.49,w)*fine;}c*=mix(.82,1.07,big)*mix(.8,1.,smoothstep(.1,.5,y));
c=mix(c,vec3(.60,.59,.57),rc(vec2(x,y),vec2(L*.5,.06),vec2(L,.08)));c=mix(c,vec3(.8,.79,.76),rc(vec2(x,y),vec2(L*.5,hp-.03),vec2(L,.045)));
if(gz&&y>hp){float n=max(1.,floor(L/.8)),b=L/n,u=(fract(x/b)-.5)*b,i=floor(x/b);vec2 q=vec2(u,y-hp),h=vec2(b*.5-.035,(H-hp-.16)*.5),ct=vec2(0.,h.y);float w=rc(q,ct,h);vec3 fc=mod(sd,3.)<1.?vec3(.52,.36,.24):vec3(.88,.88,.86);c=fc;
if(w>0.){float rr=h21(vec2(i+sf,sd)),cu=step(.45,rr);vec2 p=q+sl*.55*fine;vec3 ic=mix(vec3(.30,.27,.23),vec3(.72,.70,.64)*(.8+.2*sin(x*44.)),cu*.8)*mix(.55,1.,vn(p*3.+rr*9.));float F=.16+.82*pow(1.-cs,4.);
c=mix(c,vec3(sqrt(F))*aks(vt,x,floor(vSu.x*2.)),w);gGl=w;gEm+=w*(1.-F)*mix(ic*ic*.17,vec3(1.,.74,.42)*ic*step(.62,h21(vec2(sd,3.))),uNight);bmp=(vec2(rr,h21(vec2(rr,2.)))-.5)*.05;}
c*=1.-.6*rc(vec2(x,y),vec2(L*.5,H-.05),vec2(L,.05))*(1.-gGl);}
gB=bmp*fine;}
else{
float fh=(H-(k==0.?.35:k==1.?.7:.5)-(k==0.?.1:.5))/fl,base=k==0.?.35:k==1.?.7:.5,bw=vI.z<.9?99.:k==0.?3.1:k==1.?3.2:k==3.?5.5:k==4.?3.6:3.,n=max(1.,floor((L-.5)/bw)),b=(L-.5)/n,cx=(x-.25)/b,i=floor(cx),fy0=(y-base)/fh,j=max(0.,floor(fy0));
vec2 q=vec2((cx-i-.5)*b,(fy0-j)*fh);bool in0=cx>0.&&cx<n&&j<fl;float r=h21(vec2(i+sf*3.1,j+sf*7.7)),rb=h21(vec2(i+sf,sf*2.3)),t10=mod(sd,10.),r2=h21(vec2(sd*.77,3.));if(k==1.&&fl>6.)t10=10.;
// ---- devor ashyosi: ly — surat qatlami, lz — surat eni (metr)
bool brick=false,zam=(k==2.&&t10>=3.&&t10<5.)||(k==4.&&t10>=6.);float ly=r2<.5?0.:1.,lz=2.4,r3=h21(vec2(sd,31.));float bump=1.;vec3 trim=vec3(.80,.78,.74);
if(k==0.){if(t10<3.)c=t10<1.?vec3(.95,.94,.92):pal(r2,vec3(.95,.94,.91),vec3(.92,.79,.73),vec3(.82,.90,.85),vec3(.94,.87,.71));else if(t10<5.)c=pal(r2,vec3(.94,.92,.87),vec3(.88,.79,.63),vec3(.93,.82,.76),vec3(.96,.95,.93));else if(t10<6.){if(r2<.35){c=vec3(.80,.71,.58);bump=1.5;ly=12.;}else{c=vec3(.93,.90,.84);ly=2.;lz=2.6;}}else if(t10<8.){brick=true;ly=r3<.55?3.:r3<.8?4.:5.;c=ly<3.5?vec3(.86,.76,.60):ly<4.5?vec3(.80,.66,.54):vec3(.72,.47,.39);}else if(t10<9.){c=r2<.5?vec3(.70,.79,.80):vec3(.76,.82,.72);ly=2.;lz=2.6;}else{c=pal(r2,vec3(.90,.85,.76),vec3(.88,.86,.82),vec3(.84,.77,.66),vec3(.92,.90,.86));bump=1.;ly=7.;lz=1.9;}}
else if(k==1.){if(t10<3.)c=t10<1.?vec3(.80,.77,.70):t10<2.?vec3(.84,.79,.68):vec3(.80,.73,.61);else if(t10<5.)c=t10<4.?vec3(.90,.84,.68):vec3(.86,.72,.58);else if(t10<8.){brick=true;ly=3.;c=vec3(.88,.84,.75);}else if(t10<10.){brick=true;ly=r3<.5?3.:4.;c=t10<9.?vec3(.82,.70,.55):vec3(.86,.76,.60);}else{bump=.4;float v=step(2.,mod(i,4.));c=mix(vec3(.90,.87,.80),r2<.5?vec3(.62,.44,.32):vec3(.55,.56,.58),in0?v:0.);}}
else if(k==3.){brick=t10<4.;ly=brick?(r3<.5?4.:5.):r3<.5?6.:1.;lz=2.7;c=brick?(ly<4.5?vec3(.80,.66,.53):vec3(.70,.47,.40)):pal(r2,vec3(.70,.69,.66),vec3(.76,.72,.64),vec3(.66,.70,.72),vec3(.80,.79,.76));if(t10>7.){c=vRc*.5+.42*vec3(.8,.84,.88);ly=9.;lz=2.;}}
else if(k==4.){c=pal(r2,vec3(.92,.90,.85),vec3(.90,.85,.75),vec3(.88,.80,.70),vec3(.84,.82,.79));ly=r3<.6?7.:8.;lz=2.1;}
else if(k==5.){brick=true;ly=3.;c=vec3(.87,.74,.57);}else if(k==6.)c=vec3(.74,.80,.82);
else if(t10>7.){brick=true;ly=r3<.6?3.:4.;c=vec3(.86,.77,.61);}else c=pal(r2,vec3(.92,.85,.69),vec3(.91,.89,.85),vec3(.90,.79,.66),vec3(.91,.82,.74));
if(k==1.&&t10<5.){ly=6.;lz=2.7;}
if(zam){c=pal(r3,vec3(.90,.90,.89),vec3(.80,.81,.82),vec3(.50,.52,.55),vec3(.88,.83,.74));ly=0.;lz=6.;}
// o'yinchi o'z uyiga tanlagan devor rangi (uy.js)
if(k==0.&&wq>.5&&!brick)c=wq<1.5?vec3(.95,.94,.92):wq<2.5?vec3(.92,.77,.72):wq<3.5?vec3(.77,.88,.80):wq<4.5?vec3(.95,.85,.62):wq<5.5?vec3(.74,.86,.92):vec3(.84,.74,.60);
if(brick)lz=ly<3.5?2.:ly<4.5?1.55:1.2;vec2 lb;vec3 lc=dvr(ly,vec2(x+s0*13.,y),lz,brick?1.7:zam?.15:1.25*bump,lb);
if(uQ>.5&&!brick&&(ly<2.5||ly>11.5)){vec2 l2;vec3 c2=dvr(ly,vec2(-y,x)*.63+s0*29.,lz,1.2*bump,l2);float w=smoothstep(.4,.6,vn(vec2(x,y)*.38+s0*17.));lc=mix(lc,c2,w);lb=mix(lb,vec2(l2.y,-l2.x),w);}
c*=mix(vec3(1.),lc,zam?.25:1.);bmp=lb;
// zamonaviy fasad: yirik yaltiroq panellar
if(zam){vec2 pz=abs(vec2(fract(x/b)*b,fract(q.y/(fh*.5))*fh*.5));float ln=max(1.-smoothstep(.006,.018,min(pz.x,b-pz.x)),1.-smoothstep(.006,.018,min(pz.y,fh*.5-pz.y)))*mid;c*=1.-ln*.6;c*=.97+.05*h21(vec2(floor(x/b),floor(y/(fh*.5)))+s0);}
if(k==1.&&t10<5.){float ln=max(1.-smoothstep(.012,.035,abs(q.y)),1.-smoothstep(.012,.035,b*.5-abs(q.x)))*mid;c*=mix(vec3(1.),vec3(.62,.60,.58),ln);if(t10>2.&&in0&&mod(i,4.)==2.&&!side)c=mix(c,vec3(.93,.92,.88),.75);}
if(k==2.&&t10<6.&&!zam&&in0){float pl=1.-smoothstep(.16,.16+gW.x,b*.5-abs(q.x));c=mix(c,vec3(.93,.92,.89),pl);c*=1.-.25*rc(q,vec2(-b*.5+.2,fh*.5),vec2(.035,fh));}
// oq ustunlar va karniz ostidagi tishchalar: markaziy ko'chalardagi uylarga xos
if(k==4.&&!brick&&!zam&&fl>1.5&&t10<7.&&j>0.&&in0)c=mix(c,vec3(.94,.92,.87),1.-smoothstep(.17,.17+gW.x,b*.5-abs(q.x)));
if(!zam&&(k==2.||k==4.&&fl>1.5)){float z=rc(vec2(fract(x/.42)*.42,y),vec2(.21,H-.56),vec2(.11,.11));c=mix(c,vec3(.94,.92,.87),z*mid);c*=1.-.3*rc(vec2(fract(x/.42)*.42,y),vec2(.24,H-.70),vec2(.11,.05))*mid;c=mix(c,vec3(.92,.90,.85),rc(vec2(x,y),vec2(L*.5,H-.82),vec2(L,.05))*mid);}
// mahalla uylarida devor tagidagi bo'yalgan keng belbog'
if(k==0.&&!brick&&t10<5.){float bh=.55+.5*h21(vec2(sd,21.)),e=smoothstep(bh+gW.y,bh-gW.y,y);vec3 b2=pal(h21(vec2(sd,23.)),vec3(.74,.53,.45),vec3(.64,.64,.62),vec3(.50,.64,.60),vec3(.70,.49,.41));c=mix(c,b2,e);c*=1.-.35*(1.-smoothstep(.0,.03,abs(y-bh)))*fine;}
c*=k==0.&&!brick&&t10<5.?mix(.92,1.06,big)*mix(vec3(.95,.94,.92),vec3(1.04),run):mix(.84,1.1,big)*mix(vec3(.90,.88,.85),vec3(1.05),run);
// eskirish: ko'chgan bo'yoq, yoriqlar, oqqan dog'lar (surat: eski.webp)
float qar=h21(vec2(sd*1.7,k+4.)),es=zam?.03:(k==4.||k==5.||(k==1.&&t10>9.))?.10+.2*qar:k==0.&&t10<5.?.08+.62*qar*qar*qar:.18+.82*qar*qar;if(k!=6.&&uQ>.5){vec2 eu=vec2(x,y)/3.3+vec2(s0*7.,s0*3.);vec3 e0=texture2D(uE,eu).rgb;float jo=vn(vec2(x,y)*.42+s0*40.)*.7+vn(vec2(x,y)*1.3+s0*9.)*.3+(1.-smoothstep(.2,1.7,y))*.26+smoothstep(H-1.3,H-.2,y)*.10,ko=smoothstep(.86-.46*es,.93-.44*es,jo);
if(!brick){float e1=texture2D(uE,eu+vec2(.004,0.)).r,e2=texture2D(uE,eu+vec2(0.,.004)).r,pe=(1.-e0.r)*max(ko,.25*es*step(.5,qar));vec3 oc=(k==0.&&t10>4.?vec3(.62,.50,.37):k==3.||k==1.?vec3(.60,.58,.54):vec3(.70,.64,.54))*(.55+.8*e0.g);c=mix(c,oc,pe*.92);bmp+=vec2(e0.r-e1,e0.r-e2)*ko*1.5;}
else c=mix(c,vec3(.88,.86,.81),ko*(1.-smoothstep(.4,1.6,y))*.42*pt.b);
c*=1.-(.08+.26*es)*(brick?.45:.85)*smoothstep(.40,1.,texture2D(uE,vec2(x/2.6+s0*5.,y/11.+s0)).b)*(.35+.65*max(smoothstep(H-2.6,H-.3,y),1.-smoothstep(.0,1.3,y)));}
// hovli uylarining bezagi: burchak toshlari va karniz tasmasi
if(k==0.&&!brick&&t10<5.&&mod(sd,3.)<2.){float u=min(x,L-x),v=y/.34,w=mod(floor(v),2.)<1.?.42:.28,o=step(u,w);vec3 o3=vec3(.94,.92,.87);c=mix(c,o3*mix(.9,1.03,pt.b),o*step(base,y));c*=1.-.42*o*(1.-smoothstep(.0,.05,min(fract(v),1.-fract(v))*.34+.0))*fine;c*=1.-.35*(1.-smoothstep(.0,.03,abs(u-w-.015)))*fine;
float z=y-(H-.62);c=mix(c,o3,step(abs(z),.10));c*=1.-.35*(1.-smoothstep(.0,.07,-z-.10))*step(z,-.10);c=mix(c,o3*.72,step(abs(z+.0),.045)*step(.5,fract(x/.22))*fine);}
// ko'r yon devordagi naqsh
bool blind=(k==1.&&side&&L<17.)||(k==0.&&(st?mod(sd+i*5.,9.)<.5:rb<.55))||(k==3.&&!st&&rb<.35)||(k==4.&&!st&&rb<.3);
if(k==1.&&side&&L<17.&&t10<9.&&mod(sd,3.)<2.){vec2 o=vec2(x-L*.5,y-base);if(abs(o.x)<1.65&&o.y>fh&&y<H-.9){float d=star(o/1.1),w=max(px/1.1,.02),l=1.-smoothstep(.02,.02+w,abs(d-.36));l=max(l,1.-smoothstep(.02,.02+w,abs(d-.2)));vec3 a=mod(sd,2.)<1.?vec3(.25,.47,.62):vec3(.70,.42,.28);c=mix(c*.9,mix(a,vec3(.93,.91,.85),mix(.35,l,mid)),.85);bmp+=vec2(dFdx(d),dFdy(d))*fine*3.;}}
if(k==5.){float z=abs(y-(H-.95));if(z<.42){float d=star(vec2(x,y-H+.95)/.84+.5);c=mix(vec3(.10,.42,.55),vec3(.88,.86,.78),(1.-smoothstep(.025,.05+px,abs(d-.33)))*mid);c=mix(c,vec3(.08,.28,.50),step(d,.16)*mid);bmp*=.2;}}
// ---- teshiklar: deraza, eshik, darvoza, vitrina
if(in0&&k!=6.){bool stair=k==1.&&!side&&mod(i,4.)==2.,balc=k==1.&&!side&&mod(i,4.)<1.5&&mod(sd,9.)!=4.&&j>0.,shop=k==4.&&j==0.&&st,gate=k==0.&&j==0.&&st&&i==mod(sd,n)&&b>2.7,door=(stair&&j==0.&&(vSd>1.5?vNm.z>0.:st))||(k==2.&&st&&j==0.&&i==floor(n*.5)),ar=k==5.||(k==2.&&t10>5.||k==4.&&t10<5.&&!shop)&&!zam&&j==fl-1.&&fl>1.5&&!door,tq=vI.z<.9;
float D=k==0.?.16:.2;vec2 h=vec2(.7,.72),ct=vec2(0.,fh*.5+.1);
if(k==1.)h=stair?vec2(.6,.55):balc?vec2(b*.36,1.02):mod(i,4.)==3.?vec2(.95,.74):vec2(.74,.74);if(balc)ct.y=1.12;if(stair)ct.y=fh*.95;
if(k==2.)h=vec2(.95,.95);if(k==3.){h=vec2(b*.42,.7);ct.y=fh*.64;if(fl<1.5&&st&&rb>.7){ct=vec2(0.,1.7);h=vec2(1.7,1.7);gate=true;}}if(k==4.)h=ar?vec2(.8,1.0):vec2(1.2,.85);if(k==5.){h=vec2(.66,1.15);ct.y=fh*.47;}
if(zam&&!shop){h=vec2(b*.5-.09,fh*.40);ct.y=fh*.46;D=.1;}
if(shop){h=vec2(b*.5-.13,1.17);ct.y=1.24;D=.12;}if(door){h=vec2(k==2.?1.15:.68,1.1);ct.y=1.08-base*.3;D=.3;}if(gate&&k==0.){h=vec2(1.32,1.3);ct.y=1.;D=.22;}
if(tq){h=vec2(b*.33,fh*.41);ct.y=h.y-.4;D=1.1;door=false;float z=max(abs(q.x)-b*.44,q.y-fh*.93),d=star(vec2(x,y)/.7);c=mix(c,mix(vec3(.10,.40,.52),vec3(.90,.88,.80),1.-smoothstep(.03,.06+px,abs(d-.33))),step(abs(z+.38),.34)*mid);}
h=min(h,vec2(b*.47,fh*.47));if(!gate)ct.y=clamp(ct.y,h.y+.02,fh-h.y-.03);if(gate&&k==0.)h.y=min(h.y,(fh-.2+base)*.5);if(gate&&k==0.)ct.y=h.y-base;
if(shop){float un=floor(i*.5),wh=mod(n,2.)>.5&&i==n-1.?0.:1.,id=mod(un*11.+sd*7.+(side?3.:0.)+(vNm.x+vNm.z>0.?5.:0.),32.),y0=fh-.88;vec2 uv=vec2((cx-un*2.)*.5,(q.y-y0)/.86);if(uv.y>0.&&uv.y<1.){float ko=1.;if(wh<.5){/* toq qolgan oyna: yozuv ikki barobar kichik, o'rtada */uv=vec2(cx-i,(uv.y-.25)*2.);ko=2.;if(uv.y<.06||uv.y>.98)uv=vec2(.02,.5);}vec2 a=vec2((mod(id,2.)+uv.x)*.5,1.-(floor(id*.5)+1.-uv.y)/16.),g=vec2(ko/(b*4.),ko/(.86*16.));vec3 t=textureGrad(uS,a,dFdx(x)*vec2(g.x,0.)+dFdx(y)*vec2(0.,g.y),dFdy(x)*vec2(g.x,0.)+dFdy(y)*vec2(0.,g.y)).rgb;c=t;bmp=vec2(0.);gEm+=uNight*t*t*.8*step(.25,h21(vec2(id,sf)));}}
if(!blind||gate||door){
float o=ar?arch(q,ct,h):rc(q,ct,h),fr=ar?arch(q,ct,h+.13):rc(q,ct,h+(k==0.?.13:.07));
vec3 tc=tq?vec3(.88,.82,.68):k==0.?(mod(sd,4.)<2.?vec3(.93,.92,.89):vec3(.62,.74,.80)):k==2.?vec3(.94,.93,.9):c*1.06;if(!shop&&!balc)c=mix(c,tc,fr*(1.-o)*(k==1.||k==3.?.5:.95));
if(k==0.&&!gate&&!ar&&mod(sd,4.)<3.&&t10<8.){vec2 z=q-vec2(ct.x,ct.y+h.y+.27);float t=mod(sd,2.)<1.?.0:max(0.,.17*(1.-abs(z.x)/(h.x+.24))),o=step(abs(z.x),h.x+.24)*step(-.05,z.y)*step(z.y,.045+t);c=mix(c,vec3(.93,.91,.86)*mix(.88,1.03,pt.b),o);c*=1.-.45*step(abs(z.x),h.x+.22)*step(z.y,-.05)*smoothstep(-.17,-.05,z.y);c*=1.-.3*o*step(.045,z.y)*step(z.y,t-.0)*fine;}
float sill=rc(q,vec2(ct.x,ct.y-h.y-.05),vec2(h.x+.12,.04));if(!door&&!gate&&!shop&&!balc){c=mix(c,vec3(.80,.79,.77),sill);float dr=rc(q,vec2(ct.x,ct.y-h.y-.5),vec2(h.x+.05,.42));c*=1.-dr*.16*smoothstep(ct.y-h.y-1.,ct.y-h.y,q.y)*smoothstep(.4,.62,run+pt.b*.15);}
if(o>0.){vec2 p=q+sl*D*fine,u=p-ct;float in2=ar?arch(p,ct,h):rc(p,ct,h),sh=su.z>.03?1.-(ar?arch(p+ss*D,ct,h):rc(p+ss*D,ct,h)):0.;sh*=fine;vec3 rv=tc*(sl.y>0.&&p.y>ct.y+h.y?.55:p.y<ct.y-h.y?.95:.74),g;float gl=0.;vec3 em=vec3(0.);vec2 nb=vec2(0.);
if(tq){float d=star(p/.55),e=arch(p,vec2(0.,1.25),vec2(1.05,1.55));g=mix(mix(vec3(.13,.45,.56),vec3(.90,.88,.80),(1.-smoothstep(.03,.06+px,abs(d-.33)))*mid),mix(vec3(.34,.20,.11),vec3(.50,.32,.18),(1.-smoothstep(.02,.05,abs(star(p/.32)-.3)))*mid),e);g*=1.-.6*rc(p,vec2(0.,1.2),vec2(.015,1.5));}
else if(gate||door&&k==1.){// darvoza va podyezd eshigi
vec3 gc=k==3.?vec3(.36,.42,.46):pal(h21(vec2(sd,9.)),vec3(.16,.36,.27),vec3(.40,.24,.15),vec3(.20,.33,.47),vec3(.50,.33,.20));g=gc;float hw=h.x*.5;vec2 a=vec2(mod(u.x+h.x,hw*2.)-hw,u.y);vec2 pn=abs(abs(a)-vec2(0.,h.y*.5))-vec2(hw-.12,h.y*.5-.13);float e=max(pn.x,pn.y);g*=1.+.35*(1.-smoothstep(.0,.03,abs(e)))*fine-.25*step(.0,-e)*fine;nb=vec2(0.);
if(k==0.){float d=star(vec2(a.x/(hw*1.1)+.5,(u.y+h.y*.42)/(hw*1.1)));g=mix(g,vec3(.80,.66,.30),(1.-smoothstep(.012,.03+px,abs(d-.3)))*step(e,-.06)*mid*.8);g=mix(g,vec3(.85,.70,.35),(1.-smoothstep(.05,.05+px,length(vec2(abs(u.x)-.12,u.y))))*fine);}
g*=1.-.75*rc(u,vec2(0.),vec2(.012,h.y))*fine;}
else{vec3 fc=k==0.?(mod(sd,5.)<2.?vec3(.38,.27,.19):vec3(.92,.92,.90)):k==1.&&r<.35?vec3(.70,.78,.80):vec3(.93,.93,.92);if(k==4.||(k==2.&&t10>5.)||zam)fc=vec3(.24,.25,.27);
float mw=shop?.045:.04,m=1.-rc(u,vec2(0.),h-.055);if(shop){m=max(m,1.-smoothstep(mw,mw+gW.x,abs(abs(u.x)-h.x*.36)));m=max(m,rc(u,vec2(0.,h.y*.72),vec2(h.x,.03)));/* o'rtadagi oyna — eshik: qalin rom, pastki planka, tutqich */float dx=h.x*.36-mw;m=max(m,step(abs(u.x),dx)*step(u.y,h.y*.70)*max(smoothstep(dx-.07,dx-.07+gW.x,abs(u.x)),max(1.-smoothstep(-h.y+.20,-h.y+.20+gW.y,u.y),smoothstep(h.y*.70-.08,h.y*.70-.08+gW.y,u.y))));fc=mix(fc,vec3(.80,.81,.82),rc(u,vec2(dx-.12,-.12),vec2(.016,.24)));m=max(m,rc(u,vec2(dx-.12,-.12),vec2(.016,.24)));}else if(balc){m=max(m,1.-smoothstep(.05,.05+gW.x,abs(u.x-h.x*.25)));m=max(m,rc(u,vec2(-h.x*.375,-h.y*.55),vec2(h.x*.625,h.y*.45)));}else{float nx=h.x>1.2?3.:2.,z=abs(mod(u.x+h.x,2.*h.x/nx)-0.);z=min(z,2.*h.x/nx-z);m=max(m,1.-smoothstep(mw*.8,mw*.8+gW.x,z));if(r>.3||k==2.)m=max(m,rc(u,vec2(0.,h.y*.42),vec2(h.x,.028)));}
// xona ichi
float rx=b*.5-.12,F=.15+.83*pow(1.-cs,4.);vec3 wl=pal(h21(vec2(r*37.,2.)),vec3(.80,.72,.56),vec3(.70,.76,.72),vec3(.82,.80,.76),vec3(.78,.64,.56)),ic=wl*.4;float cu=0.;
if(fine>.01){vec2 d=sl+vec2(.0001);float tz=shop?5.:3.6,tx=((d.x>0.?rx:-rx)-p.x)/d.x,ty=((d.y>0.?fh-.1:.0)-p.y)/d.y,t=min(tz,min(tx,ty));vec2 z=p+d*t;vec3 rm=t==ty?(d.y>0.?vec3(.9):vec3(.45,.30,.20)):t==tx?wl*.8:wl;if(t==tz){rm=mix(rm,vec3(.36,.24,.16)*(1.+.5*h21(floor(z*vec2(3.,2.)))),step(abs(z.x-rx*(r-.5)),.8)*step(z.y,1.2+r));if(shop){vec2 sh=z*vec2(9.,2.6),id=floor(sh),f=fract(sh);float hg=.45+.4*h21(id+11.);vec3 it=pal(h21(id),vec3(.62,.20,.16),vec3(.80,.74,.60),vec3(.24,.36,.52),vec3(.70,.54,.22))*(.6+.6*h21(id+5.));rm=mix(vec3(.30,.27,.24),it,step(.1,f.x)*step(.1,f.y)*step(f.y,hg));rm=mix(rm,vec3(.78,.77,.74),step(f.y,.08));rm=mix(vec3(.74,.72,.68),rm,step(z.y,2.1));}}
ic=rm*exp(-t*(shop?.08:.2));}
if(!shop&&!door){float op=zam||k==3.?1.:r<.22?1.:r<.6?.45+.4*fract(r*17.):.0,cw=smoothstep(op-.03,op+.03,abs(u.x)/h.x);if(k!=3.&&fract(r*29.)>.86)cw=step(.1-fract(r*53.)*h.y,u.y);cu=cw*(r<.22||k==3.||zam&&r<.8?0.:.86);vec3 cc=fract(r*13.)<.6?vec3(.93,.92,.88):fract(r*13.)<.8?vec3(.82,.66,.46):vec3(.62,.30,.30);ic=mix(ic,cc*(.80+.2*sin(u.x*36.+sin(u.y*3.+r*9.)*1.5)*fine),cu);}
float on=step(shop?.12:k==3.?.8:k==2.?.7:.5,h21(vec2(r*91.,s0*13.+j)));vec3 lt=mix(vec3(1.,.66,.32),vec3(1.,.88,.68),h21(vec2(r*37.,5.)));if(shop)lt=vec3(1.,.95,.84);
g=mix(vec3(sqrt(F))*aks(vt,x,sd+(side?3.:1.)),fc,m);gl=1.-m;em=(1.-m)*(1.-F)*ic*ic*(mix((shop?.22:mix(.16,.40,cu))*(1.-sh*.5),0.,uNight)+uNight*on*lt*(shop?1.5:1.25));nb=(vec2(h21(vec2(r,floor(u.x/h.x+1.))),h21(vec2(r*3.,4.)))-.5)*(k==1.||k==0.?.07:.03);
if(k==0.&&j==0.&&st&&mod(sd,3.)<2.){vec2 z=(q-ct)/vec2(.3,.3);float gg=min(abs(fract(z.x)-.5),abs(length(fract(z)-.5)-.36)*1.2),a=(1.-smoothstep(.035,.035+px*3.,gg))*fine*mix(1.,smoothstep(.022,.05,px),uSsr);g=mix(g,mod(sd,2.)<1.?vec3(.90,.90,.88):vec3(.18,.24,.30),a);gl*=1.-a;em*=1.-a;in2=max(in2,a);}}
c=mix(c,mix(rv,g,in2)*mix(1.,.62,sh*(1.-gl*in2)),o);gGl=o*in2*gl;gEm+=o*in2*em;bmp=mix(bmp,nb*in2,o);}
if(door&&k==1.)c=mix(c,vec3(.62),rc(q,vec2(0.,ct.y+h.y+.1),vec2(1.05,.06)));}}
// ---- karniz soyasi, poydevor, namlik
if(k!=0.&&k!=6.)c=mix(c,trim,(1.-gGl)*smoothstep(H-.4,H-.36,y));c*=1.-.3*smoothstep(H-(k==0.?.5:.9),H-.02,y)*(1.-gGl);
float pl=(1.-smoothstep(base-.03,base,y))*(1.-gGl);if(k==4.||zam||(k==0.&&t10>8.)){vec2 gb;c=mix(c,vec3(.46,.42,.40)*dvr(11.,vec2(x,y-base),1.4,.8,gb),pl);}else if(!(k==0.&&st&&i==mod(sd,n)&&abs(q.x)<1.32))c=mix(c,(k==0.?(mod(sd,3.)<1.?vec3(.62,.38,.28):c*.62):k==2.?vec3(.60,.44,.36):vec3(.50,.49,.47))*mix(.8,1.1,pt.b),pl*.9);
c*=mix(.66,1.,smoothstep(0.,1.2,y+pt.b*.9-.2));
gB=bmp*mix(fine,.6*fine,gGl);if(gGl<.5)c*=1.06;}}
diffuseColor.rgb=c*c;}`);
// tomlar: rangi suratdan. Rangdori — profnastil, kulrangi — to'lqinli shifer
export const ROOF=material(`{bool ax=abs(vNm.z)>abs(vNm.x);float al=ax?vLc.x:vLc.z,up=ax?vLc.z:vLc.x,sat=max(vRc.r,max(vRc.g,vRc.b))-min(vRc.r,min(vRc.g,vRc.b)),s0=vI.y/255.;vec3 c=vRc;vec2 q=vec2(al,length(vec2(up,vLc.y)));float fw=fwidth(al),f=1.-smoothstep(.02,.09,fw),n=texture2D(uP,q*.09+s0*9.).b,m=texture2D(uP,q*.7+s0).b;
float d=length(vVw);if(vNm.y>.15){vec2 tb,tp=vec2(al,-abs(up)*1.16);if(sat>.17){bool ch=fract(s0*17.)<.45;c*=.94*dvr(ch?13.:9.,tp+s0*7.,ch?2.6:2.,ch?1.7:1.5,tb);gB=tb*f;c=mix(c,vec3(.46,.30,.20),smoothstep(.66,.8,n)*.22);}
else{c*=dvr(10.,tp+s0*7.,2.2,1.6,tb);gB=tb*f;float z=fract(q.y/1.75);c*=1.-.3*(1.-smoothstep(.0,.03,z))*f;c*=mix(.70,1.18,n);c=mix(c,vec3(.36,.38,.26),smoothstep(.62,.8,n)*smoothstep(.4,.6,m)*.5);}c*=mix(.86,1.1,m);}
else if(vNm.y>-.1){c=mix(s0<.4?vec3(.62,.52,.40):vec3(.80,.77,.71),c,sat>.17?.65:0.)*(.86+.18*step(.08,fract(vLc.z*3.3)))*mix(.85,1.1,m);}
if(vNm.y<-.1)c*=.4;diffuseColor.rgb=c*c;}`,{roughness:.74,side:T.DoubleSide});
// ---- bo'rtib turgan qismlar. put(x,y,z, cos,sin, eni,bo'yi,chuqurligi, tur,urug',qavat,rang) — y quti tagi
const PAR=[0xe6e2d6,0xd8cfb8,0xe9e6dc,0xa9bda8,0xe4e0d4,0xb4c6ce,0xd6bd90,0xcfd2cf].map(h=>hex(h)),YEL=hex(0xe2b522),GRY=hex(0x9a9c9c),DRK=hex(0x3c4044),WHT=hex(0xe9e8e2),CON=hex(0x9f9b92),CLO=[0xc23b3b,0x2f5fa8,0xe9e6de,0xd9a13a,0x7a2f63,0x3d8f77].map(h=>hex(h)),GATE=[0x4a3a2c,0x8a4a34,0xcfc8b8,0x5c6166].map(h=>hex(h));
const PI=Math.PI,rnd=(...a)=>{let h=2166136261;for(const v of a)h=Math.imul(h^(v|0),16777619);h^=h>>>13;h=Math.imul(h,1274126177);return((h^h>>>16)>>>0)/4294967296};
export const vivid=r=>{const a=(r&31)/31,b=(r>>5&31)/31,c=(r>>10&15)/15;return Math.max(a,b,c)-Math.min(a,b,c)>.17};
export const pitched=(B,i)=>B.k[i]>0&&B.k[i]<5&&B.d[i]<14&&B.d[i]>2&&vivid(B.r[i]);
export function face(B,i,s){const C=B.c[i],E=B.e[i],q=s%2?-1:1,a=s<2,tx=(a?C:E)*q,tz=(a?E:-C)*q,nx=(a?-E:C)*q,nz=(a?C:E)*q,L=2*(a?B.w[i]:B.d[i]),o=a?B.d[i]:B.w[i];
return{L,dar:(put,s,x,w,h)=>put.b.push(darvoza(s,B.x[i]+tx*(x-L/2)+nx*(o+.01),0,B.z[i]+tz*(x-L/2)+nz*(o+.01),Math.atan2(-tz,tx),w,h)),ob:(put,n,x,y,out=0,s=1,c)=>put.b.push([n,B.x[i]+tx*(x-L/2)+nx*(o+out),y,B.z[i]+tz*(x-L/2)+nz*(o+out),Math.atan2(-tz,tx),s,c]),at:(x,out)=>[B.x[i]+tx*(x-L/2)+nx*(o+out),B.z[i]+tz*(x-L/2)+nz*(o+out)],
box(put,x,y,out,w,h,d,k,c,f=1,sd=0){const X=B.x[i]+tx*(x-L/2)+nx*(o+out+d/2),Z=B.z[i]+tz*(x-L/2)+nz*(o+out+d/2);a?put(X,y,Z,C,E,w,h,d,k,sd,f,c):put(X,y,Z,C,E,d,h,w,k,sd,f,c)}}}
export const doorSide=(B,i)=>{const s=B.r[i]>>14;return s>1?0:s};
// doim ko'rinadigan yirik qismlar
export function parts(B,i,put){const k=B.k[i],s=B.s[i],H=B.h[i],W=B.w[i]*2,D=B.d[i]*2,f=B.f[i];
if(k>0&&k<6&&!pitched(B,i))put(B.x[i],H-.06+i%5*.012,B.z[i],B.c[i],B.e[i],W+.44,.3,D+.44,CORNICE,s,1,B.r[i]);
if(k==MOSQUE&&W>9&&D>7){const F=face(B,i,B.r[i]>>14),w=Math.min(9,F.L*.6);F.box(put,F.L/2,0,-.3,w,H+2.4,1.5,MOSQUE,B.r[i],0,s)}
if(k==FLATS&&f>1&&balconies(s)){const[n,b]=bays(1,W),fh=storey(1,H,f);if(fh<2.4)return;for(const q of[0,1]){const F=face(B,i,q);for(let a=0;a<n;a++)if(a%4<2)for(let j=1;j<f;j++){const r=rnd(s,i,a,j,q),g=r<.68;F.box(put,(a+.5)*b+.25,.7+j*fh-.1,0,b-.12,g?Math.min(fh-.1,2.65):1.1,1.05,BALCONY,PAR[style(s,f)==10?4:r*97%PAR.length|0],g?2:1,r*251|0)}}}}
// yaqindan ko'rinadigan mayda qismlar. far(x,z) — yo'lgacha masofa
export function details(B,i,put,far){const k=B.k[i],s=B.s[i],H=B.h[i],W=B.w[i]*2,f=B.f[i],q=B.r[i]>>14,F=face(B,i,q),L=F.L,R=(...a)=>rnd(s,i,...a),P=(x,y,o,w,h,d,c)=>F.box(put,x,y,o,w,h,d,PLAIN,c),fh=storey(k,H,f),Q=(n,...a)=>F.ob(put,n,...a);
// otmostka: devor tagidagi beton yo'lakcha; tomdagi buyumlar
if(H>2.3&&k<5)for(let e=0;e<4;e++){const G=face(B,i,e);if(G.L>2.4&&far(...G.at(G.L/2,.8))>4.1&&far(...G.at(1,.8))>4.1&&far(...G.at(G.L-1,.8))>4.1)G.box(put,G.L/2,-.05,0,G.L+(e<2?1.5:0),.105,.75,PLAIN,CON)}
const tom=(n,u,v,y,ry,s)=>put.b.push([n,B.x[i]+B.c[i]*u-B.e[i]*v,y,B.z[i]+B.e[i]*u+B.c[i]*v,ry??Math.atan2(-B.e[i],B.c[i]),s]),jan=()=>{let a=Math.atan2(-B.e[i],B.c[i]);while(a>PI/4)a-=PI/2;while(a<-PI/4)a+=PI/2;return a};
if(k>0&&k<5&&!pitched(B,i)&&B.d[i]>4&&B.w[i]>5){if(k==1){for(let a=0;a<B.w[i]/5;a++)if(R(71,a)<.5)tom('likop',(R(72,a)-.5)*W*.9,(B.d[i]-.5)*(R(73,a)<.5?1:-1),H+.1,jan(),1.15)}else{if(R(70)<.45){const n=1+(B.w[i]-3)/4|0;for(let a=0;a<Math.min(n,4);a++)tom('panel',(a-(Math.min(n,4)-1)/2)*3.7,0,H+.2,jan())}if(R(74)<.3)tom('bak',B.w[i]*.72,-B.d[i]*.5,H+.2)}}
if(k==HOUSE&&H>2.4){const[n,b]=bays(0,L),g=s%n,x=(g+.5)*b+.25;if(b>2.7){const c=GATE[s%4],h=Math.min(2.6,.35+fh-.2);F.dar(put,B.dz?.get(i)??s,x,2.68,h);for(const d of[-1.5,1.5])P(x+d,0,0,.34,h+.12,.2,c);P(x,h+.1,0,3.5,.24,.3,c);if(s%3)P(x,h+.34,0,3.9,.09,.62,hex([0x7d2a20,0x2f5a3c,0x35506e,0x8b8f92][s>>3&3]))}
if(s%5<3){const y=H-.42;P(L/2,y,.05,L-.3,.055,.055,YEL);P(.22,0,.05,.055,y,.055,YEL)}for(const e of[.09,L-.09]){P(e,.5,.03,.09,H-.75,.09,GRY);Q('tarnov',e,0);Q('voronka',e,H-.28)}
const tb=.5+B.d[i]*(.4+(s&3)*.06),ty=u=>H-.12+tb*Math.min(1,(B.w[i]-Math.abs(u))/Math.max(1,B.d[i]));if(R(2)<.45)tom('mori',B.w[i]*.3,0,ty(B.w[i]*.3)-.45);if(R(3)<.3)tom('antenna',-B.w[i]*.35,0,ty(B.w[i]*.35),R(4)*6);
// ikki deraza orasidagi bo'sh devor: hisoblagichlar va antenna
const bo=[];for(let a=1;a<n;a++){const u=a*b+.25;if(Math.abs(u-x)>2.3)bo.push(u)}if(bo.length){const u=bo[s%bo.length];if(s%5<3)Q('gaz',u,.95);else Q('elektr',u,1.35);if(b>2.95&&R(1)<.42)Q('kondi',bo[(s+(bo.length>1))%bo.length],Math.min(2.15,H-1))}if(bo.length>1&&R(5)<.4&&(R(1)>=.42||b<=2.95))Q('likop',bo[(s+1)%bo.length],H-1.25,0,.9);
// Blenderda yasalgan hoshiya, panjara va karniz: o'rni shaderdagi deraza bilan bir xil hisoblanadi
const hy=Math.min(.72,fh*.47),cy=Math.max(hy+.02,Math.min(fh-hy-.03,fh*.5+.1)),yangi=s%10>7,tr=s%4<2?0xf7f5ef:0xb4cad4,sc=[1,hy/.72,1];for(let a=0;a<n;a++)for(let j=0;j<f;j++){if((s+a*5)%9==0||(!j&&a==g&&b>2.7))continue;const u=(a+.5)*b+.25,y=.35+j*fh+cy;if(b<2)continue;Q(yangi||s%4==3||b<2.5?'oyna3':s%2?'oyna2':'oyna1',u,y,0,sc,tr);if(!j&&s%3<2)Q(['panja1','panja2','panja3'][(s>>2)%3],u,y,.0,sc,s%2?0x6b7a88:0xf0f0ec)}
if(!yangi&&!pitched(B,i)){const m=Math.max(1,Math.round(L/1.5)),w=L/m;for(let a=0;a<m;a++)Q('karniz',(a+.5)*w,H,0,[w/1.5,1,1],[0x8a5a38,0xe9e2d2,0x6d8f86,0xa9744a][s>>2&3])}
// hovli tomonda ayvon, darvoza oldida uzum ishkomi (ko'cha keng bo'lsa)
if(L>6.2&&H>3&&R(11)<.6){const O=face(B,i,q^1),m=Math.min(3,(L-1.2)/3|0),x0=(L-m*3)/2;if(far(...O.at(L/2,3))>6){const z=[1,Math.min(1.1,(H-.12)/2.95),1],r0=s%3?0xa9744a:0xdfe3dc;for(let a=0;a<=m;a++){O.ob(put,'ustun',x0+a*3,0,0,z,r0);if(a<m)O.ob(put,'ayvon',x0+a*3+1.5,0,0,z,r0)}if(n>1&&b>2.95)O.ob(put,'eshik',Math.max(1,Math.min(n-1,Math.round((L/2-.25)/b)))*b+.25,.22*z[1],0,1,r0)}}
if(b>2.7&&s%4==1&&L>4.4&&far(...F.at(x,2.9))>4.3)Q('ishkom',Math.max(1.9,Math.min(L-1.9,x)),0,0,[1,Math.max(1,(Math.min(2.6,.15+fh)+.5)/2.75),1]);
else if(L>7&&R(12)<.35){const u=x>L/2?2:L-2;if(far(...F.at(u,2.6))>5)Q('sori',u,0,1.35)}
if(b>2.7&&R(6)<.55)for(const d of[-1.5,1.5])Q('chiroq',x+d,1.85,.2)
if(b>2.7&&far(...F.at(x,1))>3.6)P(x,0,.2,3,.07,1.1,CON)}
else if(k==FLATS){const ds=doorSide(B,i),[n,b]=bays(1,W);for(const e of[0,1]){const G=face(B,i,e),p=(x,y,o,w,h,d,c)=>G.box(put,x,y,o,w,h,d,PLAIN,c),dr=e==ds;
for(let a=0;a<n;a++){const x=(a+.5)*b+.25,m=a%4;if(m==2&&dr&&far(...G.at(x,1.4))>4){if(R(7)<.55)G.ob(put,'soyabon',x,2.5);else{p(x,2.62,0,2.5,.13,1.4,CON);for(const d of[-1.1,1.1])p(x+d,0,1.2,.09,2.62,.09,GRY)}G.ob(put,'chiroq',x+.95,2.1);p(x,0,0,2.4,.14,1.7,CON);if(R(a,5)<.6){p(x+2.1,.38,.9,1.5,.07,.38,GATE[1]);for(const d of[-.6,.6])p(x+2.1+d,0,.95,.08,.38,.28,DRK)}}
for(let j=0;j<f;j++){const y=.7+j*fh;if((m==3||j==0&&m<2)&&R(a,j,e)<.3)G.ob(put,'kondi',x+(R(j,a)-.5)*.7,y+.1);else if(m==3&&R(a,j,e,9)<.10)G.ob(put,'likop',x+1.25,y+.9,0,.85);if(m<2&&j&&balconies(s)&&rnd(s,i,a,j,e)>=.68)for(let u=0;u<3;u++)if(R(a,j,u,e)<.4){const h=.5+R(u,j)*.45;p(x+(u-1)*.85,y+1-h,1.05,.72,h,.03,CLO[R(a,u,j)*6|0])}}}
if(dr){p(W/2,.7+fh-.2,.06,W-.4,.06,.06,YEL);p(.3,0,.06,.06,.7+fh-.2,.06,YEL)}for(const x of[.08,W/2+b*.5*(n%2),W-.08]){p(x,.5,.03,.11,H-.5,.11,GRY);G.ob(put,'tarnov',x,0)}}
if(!pitched(B,i))for(let a=2;a<n;a+=4){const u=(a+.5)*b+.25-W/2,X=B.x[i]+B.c[i]*u,Z=B.z[i]+B.e[i]*u;put(X,H,Z,B.c[i],B.e[i],1.7,1.5,1.7,PLAIN,s,1,CON);tom('antenna',u+1.7,0,H+.3,R(a,8)*6,1.15)}}
else if(k==PUBLIC&&H>2.8){const[n,b]=bays(2,L),x=((n*.5|0)+.5)*b+.25,o=far(...F.at(x,1.8));if(o>4.6&&L>6){P(x,.5+Math.min(fh,3.2)-.35,0,4.4,.24,2.3,WHT);for(const d of[-1.95,1.95])P(x+d,0,1.9,.24,.5+Math.min(fh,3.2)-.35,.24,WHT);for(let a=0;a<3;a++)P(x,0,0,4.6+a*.3,.42-a*.14,2.3+a*.35,CON);if(s%3==0&&L>14&&o>6){P(x+3.4,0,2.2,.07,6.2,.07,GRY);[0x1f93b8,0xf2f2ee,0x2f9e4a].forEach((h,j)=>P(x+4.1,5.75-j*.3,2.22,1.4,.29,.03,hex(h)))}}
const zam=s%10>2&&s%10<5;for(let a=0;a<n;a++)for(let j=0;j<f;j++)if(!zam&&R(a,j)<.16)Q('kondi',(a+1)*b+.25-.1,1.05+j*fh);for(const e of[.09,L-.09]){P(e,.5,.03,.11,H-.8,.11,GRY);Q('tarnov',e,0);Q('voronka',e,H-.32)}}
else if(k==SHOP){const[n,b]=bays(4,L);if(far(...F.at(L/2,.6))>3.4)P(L/2,0,0,L-.2,.12,1.1,CON);P(L/2,.5+fh-.02,0,L-.3,.07,.34,DRK);
// vitrina ustidagi yo'l-yo'l soyabon va lavha chirog'i
if(fh>2.9&&far(...F.at(L/2,1.6))>4)for(let a=0;a<n;a++){const u=(a+.5)*b+.25;if(R(81,a>>1)<.55)Q('parda',u,.5+fh-1.02,0,[b-.16,1,1],[0xb3312a,0x1f6b45,0x24528c,0xc98a1e,0x7a2f3a][R(82,a>>1)*5|0]);Q('chiroq2',u,.5+fh-.02)}
for(let a=0;a<n;a++)if(R(a)<.42){if(f>1){if(s%10<6)Q('kondi',(a+.5)*b+.25+b*.36,.5+fh+.45)}else if(!pitched(B,i)&&B.d[i]>2)Q('kondi',(a+.5)*b+.25,H+.58,-1.6)}}
else if(k==FACTORY){for(const e of[.1,L-.1])P(e,0,.03,.14,H,.14,GRY);if(H>5)for(let a=0;a<3;a++)put(B.x[i]+B.c[i]*B.w[i]*(a-1)*.5,H,B.z[i]+B.e[i]*B.w[i]*(a-1)*.5,B.c[i],B.e[i],.9,1.1,.9,PLAIN,s,1,GRY)}}

// gumbaz koshini va minora g'ishti
const paintTex=(w,h,rx,ry,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
export const DOME=new T.MeshStandardMaterial({roughness:.32,envMapIntensity:1.1,map:paintTex(64,64,28,9,(g,w)=>{const a=g.createLinearGradient(0,0,w,0);a.addColorStop(0,'#1c6f80');a.addColorStop(.5,'#3fb0ba');a.addColorStop(1,'#1c6f80');g.fillStyle=a;g.fillRect(0,0,w,w);g.fillStyle='#17566a';g.fillRect(0,0,3,w);g.fillStyle='#e8dfc4';g.beginPath();g.moveTo(32,18);g.lineTo(40,32);g.lineTo(32,46);g.lineTo(24,32);g.fill()})});
export const SHAFT=new T.MeshStandardMaterial({roughness:.85,map:paintTex(128,512,2,1,(g,w,h)=>{g.fillStyle='#cda877';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=5)for(let x=0;x<w;x+=11){g.fillStyle=`hsl(${30+x*7%6},${38+y*3%9}%,${60+(x*13+y*7)%13}%)`;g.fillRect(x+(y%2)*5,y,10,4)}for(let i=0;i<9;i++){const y=i*56+14;g.fillStyle=i%2?'#1f7f93':'#28508c';for(let x=0;x<w;x+=32){g.beginPath();g.moveTo(x+16,y);g.lineTo(x+30,y+12);g.lineTo(x+16,y+24);g.lineTo(x+2,y+12);g.fill()}g.fillStyle='#efe6cd';g.fillRect(0,y-5,w,2);g.fillRect(0,y+27,w,2)}})});
