// Materiallarga jonli detal qo'shish: devor va maysa dog'lari, barg soyalari, shamol, oynada sezilar-sezilmas notekislik
import * as T from 'three';
export const U={uT:{value:0},uQ:{value:1},uSun:{value:new T.Vector3(.5,.7,.5)},
// ob-havo: uHol — ho'llik, uYom — yomg'ir kuchi, uBul — bulut; uSsr — aks yakuniy kadrda hisoblanadi (yuqori sifat); osmon ranglari
uHol:{value:0},uYom:{value:0},uBul:{value:0},uSsr:{value:0},uTop:{value:new T.Color(0)},uHor:{value:new T.Color(0)}};
// tomchi halqalari: ko'lmak yuzasidagi qiyalik
export const HALQA=`vec2 halqa(vec2 w,float t){vec2 s=vec2(0.);for(int i=0;i<2;i++){vec2 q=w*(1.9+float(i)*.7)+float(i)*3.7,c=floor(q);float r=h21(c+float(i)*17.),f=fract(t*1.1+r),n=floor(t*1.1+r);vec2 o=fract(q)-.5-(vec2(h21(c+n*.37),h21(c+n*.71+5.))-.5)*.5;float d=length(o),R=f*.42;s+=o/(d+.01)*sin((d-R)*60.)*exp(-abs(d-R)*26.)*(1.-f);}return s;}`;
// yo'l yuzasi ho'l bo'lganda: rang to'qlashadi, past joylarda ko'lmak. a — aks kuchi (yuqori sifatda aksni gfx.js chizadi)
export const HOL=`uniform float uT,uHol,uYom,uSsr;uniform vec3 uTop,uHor;${HALQA}
void holat(inout vec3 c,inout vec3 N,inout vec3 em,inout float a,vec3 P,vec3 vd,float n,float past,float k){float m=fb(P.xz*.21+3.),pu=smoothstep(.66-.20*uHol,.70-.18*uHol,m+past*.17+(n-.5)*.16)*smoothstep(.45,.85,uHol);
c*=mix(1.,.56,uHol*k);c=mix(c,c*.5+vec3(.006,.006,.005),pu);N*=1.-.92*pu;em*=1.-.72*pu-.25*uHol*k*(1.-pu);a=mix(.34*k,1.,pu)*uHol;
if(uSsr<.5){float l=length(vd);vec3 V=vd/l,n2=vec3(0.,1.,0.);if(uYom>.0&&l<25.)n2.xz+=halqa(P.xz,uT)*.10*pu*uYom;n2.xz+=N.xz*.25;vec3 R=reflect(V,normalize(n2));float F=.03+.97*pow(1.-clamp(-V.y,0.,1.),5.);em+=mix(uHor,uTop,pow(smoothstep(0.,.75,abs(R.y)),.62))*F*a*mix(.2,.72,pu);}}`;
export const NOISE=`float h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.3+vn(p*4.1+3.7)*.2;}`;
const BODY={
// yer, devor, maysa, daraxt: rang va yo'nalishga qarab
world:`if(uQ>.5){vec3 c=diffuseColor.rgb,q=vWP;float mx=max(c.r,c.b),g=c.g>mx*1.15?c.g-mx:0.,up=vWN.y;
if(g>.02&&up>.9&&q.y<.4){float n=fb(q.xz*.13),m=fb(q.xz*1.9),k=vn(q.xz*13.);c*=mix(.72,1.2,n)*mix(.8,1.16,m)*mix(.86,1.1,k);c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.78)*vec3(1.08,.93,.8);c=mix(c,c*vec3(1.25,1.05,.62),smoothstep(.52,.8,fb(q.xz*.05+9.))*.55);}
else if(g>.008&&q.y>.4){vec3 a=q*4.5;float n=vn(a.xy+a.z)*.5+vn(a.zy*1.7-a.x)*.5;c*=mix(.5,1.5,smoothstep(.2,.8,n));}
else if(abs(up)<.5){vec2 p=vec2(q.x+q.z,q.y);float s=vn(vec2(p.x*1.1,p.y*.12))*.6+vn(vec2(p.x*5.,p.y*.4))*.4;c*=mix(.9,1.05,s)*mix(.95,1.03,vn(p*17.));c*=mix(.72,1.,smoothstep(-.1,1.1,q.y+vn(p*2.5)*.45));}
else c*=mix(.86,1.07,fb(q.xz*.6))*mix(.95,1.04,vn(q.xz*11.));
diffuseColor.rgb=c;}`,
// yo'l va yo'lak: takrorlanishni yashiradigan yirik dog'lar
ground:`if(uQ>.5){vec2 q=vWP.xz;diffuseColor.rgb*=mix(.76,1.12,fb(q*.16))*mix(.93,1.05,vn(q*3.1));}`,
leaf:`if(uQ>.5&&vLP.y>.9){vec3 a=vLP*7.;float n=vn(a.xy+a.z)*.5+vn(a.zy*1.6-a.x)*.5;diffuseColor.rgb*=mix(.5,1.45,smoothstep(.2,.8,n))*mix(.82,1.12,smoothstep(1.,5.,vLP.y));}`,
flower:`if(max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))<.002)diffuseColor.rgb=vec3(.07,.2,.04)*mix(.6,1.5,vn(vLP.xz*30.));else if(uQ>.5)diffuseColor.rgb*=mix(.55,1.25,smoothstep(.0,.42,vLP.y))*mix(.8,1.2,h21(floor(vLP.xz*14.+vCell.xz*5.)));`,
// gulzor gilami: rasm ustidan maysa dog'lari
lawn:`if(uQ>.5){vec2 q=vWP.xz;vec3 c=diffuseColor.rgb;c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.74)*vec3(1.06,.95,.84);diffuseColor.rgb=c*mix(.74,1.15,fb(q*.5))*mix(.82,1.14,fb(q*2.3))*mix(.85,1.12,vn(q*14.));}`,
// kiyim burmalari va to'qima
cloth:`if(uQ>.5){vec3 a=vLP;float f=vn(vec2(a.x*13.+a.z*9.,a.y*5.+a.x*7.))*.6+vn(vec2(a.z*16.-a.y*9.,a.y*15.+a.x*5.))*.4;diffuseColor.rgb*=mix(.92,1.07,f)*mix(.95,1.05,vn(a.xy*150.+a.z*90.));}`,
glass:`if(uQ>.5)diffuseColor.rgb*=mix(.6,1.25,h21(floor(vCell.xz*3.1+vCell.y*7.3)));
if(uQ>.5&&vI>.5){vec2 e=min(vU2,1.-vU2);float px=fwidth(vU2.x)*.7,py=fwidth(vU2.y)*.7,r=h21(floor(vCell.xz*2.7+vCell.y*5.1)+4.);
wF=max(max(1.-smoothstep(.05,.05+px,e.x),1.-smoothstep(.035,.035+py,e.y)),max(1.-smoothstep(.018,.018+px,abs(vU2.x-.5)),(1.-smoothstep(.014,.014+py,abs(vU2.y-.72)))));
wB=0.;if(r>.45){float len=r>.8?.9:fract(r*9.)*.7+.1,sd=fract(r*23.);wB=r>.62?smoothstep(1.-len-.01,1.-len,vU2.y):step(abs(vU2.x-.5)*2.,1.)*smoothstep(.46-.26*sd,.5-.26*sd,abs(vU2.x-.5)*1.02);wB*=.62;}
vec3 bc=mix(vec3(.62,.58,.5),vec3(.42,.46,.5),fract(r*41.))*(.8+.2*sin(vU2.x*70.));diffuseColor.rgb=mix(mix(diffuseColor.rgb,bc,wB),vec3(.74,.75,.74),wF);}`};
export function detail(m,kind){const prev=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{prev?.call(m,s,r);s.uniforms.uT=U.uT;s.uniforms.uQ=U.uQ;s.uniforms.uHol=U.uHol;const V='varying vec3 vWP,vWN,vLP,vCell;'+(kind=='glass'?'varying vec2 vU2;varying float vI;':'');
s.vertexShader='uniform float uT,uQ;'+V+'\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vLP=position;vCell=vec3(0.);${kind=='glass'?'vU2=uv;vI=0.;':''}
#ifdef USE_INSTANCING
vCell=instanceMatrix[3].xyz;${kind=='glass'?'vI=1.;':''}
#endif
${kind=='leaf'?'float sw=max(0.,position.y-.8)*uQ;transformed.x+=(sin(uT*1.3+vCell.x*.7+vCell.z)*.035+sin(uT*3.7+position.y*3.+vCell.z)*.012)*sw;transformed.z+=cos(uT*1.1+vCell.z*.6)*.03*sw;':''}`).replace('#include <project_vertex>',`#include <project_vertex>
{vec4 w=vec4(transformed,1.);vec3 n=objectNormal;
#ifdef USE_INSTANCING
w=instanceMatrix*w;n=mat3(instanceMatrix)*n;
#endif
vWP=(modelMatrix*w).xyz;vWN=normalize(mat3(modelMatrix)*n);}`);
s.fragmentShader='uniform float uT,uQ,uHol;'+V+NOISE+(kind=="glass"?"float wF=0.,wB=0.;":"")+'\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+BODY[kind]+(kind=='world'||kind=='ground'||kind=='lawn'?'\nif(vWN.y>.7&&vWP.y<.6)diffuseColor.rgb*=1.-uHol*.36;':''));
if(kind=='glass')s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
if(uQ>.5){vec2 k=vCell.xz*3.1+vCell.y*7.3;normal=normalize(normal+(vec3(h21(k),h21(k+3.),h21(k+7.))-.5)*.09+(vec3(vn(vWP.xy*1.3+vWP.z),vn(vWP.zy*1.3+vWP.x),0.)-.5)*.05);}`).replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-max(wF,wB*.9);roughnessFactor=mix(roughnessFactor,.7,wF);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=(1.-wF)*(1.-wB*.35);')};
m.customProgramCacheKey=()=>'asti-'+kind;return m}

// yer qatlamlari o'zgarganini bildiradi: shahar maysasi yer suratini yangilaydi (gfx.js)
export const YV={n:0};
