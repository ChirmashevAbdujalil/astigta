// Shader namunalari: o'yin davomida kech uchraydigan materiallar yuklash paytida tayyorlanadi (warm, rehearse), shunda telefon
// yangi joyga yaqinlashganda yoki birinchi mashina, daraxt, buyum ko'ringanda qotmaydi. Sahnada turishi material shaderini xotirada ham ushlab turadi.
import * as T from 'three';
import {NAMUNA} from './nishon.js';
import {yaqinM,bargM,leafM} from './daraxt.js';
import {buyumM} from './buyum.js';
import {kochaM,LM} from './kocha.js';
export const namuna=new T.Group;namuna.visible=false;namuna.position.y=-60;
const g=new T.PlaneGeometry(1,1);for(const[n,k]of[['color',3],['aK',4],['aT',4],['aY',1]])g.setAttribute(n,new T.BufferAttribute(new Float32Array(4*k).fill(n=='color'?1:0),k));
const g1=g.clone();g1.setAttribute('aK',new T.BufferAttribute(new Float32Array(4),1));
const rasm=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);rasm.colorSpace=T.SRGBColorSpace;rasm.needsUpdate=true;const burma=new T.DataTexture(new Uint8Array([128,128,255,255]),1,1);burma.needsUpdate=true;
// nusxa: 0 — yakka, 1 — instansiya, 2 — rangli instansiya
const qosh=(m,nusxa=0,G=g)=>{let o;if(nusxa){o=new T.InstancedMesh(G,m,1);o.setMatrixAt(0,new T.Matrix4);if(nusxa>1)o.setColorAt(0,new T.Color(1,1,1))}else o=new T.Mesh(G,m);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;namuna.add(o)},S=q=>new T.MeshStandardMaterial(q);
for(const m of NAMUNA)qosh(m,0,g1);
for(const m of[yaqinM,bargM,leafM])qosh(m,2);
qosh(buyumM);qosh(buyumM,1);qosh(buyumM,2);qosh(kochaM);qosh(new T.MeshLambertMaterial,2);qosh(new T.MeshLambertMaterial({map:rasm}));
qosh(S({map:rasm}));qosh(S({map:rasm}),1);qosh(S({map:rasm,normalMap:burma}),1);qosh(S({map:rasm,normalMap:burma,alphaTest:.45,side:T.DoubleSide}),1);
qosh(S({map:rasm,emissiveMap:rasm,emissive:0xffffff,alphaTest:.42}));
{const l=new T.LineSegments(g,LM);l.frustumCulled=false;namuna.add(l)}
