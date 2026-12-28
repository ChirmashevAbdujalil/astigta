// Binolardagi mayda buyumlar: konditsioner, antenna, hisoblagich, quyosh paneli... Shakllari Blenderda tayyorlangan (tools/buyum.py → static/buyum/).
import * as T from 'three';
import {uNight} from './bino.js';
const[D,J]=await Promise.all(['bin','json'].map(async k=>{const r=await fetch('buyum/b.'+k);if(!r.ok)throw Error('buyum/b.'+k+' '+r.status);return k=='bin'?r.arrayBuffer():r.json()}));
// rang ildiz ostida saqlangan (aniqroq), to'rtinchi son — yaltiroqlik
const M=new T.MeshStandardMaterial({roughness:.8,metalness:0});M.onBeforeCompile=s=>{s.uniforms.uNight=uNight;
s.vertexShader='attribute vec4 aK;attribute float aY;varying vec4 vK;varying float vY;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvK=vec4(aK.rgb*aK.rgb,aK.a);vY=aY;');
s.fragmentShader='uniform float uNight;varying vec4 vK;varying float vY;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=vK.rgb;').replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.88,.12,vK.a);').replace('#include <emissivemap_fragment>','if(vY>.5&&vK.a>.65)totalEmissiveRadiance+=vec3(1.,.72,.38)*uNight*2.4;')};M.customProgramCacheKey=()=>'asti-buyum';
const G={};for(const[k,[o,n,m]]of Object.entries(J)){const g=G[k]=new T.BufferGeometry,p=new Int16Array(D,o,n*4),P=new Float32Array(n*3);for(let i=0;i<n;i++)for(let j=0;j<3;j++)P[i*3+j]=p[i*4+j]/1000;
g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Int8Array(D,o+n*8,n*4),4),3,0,true));g.setAttribute('aK',new T.BufferAttribute(new Uint8Array(D,o+n*12,n*4),4,true));g.setAttribute('aY',new T.BufferAttribute(new Uint8Array(n).fill(k=='chiroq'?1:0),1));g.setIndex(new T.BufferAttribute(new Uint16Array(D,o+n*16,m),1))}
const SOYA={kondi:1,likop:1,panel:1,bak:1,mori:1,soyabon:1,antenna:1},m4=new T.Matrix4,q=new T.Quaternion,Y=new T.Vector3(0,1,0),p=new T.Vector3,s3=new T.Vector3;
// L: [nomi, x, y, z, burilish, kattalik]
export function buyumlar(L,g,X0,Z0,level=2){const by={};for(const b of L)if(level>1||SOYA[b[0]])(by[b[0]]??=[]).push(b);for(const k in by){const l=by[k],o=new T.InstancedMesh(G[k],M,l.length);l.forEach(([,x,y,z,a,s=1],i)=>o.setMatrixAt(i,m4.compose(p.set(x-X0,y,z-Z0),q.setFromAxisAngle(Y,a),s3.set(s,s,s))));o.castShadow=level>1&&!!SOYA[k];o.receiveShadow=true;o.computeBoundingSphere();g.add(o)}}
