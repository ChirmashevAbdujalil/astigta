// Qahramon tanlash: jins, tayyor obrazlar va aylanib turadigan 3D ko'rinish. Ro'yxatdan o'tishda va birinchi kirishda ishlaydi.
import * as T from 'three';
import {person,redress,move,tick,lod} from './people.js';
import {OBRAZ,look} from './shop.js';
const $=i=>document.getElementById(i);
export function makePicker(R,world){const S=new T.Scene,cam=new T.PerspectiveCamera(26,.7,.1,20),box=$('pick'),cv=$('pcv'),ctx=cv.getContext('2d');S.background=new T.Color(0x33445c);
S.add(new T.HemisphereLight(0xe6f0ff,0x6d6558,1.7));const L=(c,i,x,y,z)=>{const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);S.add(l)};L(0xfff0dc,2.7,2,3,4);L(0xa8c8ff,1.6,-3,2,-2);
const fl=new T.Mesh(new T.CircleGeometry(1.5,48).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x52647e,roughness:.9}));S.add(fl);
const mk=o=>{const g=new T.Group;S.add(g);const m=person(g,o);lod(m,0);move(m,0,0);return m};let P=null,sex='',n=0,rot=.35,drag=null,cur='';
const wear=()=>sex?{jins:sex,...OBRAZ[sex][n][1]}:null;
function draw(){box.querySelectorAll('[name=gender]').forEach(r=>r.checked=r.value==sex);$('pob').replaceChildren(...(sex?OBRAZ[sex]:[]).map(([t],i)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-pressed',i==n);b.onclick=()=>{n=i;draw()};return b}));$('pobt').hidden=!sex;
if(!P)return;const w=wear(),k=JSON.stringify(w);if(k!=cur){cur=k;if(w)redress(P[0],look(w));else{redress(P[0],look({jins:'erkak',...OBRAZ.erkak[0][1]}));redress(P[1],look({jins:'ayol',...OBRAZ.ayol[0][1]}))}}}
box.onchange=e=>{if(e.target.name=='gender'){sex=e.target.value;n=0;draw()}};cv.onpointerdown=e=>{drag=e.clientX;cv.setPointerCapture(e.pointerId)};cv.onpointermove=e=>{if(drag!=null){rot+=(e.clientX-drag)*.012;drag=e.clientX}};cv.onpointerup=cv.onpointercancel=()=>drag=null;
{const g=box.querySelector('[name=gender]:checked');if(g){sex=g.value;draw()}}// o'yin yuklanguncha tanlangan jins
return{get wear(){return wear()},reset(s=''){sex=s;n=0;draw()},
// asosiy renderer oldin shu kichik sahnani chizadi, rasm nusxalanadi, keyin o'yin kadri ustidan chiziladi
frame(dt){if(!box.offsetParent)return;const r=cv.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>innerHeight)return;if(!P){P=[mk(look({jins:'erkak'})),mk(look({jins:'ayol'}))];cur='';draw()}
const d=R.getPixelRatio(),W=R.domElement.width,H=R.domElement.height,w=Math.min(W,Math.round(r.width*Math.max(1.5,d))),h=Math.min(H,Math.round(w*r.height/r.width));if(cv.width!=w||cv.height!=h){cv.width=w;cv.height=h}
if(drag==null)rot+=dt*.35*(sex?1:0);const two=!sex;P[1].g.visible=two;P[0].g.position.x=two?-.36:0;P[1].g.position.x=.36;P[0].g.rotation.y=two?.25:rot;P[1].g.rotation.y=-.25;for(const m of P)if(m.g.visible)tick(m,dt);
cam.aspect=w/h;const f=two?Math.max(4.3,1.75/(cam.aspect*.46)):4.3;cam.position.set(0,1.15,f);cam.lookAt(0,.87,0);cam.updateProjectionMatrix();S.environment=world.environment;
const tm=R.toneMapping,rt=R.getRenderTarget(),e=R.toneMappingExposure;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1;R.setRenderTarget(null);R.setViewport(0,0,w/d,h/d);R.setScissor(0,0,w/d,h/d);R.setScissorTest(true);R.render(S,cam);ctx.drawImage(R.domElement,0,H-h,w,h,0,0,w,h);R.setScissorTest(false);R.setViewport(0,0,W/d,H/d);R.toneMapping=tm;R.toneMappingExposure=e;R.setRenderTarget(rt)}}}
