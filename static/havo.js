// Ob-havo: ochiq kun, bulut va yomg'ir. Avtomatik rejimda vaqtga qarab hisoblanadi, shuning uchun hamma o'yinchida bir xil.
import * as T from 'three';
import {U} from './mat.js';
import {scene} from './world.js';
const TURI=['avto','ochiq','yomg‘irli'],DAVR=7*60e3,BOX=34,BY=17;
const tas=n=>{let x=(n*2654435761)>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;x^=x>>>13;return(x>>>0)/4294967296};
let tur=0,kuch=0,ho=0,bul=0,mesh=null,soni=0,ov=null;
document.addEventListener('visibilitychange',()=>ov?.context[document.hidden?'suspend':'resume']());
try{tur=(+localStorage.getItem('asti-havo')||0)%3}catch{}
// tomchilar: kamera atrofidagi qutida aylanib turadigan yupqa chiziqlar, joyi videokartada hisoblanadi
const M=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.uT,uC:{value:new T.Vector3},uK:{value:0},uR:{value:new T.Color}},vertexShader:`uniform float uT;uniform vec3 uC;attribute vec4 aS;varying float vA;varying float vU;
void main(){vec3 B=vec3(${BOX}.,${BY}.,${BOX}.),q;float s=mix(15.,21.,aS.w),t=uT*s;q=vec3(aS.x*B.x+t*.09,aS.y*B.y-t,aS.z*B.z+t*.04)-uC;q=mod(q,B)-B*.5;vec3 y=normalize(vec3(-.09,1.,-.04)),x=normalize(cross(y,-q));float d=length(q);
q+=y*position.y*mix(.34,.62,aS.w)+x*position.x*(.006+d*.0011);vU=position.y;vA=smoothstep(1.8,4.,d)*(1.-smoothstep(11.,17.,d));gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
fragmentShader:`uniform float uK;uniform vec3 uR;varying float vA,vU;void main(){gl_FragColor=vec4(uR,vA*uK*.30*(1.-abs(vU)*1.6));
#include <colorspace_fragment>
}`});
function tomchi(n){if(soni==n)return;soni=n;if(mesh){mesh.removeFromParent();mesh.geometry.dispose()}const g=new T.InstancedBufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute([-1,-.5,0,1,-.5,0,1,.5,0,-1,.5,0],3));g.setIndex([0,1,2,0,2,3]);const a=new Float32Array(n*4);let s=7;for(let i=0;i<a.length;i++){s=s*16807%2147483647;a[i]=s/2147483647}g.setAttribute('aS',new T.InstancedBufferAttribute(a,4));g.instanceCount=n;mesh=new T.Mesh(g,M);mesh.frustumCulled=false;mesh.renderOrder=5;scene.add(mesh)}
// yomg'ir shovqini: tasodifiy tovush ikki filtrdan o'tadi
function tovush(ac,v){if(!ac||!ov&&v<.02)return;if(!ov){const n=ac.sampleRate*3,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;const s=ac.createBufferSource();s.buffer=b;s.loop=true;const h=ac.createBiquadFilter(),l=ac.createBiquadFilter(),g=ac.createGain();h.type='highpass';h.frequency.value=700;l.type='lowpass';l.frequency.value=6200;g.gain.value=0;s.connect(h).connect(l).connect(g).connect(ac.destination);s.start();ov=g}ov.gain.setTargetAtTime(v,ac.currentTime,.3)}
export const HV={get nomi(){return TURI[tur]},get yomgir(){return kuch},
keyingi(){tur=(tur+1)%3;try{localStorage.setItem('asti-havo',tur)}catch{}},
// sinov va rasm uchun: 0 — ochiq, 1 — yomg'ir; darrov=1 bo'lsa birdan o'zgaradi
set(v,darrov){tur=v?2:1;if(darrov){kuch=ho=bul=v?1:0;U.uYom.value=kuch;U.uHol.value=ho;U.uBul.value=bul}},
tick(dt,cam,level,ichkarida,ac,jim){let y=tur==2;if(!tur){const t=Date.now(),n=Math.floor(t/DAVR);y=tas(n)<.2&&t-n*DAVR>15e3}
const b=y?1:0,yur=(v,q,s)=>v+Math.sign(q-v)*Math.min(Math.abs(q-v),dt/s);bul=yur(bul,b,14);kuch=yur(kuch,y&&bul>.6?1:0,10);ho=yur(ho,kuch>.15?1:0,kuch>.15?22:75);U.uYom.value=kuch;U.uHol.value=ho;U.uBul.value=bul;
const v=kuch>.01&&!ichkarida;if(v){tomchi([420,1100,2600][level]);const p=cam.position;mesh.position.copy(p);M.uniforms.uC.value.set((p.x%BOX+BOX)%BOX,(p.y%BY+BY)%BY,(p.z%BOX+BOX)%BOX);M.uniforms.uK.value=kuch;M.uniforms.uR.value.copy(U.uHor.value).lerp(new T.Color(1,1,1),.45)}if(mesh)mesh.visible=v;tovush(ac,jim?0:kuch*(ichkarida?.012:.05))}};
