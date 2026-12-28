// Yo'nalish nuri: haydayotganda mashina tagidan manzil tomon yo'l bo'ylab cho'zilgan yorug' chiziq, ichida oldinga oqayotgan strelkalar
import * as T from 'three';
import {canvas} from './world.js';
import {baland} from './kopr.js';
const D=Math.hypot,Q=2,EN=1.75,smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);// Q — nuqtalar oralig'i, EN — yarim eni (metr)
export function makeNur({scene,city}){const MAX=74,pos=new Float32Array(MAX*6),uv=new Float32Array(MAX*4),col=new Float32Array(MAX*8).fill(1),idx=[];for(let i=0;i<MAX-1;i++){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}
const tx=canvas(128,256,(g,w,h)=>{const I=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=Math.abs(x+.5-w/2)/(w/2),v=y/h,band=smooth((1-u)/.4),chet=smooth(1-Math.abs(u-.62)/.09),k=(v-u*.32+1)%1,oq=u<.52?smooth((.17-Math.abs(k-.35))/.05):0,o=(y*w+x)*4;I.data[o]=I.data[o+1]=I.data[o+2]=255;I.data[o+3]=255*Math.min(1,band*.3+chet*.55+oq*.9)}g.putImageData(I,0,0)});tx.wrapT=T.RepeatWrapping;
const G=new T.BufferGeometry;G.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));G.setAttribute('uv',new T.BufferAttribute(uv,2).setUsage(T.DynamicDrawUsage));G.setAttribute('color',new T.BufferAttribute(col,4).setUsage(T.DynamicDrawUsage));G.setIndex(idx);
const m=new T.Mesh(G,new T.MeshBasicMaterial({map:tx,transparent:true,vertexColors:true,depthWrite:false,side:T.DoubleSide,fog:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));m.frustumCulled=false;m.visible=false;m.renderOrder=2;scene.add(m);
let P=null,S=null,N=null,s0=0,t=0;
// yo'lning boshidan s metr naridagi nuqta
const at=s=>{const L=S.at(-1);s=Math.max(0,Math.min(L,s));let a=0,b=S.length-1;while(b-a>1){const c=a+b>>1;S[c]<=s?a=c:b=c}const k=(s-S[a])/(S[b]-S[a]||1);return[P[a][0]+(P[b][0]-P[a][0])*k,P[a][1]+(P[b][1]-P[a][1])*k]};
// chiziq nuqtasi: burchaklar yumaloqlanadi, ikki tomonlama yo'lda o'ng yarmiga suriladi, yo'l o'tkazgichda ko'tariladi
const nuqta=i=>{if(N[i])return N[i];const s=i*Q,L=[at(s-5),at(s-2.5),at(s),at(s+2.5),at(s+5)],a=L[0],b=L[4],l=D(b[0]-a[0],b[1]-a[1])||1,dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,x=L.reduce((q,p)=>q+p[0],0)/5,z=L.reduce((q,p)=>q+p[1],0)/5,q=city.road(x,z,r=>r.k<=8,0),e=N[i-1];let o=e?.o??0,y=e?.y??0;if(q&&q.d<4&&Math.abs(q.dx*dx+q.dz*dz)>.8){const w=q.r.one?0:Math.min(q.r.w*.5,2.6);o=e?o*.75+w*.25:w;y=q.r.kop?baland(x,z):0}return N[i]={x:x-dz*o,z:z+dx*o,o,y}};
const yangi=f=>{P=f;S=[0];for(let i=1;i<f.length;i++)S.push(S[i-1]+D(f[i][0]-f[i-1][0],f[i][1]-f[i-1][1]));N=[];s0=0};
return{mesh:m,tick(dt,c,f,rang,level){if(!c||!f||f.length<2){m.visible=false;return}if(f!==P)yangi(f);
const oxir=Math.floor(S.at(-1)/Q);let b=s0,d=1e9;for(let i=Math.max(0,s0-15);i<=Math.min(oxir,s0+30);i++){const p=nuqta(i),h=D(p.x-c.x,p.z-c.z);if(h<d){d=h;b=i}}s0=b;
const n=Math.min([36,56,MAX][level],oxir-b+1);if(n<3){m.visible=false;return}const a=nuqta(b),ex=c.x-a.x,ez=c.z-a.z,X=[];
for(let i=0;i<n;i++){const p=nuqta(b+i),k=1-smooth(i*Q/Math.max(12,d*1.6));X.push([p.x+ex*k,p.z+ez*k,p.y+.09])}
let px=0,pz=0;for(let i=0;i<n;i++){const u=X[Math.max(0,i-1)],v=X[Math.min(n-1,i+1)];let dx=v[0]-u[0],dz=v[1]-u[1];const l=D(dx,dz);if(l>.05){dx/=l;dz/=l;px=dx;pz=dz}else{dx=px;dz=pz}const[x,z,y]=X[i];pos.set([x-dz*EN,y,z+dx*EN,x+dz*EN,y,z-dx*EN],i*6);const s=(b+i)*Q/6;uv.set([0,s,1,s],i*4);const al=Math.min(1,i/2)*smooth((n-1-i)/(b+n>oxir?2:14));col[i*8+3]=col[i*8+7]=al}
for(const k of['position','uv','color'])G.attributes[k].needsUpdate=true;G.setDrawRange(0,(n-1)*6);t=(t+dt*1.1)%1;tx.offset.y=-t;m.material.color.set(rang);m.visible=true}}}
