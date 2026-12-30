// Yengil chizish: uzoqdagi narsalar soddaroq shaklda, soyalar esa doim eng sodda shaklda chiziladi (telefon uchun)
import * as T from 'three';
// q — grafika darajasi (0 past, 1 o'rta, 2 yuqori)
export const Y={q:2};
// yaqin turgan nuqtalar bitta katakka yig'iladi, o'sha nuqtalarning o'zidan kamroq uchburchak tuziladi.
// Rasmi boshqa-boshqa bo'lgan qismlar aralashmasligi uchun har bir yaxlit bo'lak alohida hisoblanadi
export function sodda(P,I,katak){const n=P.length/3,U=new Int32Array(n).map((_,i)=>i),top=i=>{while(U[i]!=i)i=U[i]=U[U[i]];return i};
for(let i=0;i<I.length;i+=3){const a=top(I[i]);U[top(I[i+1])]=a;U[top(I[i+2])]=a}
const M=new Map,id=new Int32Array(n),S=[],B=[],q=v=>Math.round(v/katak)+512;
for(let i=0;i<n;i++){const k=((top(i)*1024+q(P[i*3]))*1024+q(P[i*3+1]))*1024+q(P[i*3+2]);let c=M.get(k);if(c===undefined){M.set(k,c=S.length);S.push([0,0,0,0]);B.push([1e9,0])}const s=S[c];s[0]+=P[i*3];s[1]+=P[i*3+1];s[2]+=P[i*3+2];s[3]++;id[i]=c}
for(let i=0;i<n;i++){const s=S[id[i]],b=B[id[i]],d=(P[i*3]-s[0]/s[3])**2+(P[i*3+1]-s[1]/s[3])**2+(P[i*3+2]-s[2]/s[3])**2;if(d<b[0]){b[0]=d;b[1]=i}}
const O=[];for(let i=0;i<I.length;i+=3){const a=id[I[i]],b=id[I[i+1]],c=id[I[i+2]];if(a!=b&&b!=c&&a!=c)O.push(B[a][1],B[b][1],B[c][1])}return O}
// bir shaklning bir nechta soddaligi bitta indeksda ketma-ket turadi: L — indekslar, Z — [boshi, soni]
export function zinala(L,n){const Z=[],A=new(n>65535?Uint32Array:Uint16Array)(L.reduce((s,l)=>s+l.length,0));let o=0;for(const l of L){A.set(l,o);Z.push([o,l.length]);o+=l.length}return[new T.BufferAttribute(A,1),Z]}
const oraliq=(g,i)=>{const z=g.userData.z;if(z)g.setDrawRange(...z[Math.min(i,z.length-1)])};
// kamera masofasi: butun sahna surilganda ham to'g'ri chiqadi
export const uzoqlik=(o,cam)=>{const a=o.matrixWorld.elements,b=cam.matrixWorld.elements;return Math.hypot(a[12]-b[12],a[13]-b[13],a[14]-b[14])};
// tanla(masofa) — necha-zina chizilishi; soya doim oxirgisi bilan
export function zinali(o,tanla){o.onBeforeRender=(r,s,cam)=>oraliq(o.geometry,tanla(uzoqlik(o,cam)));o.onBeforeShadow=()=>oraliq(o.geometry,9);return o}
// ---- katta obyekt kataklarga bo'linadi (kamera ko'rmagani chizilmaydi), katak ichida qismlar muhimiga qarab teriladi:
// uzoqlashganda ro'yxat oxiridagi mayda-chuydalar tashlab ketiladi, devor, tom va darvoza qoladi
const BOY=50;
export function boshlaBolak(G){let v=0;const L=G.map(g=>{g.computeBoundingBox();const b=g.boundingBox,n=g.attributes.position.count,s=[b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z].sort((a,c)=>c-a);v+=n;return{g,n,x:(b.max.x+b.min.x)/2,z:(b.max.z+b.min.z)/2,m:Math.min(6*s[1],Math.sqrt(s[0]*s[1]))*Math.max(.7,Math.min(2.5,Math.sqrt(180/n)))}}),K=new Map;
for(const q of L){const k=v<15000?0:Math.round(q.x/BOY)*1e4+Math.round(q.z/BOY);K.has(k)?K.get(k).push(q):K.set(k,[q])}return[...K.values()]}
// bitta katak → bitta shakl; joyi tejalgan holda (normal 4, rang va tur 8 bayt)
export function bolak(L,mat){L.sort((a,b)=>b.m-a.m);let n=0;for(const q of L)n+=q.n;const P=new Float32Array(n*3),N=new Int8Array(n*4),U=new Float32Array(n*2),C=new Uint16Array(n*4),S=[],E=[];let o=0;
for(const{g,n:c,m}of L){const a=g.attributes;P.set(a.position.array,o*3);U.set(a.uv.array,o*2);const N0=a.normal.array,C0=a.color.array,K0=a.aK.array;for(let i=0;i<c;i++){const j=(o+i)*4,e=i*3;N[j]=Math.round(N0[e]*127);N[j+1]=Math.round(N0[e+1]*127);N[j+2]=Math.round(N0[e+2]*127);C[j]=C0[e]*65535;C[j+1]=C0[e+1]*65535;C[j+2]=C0[e+2]*65535;C[j+3]=K0[i]}o+=c;S.push(m);E.push(o)}
const g=new T.BufferGeometry,I=new T.InterleavedBuffer(C,4);g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(N,4),3,0,true));g.setAttribute('uv',new T.BufferAttribute(U,2));g.setAttribute('color',new T.InterleavedBufferAttribute(I,3,0,true));g.setAttribute('aK',new T.InterleavedBufferAttribute(I,1,3,false));g.computeBoundingSphere();
const o1=new T.Mesh(g,mat);o1.castShadow=o1.receiveShadow=true;o1.userData.lod={S,E};return o1}
const K=[.012,.0068,.003],SOYA=[0,45,90];
// har kadrda: x,z — kuzatuvchi, obyekt o'qlarida
export function bolakLod(m,x,z){const{S,E}=m.userData.lod,s=m.geometry.boundingSphere,d=Math.max(0,Math.hypot(s.center.x-x,s.center.z-z)-s.radius),t=d*K[Y.q];let a=0,b=S.length;while(a<b){const c=a+b>>1;S[c]>=t?a=c+1:b=c}m.visible=a>0;if(a)m.geometry.setDrawRange(0,E[a-1]);m.castShadow=d<SOYA[Y.q]}
