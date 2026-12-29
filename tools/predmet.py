"""Suratga olingandek buyumlar (static/predmet/): Poly Haven modellari, CC0. O'yin uchun yengillashtiriladi.

  pip install numpy pillow meshoptimizer
  python tools/predmet.py XOM static/predmet [nom ...]

XOM/<nom>/m.gltf — Poly Haven'dan olingan 1k glTF. Natija: <nom>.bin (shakl), <nom>-<i>.webp (rang, soyasi singdirilgan), <nom>-<i>n.webp (relyef), p.json.
Bitta buyumning bo'laklari material bo'yicha qo'shiladi, uchburchaklari kattaligiga qarab kamaytiriladi. O'rtasi x=z=0, tagi y=0.
"""
import json,os,sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np, meshoptimizer as mo
from PIL import Image
RAW,OUT=sys.argv[1:3];os.makedirs(OUT,exist_ok=True)
CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def quat(q):
    x,y,z,w=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def one(name):
    d=f'{RAW}/{name}/';g=json.load(open(d+'m.gltf'));B=[open(d+b['uri'],'rb').read() for b in g['buffers']]
    def acc(i):
        a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];t=np.dtype(CT[a['componentType']]);n=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',t.itemsize*n)
        r=np.ndarray((a['count'],n),t,B[v['buffer']],o,(st,t.itemsize));return np.array(r)
    M={}
    def go(i,m):
        n=g['nodes'][i];l=np.eye(4)
        if 'matrix' in n:l=np.array(n['matrix']).reshape(4,4).T
        else:l[:3,:3]=quat(n.get('rotation',[0,0,0,1]))*np.array(n.get('scale',[1,1,1]));l[:3,3]=n.get('translation',[0,0,0])
        m=m@l
        if 'mesh' in n:
            for p in g['meshes'][n['mesh']]['primitives']:
                A=p['attributes'];P=acc(A['POSITION']).astype(float)@m[:3,:3].T+m[:3,3];N=acc(A['NORMAL']).astype(float)@np.linalg.inv(m[:3,:3]);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
                M.setdefault(p.get('material',0),[]).append((P,N,acc(A['TEXCOORD_0']).astype(float),acc(p['indices'])[:,0].astype(np.uint32)))
        for c in n.get('children',[]):go(c,m)
    for r in g['scenes'][g.get('scene',0)]['nodes']:go(r,np.eye(4))
    mats=g.get('materials',[{}]);M={k:v for k,v in M.items() if mats[k].get('alphaMode')!='BLEND'} or M   # shishalar tashlab ketiladi
    allp=np.concatenate([p for L in M.values() for p,*_ in L]);lo,hi=allp.min(0),allp.max(0);sz=hi-lo;big=sz.max();c=np.array([(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2])
    tot=sum(len(i) for L in M.values() for *_,i in L)//3;leaf='plant' in name or 'aquatica' in name or 'calathea' in name
    bud=(7000 if leaf else 700 if big<.3 else 1600 if big<.8 else 3000);R=512 if big>.35 else 256;out=[];blob=b'';sc=32000/max(big,.01)
    for j,(k,L) in enumerate(sorted(M.items())):
        o=0;I=[]
        for q in L:I.append(q[3]+o);o+=len(q[0])
        P=np.concatenate([q[0] for q in L])-c;N=np.concatenate([q[1] for q in L]);U=np.concatenate([q[2] for q in L]);I=np.concatenate(I).astype(np.uint32);want=max(90,int(bud*len(I)/3/tot))*3;PF=P.astype(np.float32).copy()
        if len(I)>want:
            for err in(.02,.08,.3):
                D=np.zeros(len(I),np.uint32);n=mo.simplify(D,I,PF,index_count=len(I),vertex_count=len(PF),target_index_count=want,target_error=err)
                if n<=want*1.35:break
            if n>want*1.6 and not leaf:n=mo.simplify_sloppy(D,I,PF,index_count=len(I),vertex_count=len(PF),target_index_count=want,target_error=1.)
            I=D[:n]
        u,inv=np.unique(I,return_inverse=True);P,N,U=P[u],N[u],U[u];U-=np.floor(U.min(0));um=max(1.,float(U.max()));n=len(P);assert n<65536
        mt=mats[k];pb=mt.get('pbrMetallicRoughness',{});im=lambda t:Image.open(d+g['images'][g['textures'][t['index']]['source']]['uri'])
        al=mt.get('alphaMode','OPAQUE')!='OPAQUE';co=im(pb['baseColorTexture']) if 'baseColorTexture' in pb else Image.new('RGB',(8,8),tuple(int(255*x**(1/2.2)) for x in pb.get('baseColorFactor',[.8,.8,.8,1])[:3]))
        co=co.convert('RGBA' if al else 'RGB').resize((min(R,co.width),)*2,Image.LANCZOS);ro,me=pb.get('roughnessFactor',1),pb.get('metallicFactor',1)
        if 'metallicRoughnessTexture' in pb:
            a=np.asarray(im(pb['metallicRoughnessTexture']).convert('RGB').resize(co.size,Image.LANCZOS)).astype(float)/255;ro,me=float(a[...,1].mean()),float(a[...,2].mean())
            if 'occlusionTexture' in mt and a[...,0].mean()>.05:
                x=np.asarray(co).astype(float).copy();x[...,:3]*=(.35+.65*a[...,:1]);co=Image.fromarray(x.clip(0,255).astype('u1'),co.mode)
        co.save(f'{OUT}/{name}-{j}.webp',quality=78,method=6);nm=0
        if 'normalTexture' in mt and big>.3:im(mt['normalTexture']).convert('RGB').resize((R//(1 if big>.8 else 2),)*2,Image.LANCZOS).save(f'{OUT}/{name}-{j}n.webp',quality=72,method=6);nm=1
        b=np.concatenate([np.round(P*sc),np.zeros((n,1))],1).astype('<i2').tobytes()+np.concatenate([np.round(N*127),np.zeros((n,1))],1).astype('i1').tobytes()+np.round(U/um*65535).astype('<u2').tobytes()+inv.astype('<u2').tobytes();b+=b'\0'*(-len(b)%4)
        out.append([len(blob),n,len(inv),round(um,4),round(ro,2),round(me,2),nm,int(al)]);blob+=b
    open(f'{OUT}/{name}.bin','wb').write(blob);return name,{'s':round(1/sc,9),'o':[round(float(x),3) for x in sz],'q':out}
if __name__=='__main__':
    L=sys.argv[3:] or sorted(x for x in os.listdir(RAW) if os.path.exists(f'{RAW}/{x}/ok'))
    with ProcessPoolExecutor() as x:J=dict(x.map(one,L))
    p=OUT+'/p.json';old=json.load(open(p)) if os.path.exists(p) and sys.argv[3:] else {};old.update(J);json.dump(old,open(p,'w'),separators=(',',':'))
    for n,m in J.items():print(n,m['o'],sum(q[2] for q in m['q'])//3,len(m['q']),end=' | ')
    print(sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT))//1024,'KB')
