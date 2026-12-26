"""O'yin odamlarini (static/people/) tayyor ochiq ma'lumotlardan yasaydi. O'yinni ishga tushirish uchun kerak emas.

Manbalar (hammasi CC0, ya'ni erkin foydalaniladi):
  makehumancommunity/makehuman   tana, yuz shakllari va skelet (GitHub, o'zgartirilmagan nusxa)
  makehumancommunity/mpfb2       suyaklar joyi va vaznlari (GitHub)
  ara3d-data (npm, faqat fayllari)   MakeHuman hamjamiyatining kiyim, soch va teri rasmlari

Ishlatish:
  pip install numpy pillow meshoptimizer
  python tools/people.py <makehuman> <mpfb2> <ara3d-data/package> static/people
"""
import sys,json,gzip,re,os,numpy as np
MH,MP,AD,OUT=sys.argv[1:5]
A=AD+'/assets/';M=MH+'/makehuman/data/'
def pack(f):
    b=open(A+f,'rb').read();b=gzip.decompress(b);n=int.from_bytes(b[4:8],'little');h=json.loads(b[8:8+n]);o=(8+n+7)//8*8
    # joylashuv: sarlavhadan keyin 8 ga (yoki 4 ga) tekislangan
    end=max(a['offset']+a['length']*{'F':4,'U':4}.get(a['type'][0],4)//(1 if '32' in a['type'] else 2 if '16' in a['type'] else 4) for a in h['arrays'])
    o=len(b)-end if 0<=len(b)-end-8-n<16 else 8+n
    T={'Float32Array':'<f4','Uint32Array':'<u4','Uint16Array':'<u2','Int16Array':'<i2','Uint8Array':'u1'}
    return h['meta'],{a['name']:np.frombuffer(b,T[a['type']],a['length'],o+a['offset']) for a in h['arrays']}
def obj():
    v=[];t=[];F=[];g=''
    for l in open(M+'3dobjs/base.obj'):
        p=l.split()
        if not p:continue
        if p[0]=='v':v.append([float(x) for x in p[1:4]])
        elif p[0]=='vt':t.append([float(x) for x in p[1:3]])
        elif p[0]=='g':g=p[1]
        elif p[0]=='f':F.append((g,[tuple(int(x)-1 for x in q.split('/')[:2]) for q in p[1:]]))
    return np.array(v),np.array(t),F
def target(v,name,w):
    for l in open(M+'targets/'+name+'.target'):
        if l[0]=='#' or not l.strip():continue
        p=l.split();v[int(p[0])]+=w*np.array([float(x) for x in p[1:4]])
B0,BT,BF=obj()
def human(g,race=(.6,.4),extra=()):
    v=B0.copy()
    target(v,f'macrodetails/caucasian-{g}-young',race[0]);target(v,f'macrodetails/asian-{g}-young',race[1])
    target(v,f'macrodetails/universal-{g}-young-averagemuscle-averageweight',1)
    target(v,f'macrodetails/proportions/{g}-young-averagemuscle-averageweight-idealproportions',.6)
    for n,w in extra:target(v,n,w)
    return v
BONES=['pelvis','spine_01','spine_02','spine_03','neck_01','head','clavicle_l','upperarm_l','lowerarm_l','hand_l','clavicle_r','upperarm_r','lowerarm_r','hand_r','thigh_l','calf_l','foot_l','thigh_r','calf_r','foot_r']
_w=json.load(open(MP+'/src/mpfb/data/rigs/standard/weights.game_engine.json'))['weights']
W=np.zeros((len(B0),20))
for k,L in _w.items():
    j=k if k in BONES else 'hand_'+k[-1] if re.match('index|middle|ring|pinky|thumb',k) else 'foot_'+k[-1] if k.startswith('ball') else 'pelvis' if k=='Root' else None
    if j is None:print('?',k,len(L));continue
    for i,w in L:
        if i<len(W):W[i,BONES.index(j)]+=w
_r=json.load(open(MP+'/src/mpfb/data/rigs/standard/rig.game_engine.json'));_r=_r.get('bones',_r)
cube={}
for g,f in BF:
    if g.startswith('joint'):cube.setdefault(g,set()).update(i for i,_ in f)
def joints(v):return np.array([v[list(cube[_r[b]['head']['cube_name']])].mean(0) for b in BONES])
def fit(p,v):
    m,a=p;r=a['refs'].reshape(-1,3);w=a['weights'].reshape(-1,3);o=a['offsets'].reshape(-1,3).copy()
    for k,s in enumerate(m['scale']):o[:,k]*=abs(v[s[0],k]-v[s[1],k])/s[2]
    P=(v[r]*w[...,None]).sum(1)+o;Q=(W[r]*w[...,None]).sum(1)
    return P,Q
def faces(a):
    F=[];k=0
    for n in a['faceSizes']:F.append([(int(a['faceVerts'][k+i]),int(a['faceUVs'][k+i])) for i in range(n)]);k+=4
    return F
def tris(F):
    return [t for f in F for t in([f[0],f[1],f[2]],[f[0],f[2],f[3]])[:len(f)-2] if len({t[0][0],t[1][0],t[2][0]})==3]

import meshoptimizer as mo
from PIL import Image,ImageDraw,ImageFilter
import ctypes as ct
from meshoptimizer._loader import lib as _l
_f=ct.CDLL(_l._name).meshopt_simplifyWithAttributes;_f.restype=ct.c_size_t;V=ct.c_void_p;Z=ct.c_size_t
_f.argtypes=[V,V,Z,V,Z,Z,V,Z,V,Z,V,Z,ct.c_float,ct.c_uint,V]
def simp(d,K,p,at,n):
    w=np.array([.4,.4,.4,.6,.6],np.float32);p=np.ascontiguousarray(p);at=np.ascontiguousarray(at)
    return _f(d.ctypes.data,K.ctypes.data,len(K),p.ctypes.data,len(p),12,at.ctypes.data,20,w.ctypes.data,5,None,n,.08,0,None)
TX=A+'textures/';os.makedirs(OUT,exist_ok=True)
FACES={'male':[[],[('nose/nose-scale-horiz-incr',.5),('nose/nose-hump-incr',.5),('chin/chin-width-incr',.6),('head/head-square',.35),('mouth/mouth-scale-horiz-incr',.4)],[('nose/nose-point-up',.5),('nose/nose-scale-vert-decr',.5),('chin/chin-triangle',.5),('head/head-round',.4),('mouth/mouth-upperlip-volume-incr',.5)]],
'female':[[('mouth/mouth-lowerlip-volume-incr',.3)],[('nose/nose-hump-incr',.35),('chin/chin-width-incr',.35),('head/head-oval',.5),('mouth/mouth-scale-horiz-incr',.4)],[('nose/nose-scale-vert-decr',.5),('chin/chin-triangle',.4),('head/head-round',.5),('mouth/mouth-upperlip-volume-incr',.5)]]}
SM=[('expression/units/caucasian/mouth-corner-puller',.28)]
LK={'male':dict(oddiy=('male_casualsuit06','shoes06'),koylak=('male_casualsuit03','shoes01'),nimcha=('male_casualsuit05','shoes01'),kostyum=('male_elegantsuit01','shoes01')),
'female':dict(oddiy=('female_casualsuit01','shoes06'),bluzka=('female_elegantsuit01','shoes04'),libos=('toigo_dress_with_tiered_skirt','shoes04'),kostyum=('toigo_female_double-breasted_suit','shoes04'))}
HR={'male':['short01','short02','short04'],'female':['long01','ponytail01','bob01','braid01']}
AW,AH=2048,3584
CELL={'k0':(0,0,1024),'k1':(1024,0,1024),'k2':(0,1024,1024),'k3':(1024,1024,1024),'shoes06':(768,3072,512),'shoes01':(1280,3072,512),'shoes04':(1280,3072,512),'eyes':(1792,2048,256),'brow':(1792,2304,256),'lash':(1792,2560,256),'cloth':(1792,2816,256)}
bodyF=[f for g,f in BF if g=='body'];body2=set(i for f in bodyF for i,_ in f)
def comps(F,n):
    p=list(range(n))
    def r(i):
        while p[i]!=i:p[i]=p[p[i]];i=p[i]
        return i
    for f in F:
        for i,_ in f[1:]:p[r(i)]=r(f[0][0])
    return np.array([r(i) for i in range(n)])
def normals(P,F):
    N=np.zeros_like(P)
    for f in F:
        q=[i for i,_ in f];n=np.cross(P[q[2]]-P[q[0]],P[q[-1]]-P[q[1]])
        for i in q:N[i]+=n
    return N/np.maximum(np.linalg.norm(N,axis=1),1e-9)[:,None]
_c=comps([[(t,0) for _,t in f] for f in bodyF],len(BT));_mx=np.zeros(len(BT))
for c in np.unique(_c):
    q=_c==c;_mx[q]=BT[q][:,0].min()
ISL=_mx>.6;XM=float(BT[[t for f in bodyF for _,t in f if not ISL[t]]][:,0].max())+.004;print('XM',XM)
def skinuv(u):
    # yuz bo'lagi alohida, katta; qolgani kichik katakda
    x,y=u[:,0],1-u[:,1];k={(round(float(a),6),round(float(b),6)):z for (a,b),z in ()} if 0 else None;f=np.array([_L[(a,b)] for a,b in u.tolist()])
    return np.where(f[:,None],np.stack([(x-.62)/.38*768,2048+(y-.15)/.8*1536],1),np.stack([768+x/XM*1024,2048+y*1024],1))
_L={(a,b):bool(z) for (a,b),z in zip(BT.tolist(),ISL)}
def cell(c):
    X,Y,s=CELL[c];return lambda u:np.stack([X+u[:,0]*s,Y+(1-u[:,1])*s],1)
class Mesh:
    def __init__(s):s.P=[[],[],[]];s.N=[];s.U=[];s.W=[];s.S=[];s.I=[];s.n=0;s.R=[]
    def add(s,Ps,Q,F,UV,um,slot,imp=1):
        if not F:return
        N=normals(Ps[0],F);key={};I=[]
        for f in F:
            q=[]
            for c in f:
                if c not in key:key[c]=len(key)
                q.append(key[c])
            I+=[q[0],q[1],q[2]]+([q[0],q[2],q[3]] if len(q)>3 else [])
        k=np.array(list(key));v=k[:,0]
        for j in range(3):s.P[j].append(Ps[j][v])
        s.N.append(N[v]);s.U.append(um(UV[k[:,1]]));s.W.append(Q[v]);s.S.append(slot[v] if hasattr(slot,'__len__') else np.full(len(v),slot));s.R.append((s.n,len(I),imp));s.I.append(np.array(I)+s.n);s.n+=len(v)
    def out(s,J,lods):
        P=[np.concatenate(p) for p in s.P];N=np.concatenate(s.N);U=np.concatenate(s.U);Wt=np.concatenate(s.W);S=np.concatenate(s.S)
        ix=[]
        for q in lods:
            L=[]
            for I,(_,_,imp) in zip(s.I,s.R):
                if q>=1:L.append(I);continue
                b=I.min();n=I.max()-b+1;K=(I-b).astype(np.uint32);d=np.zeros_like(K);p=P[0][b:b+n].astype(np.float32);at=np.concatenate([N[b:b+n],U[b:b+n]/2048*3],1).astype(np.float32)
                c=simp(d,K,p,at,int(len(K)*min(1,q*imp))//3*3);L.append(d[:c].astype(int)+b)
            ix.append(np.concatenate(L))
        # ishlatilgan tartib bo'yicha qayta raqamlash
        o=np.full(s.n,-1);c=0
        for I in ix[::-1]:
            for i in I:
                if o[i]<0:o[i]=c;c+=1
        r=np.argsort(np.where(o<0,1<<30,o))[:c];lo=[int(o[I].max())+1 for I in ix]
        T=np.argsort(-Wt[r],1)[:,:4];w=np.take_along_axis(Wt[r],T,1);w/=w.sum(1,keepdims=True);w8=np.round(w*255).astype(int);w8[:,0]+=255-w8.sum(1)
        b=b'';y0=J[2]
        for j,p in enumerate(P):b+=np.clip(np.round((p[r]*.1-[0,y0,0])*16000),-32767,32767).astype('<i2').tobytes()
        b+=b'\0'*(-len(b)%4)
        b+=np.concatenate([np.round(N[r]*127).astype(np.int8),S[r].astype(np.int8)[:,None]],1).tobytes()
        b+=np.round(np.clip(U[r]/[J[3],J[4]],0,1)*65535).astype('<u2').tobytes()+T.astype(np.uint8).tobytes()+w8.astype(np.uint8).tobytes()
        for I in ix:b+=o[I].astype('<u2').tobytes()
        assert c<65536
        return b,{'n':c,'i':[len(I) for I in ix]}
_fw=json.load(open(MP+'/src/mpfb/data/rigs/standard/weights.game_engine.json'))['weights']
def curl(v):
    for sd in 'lr':
        h=lambda n:v[list(cube[_r[n+'_'+sd]['head']['cube_name']])].mean(0)
        a=h('index_01')-h('pinky_01');a/=np.linalg.norm(a);wr=h('hand');dirn=h('middle_01')-wr;palm=np.cross(a,dirn)*(1 if sd=='l' else -1);
        for f,g in(('index',14),('middle',20),('ring',25),('pinky',28)):
            for j in(1,2,3):
                o=h(f'{f}_0{j}');an=np.radians(g*(1 if j<3 else .7));best=None
                w=np.zeros(len(v))
                for k in range(j,4):
                    for i,q in _fw[f'{f}_0{k}_{sd}']:
                        if i<len(w):w[i]+=q
                cs=[c for k in range(j+1,4) for c in cube[_r[f'{f}_0{k}_{sd}']['head']['cube_name']]];w[cs]=1
                p=v-o;res=[]
                for t in(an,-an):res.append(p*np.cos(t)+np.cross(a,p)*np.sin(t)+np.outer(p@a,a)*(1-np.cos(t)))
                # kaft tomoni: bosh barmoq qaysi tomonda bo'lsa
                th=h('thumb_03')-h('index_01');th-=dirn*(th@dirn)/(dirn@dirn);th-=a*(th@a)*.9
                tip=h('middle_03')-o;pick=max((0,1),key=lambda q:((res[q]-p)*w[:,None]).sum(0)@th)
                v+=(res[pick]-p)*w[:,None]
    return v
def load(f,s):return Image.open(TX+f).convert('RGBA').resize((s,s),Image.LANCZOS)
hairIm=Image.new('RGBA',(2048,2048));meta={'bones':BONES,'parent':[-1,0,1,2,3,4,3,6,7,8,3,10,11,12,0,14,15,0,17,18]};hi=0
cat=json.load(open(A+'catalog.json'));dye={o['id']:o['material'] for k in('outfits','hair') for o in cat[k]}
for g in('male','female'):
    vs=[curl(human(g,(.62,.38),FACES[g][i]+SM)) for i in range(3)];v=vs[0];J=joints(v)
    sole=min(fit(pack('proxies/shoes_shoes06.pack'),v)[0][:,1].min(),v[:13380,1].min())*.1
    atlas=Image.new('RGBA',(AW,AH),(196,150,124,255));blob=b'';G={}
    sk=Image.open(TX+f'skin_young_{"asian" if g=="male" else "caucasian"}_{g}.jpg').convert('RGB')
    mask=Image.new('L',(2048,2048));md=ImageDraw.Draw(mask)
    info=(None,None,sole,AW,AH)
    hy=J[5][1];eyeP=[fit(pack('proxies/eyes_high-poly.pack'),x) for x in vs];ey=eyeP[0][0][:,1].mean()
    for n,(kn,(oid,shoe)) in enumerate(LK[g].items()):
        m=Mesh();om,oa=pack(f'proxies/outfit_{oid}.pack');F=faces(oa);Ps=[fit((om,oa),x) for x in vs];dele=set(oa['deleteVerts'].tolist())
        if shoe:
            sm,sa=pack(f'proxies/shoes_{shoe}.pack');dele|=set(sa['deleteVerts'].tolist());Sh=[fit((sm,sa),x)[0] for x in vs]
            for S_ in Sh:
                for a_ in(16,19):
                    q=(np.sign(S_[:,0])==np.sign(J[a_][0]));t=np.clip((S_[:,1]-J[a_][1]-.05)/.4,0,1)*.24*q;S_[:,0]-=(S_[:,0]-J[a_][0])*t;S_[:,2]-=(S_[:,2]-J[a_][2])*t
            m.add(Sh,fit((sm,sa),v)[1],faces(sa),sa['uvs'].reshape(-1,2),cell(shoe),3,.35)
        if kn=='libos':
            C=comps(F,om['vertexCount']);y=Ps[0][0][:,1];keep={c for c in np.unique(C) if y[C==c].min()<0};F=[f for f in F if C[f[0][0]] in keep]
            bm,ba=pack('proxies/outfit_female_elegantsuit01.pack');BFc=faces(ba);bp=[fit((bm,ba),x) for x in vs];bc=comps(BFc,bm['vertexCount']);by=bp[0][0][:,1];kk={c for c in np.unique(bc) if by[bc==c].max()>J[4][1]-1.2};BFc=[f for f in BFc if bc[f[0][0]] in kk]
            dele={i for i in dele if v[i][1]<J[3][1]}|set(ba['deleteVerts'].tolist());m.add([p for p,_ in bp],bp[0][1],BFc,ba['uvs'].reshape(-1,2),cell('k1'),1,1)
        C=comps(F,om['vertexCount']);P=Ps[0][0];slot=np.ones(len(P),int);raw=np.asarray(Image.open(TX+dye[oid]['diffuse']).convert('L').resize((512,512)))/255;uv=oa['uvs'].reshape(-1,2);V2U={i:t for f in F for i,t in f};info2=[]
        for c in np.unique(C):
            q=np.where(C==c)[0];y=P[q,1];lum=np.mean([raw[min(511,int((1-uv[V2U[i]][1])*511)),min(511,int(uv[V2U[i]][0]*511))] for i in q if i in V2U] or [0]);s=2 if y.max()<J[3][1]+.2 else 1
            if y.max()<J[16][1]+.9:s=3
            if kn=='kostyum' and (lum>.42 or len(q)<40):s=4
            slot[q]=s;info2.append((len(q),round(float(y.min()),1),round(float(y.max()),1),round(float(lum),2),s))
        print(g,kn,info2[:14])
        m.add([p for p,_ in Ps],Ps[0][1],F,uv,cell('k%d'%n),slot,{'libos':.3,'kostyum':.45}.get(kn,1))
        BFk=[f for f in bodyF if not all(i in dele for i,_ in f)]
        # og'iz ichi va ko'rinmaydigan qismlar ham qisqaradi
        for f in BFk:md.polygon([(BT[t][0]*2048,(1-BT[t][1])*2048) for _,t in f],fill=255)
        head=[f for f in BFk if min(v[i][1] for i,_ in f)>J[4][1]-.35];rest=[f for f in BFk if f not in head] if 0 else [f for f in BFk if min(v[i][1] for i,_ in f)<=J[4][1]-.35]
        for part,im in((head,.9),(rest,.55)):m.add(vs,W,part,BT,skinuv,0,im)
        em,ea=pack('proxies/eyes_high-poly.pack');m.add([p for p,_ in eyeP],eyeP[0][1],faces(ea),ea['uvs'].reshape(-1,2),cell('eyes'),4,.6)
        for f,c in(('eyebrows_eyebrow0%s'%('08' if g=='male' else '01'),'brow'),('eyelashes_eyelashes0%d'%(1 if g=='male' else 3),'lash')):
            pm,pa=pack(f'proxies/{f}.pack');q=[fit((pm,pa),x) for x in vs];m.add([p+[0,0,.012] for p,_ in q],q[0][1],faces(pa),pa['uvs'].reshape(-1,2),cell(c),5,1)
        b,h=m.out(info,[.62,.27]);h['o']=len(blob);blob+=b;G[kn]=h;print('  ',h)
        t=load(dye[oid]['dye'],1024)
        if 'female_casual' in oid:
            d=ImageDraw.Draw(t);px=t.getpixel((600,150));d.ellipse([610,140,905,385],fill=px)
        if 'casualsuit06' in oid:
            d=ImageDraw.Draw(t);px=t.getpixel((560,300));d.rectangle([200,90,320,190],fill=px);d.rectangle([420,90,640,210],fill=px)
        atlas.paste(t.convert('RGB'),CELL['k%d'%n][:2])
    for hn in HR[g]:
        m=Mesh();pm,pa=pack(f'proxies/hair_{hn}.pack');p,q=fit((pm,pa),v);x,y=hi%3*683,hi//3*683;hi+=1
        m.add([fit((pm,pa),x)[0] for x in vs],q,faces(pa),pa['uvs'].reshape(-1,2),lambda u:np.stack([x+u[:,0]*682,y+(1-u[:,1])*682],1),6,1);t=load(dye[hn]['dye'],682);z=np.asarray(t).astype(float).copy();al=z[...,3:]/255;bl=np.asarray(Image.fromarray((np.concatenate([z[...,:3]*al,z[...,3:]],2)).astype(np.uint8)).filter(ImageFilter.BoxBlur(9))).astype(float);bc=bl[...,:3]/np.maximum(bl[...,3:]/255,.02);mc=(z[...,:3]*al).sum((0,1))/al.sum();z[...,:3]=np.where(al>.75,z[...,:3],np.where(bl[...,3:]>30,np.minimum(bc,255),mc));t=Image.fromarray(z.astype(np.uint8));hairIm.paste(t,(x,y))
        b,h=m.out((None,None,sole,2048,2048),[1,.4]);h['o']=len(blob);blob+=b;G['soch_'+hn]=h;print('  ',hn,h)
    # ro'mol: bosh markazidan nur tashlab olingan silliq qobiq, pastda yelkaga tushadi. Yuz ochig'ini o'yindagi shader kesadi
    arm=W[:,[7,8,9,11,12,13]].sum(1);TR=np.array([[i for i,_ in t] for t in tris([f for f in bodyF if all(arm[i]<.3 and v[i][1]>J[3][1] for i,_ in f)])])
    A_,B_,C_=v[TR[:,0]],v[TR[:,1]],v[TR[:,2]];E1,E2=B_-A_,C_-A_
    def ray(o,d):
        h=np.cross(d,E2);a=(E1*h).sum(1);ok=np.abs(a)>1e-9;f=1/np.where(ok,a,1);s_=o-A_;u=f*(s_*h).sum(1);q=np.cross(s_,E1);w=f*(q@d);t=f*(E2*q).sum(1);k=ok&(u>=-1e-6)&(w>=-1e-6)&(u+w<=1+1e-6)&(t>0);return t[k].max() if k.any() else np.nan
    n_=56;hc=np.array([0,ey+.02,(eyeP[0][0][:,2].max()+v[:13380][v[:13380,1]>J[5][1]][:,2].min())/2]);rows=[]
    ph=np.radians(np.linspace(90,-46,20));nk=J[4][1]
    for p_ in ph:
        rows.append([hc+(lambda d:d*(ray(hc,d)+.17))(np.array([np.sin(t)*np.cos(p_),np.sin(p_),np.cos(t)*np.cos(p_)])) for t in np.arange(n_)/n_*2*np.pi])
    R_=np.array(rows);last=R_[-1];ax=np.array([0,0,J[4][2]+.05]);low=[]
    for k_,yy in enumerate(np.linspace(last[:,1].mean()-.12,nk-.95,9)):
        L_=[]
        for t in np.arange(n_)/n_*2*np.pi:
            d=np.array([np.sin(t),0,np.cos(t)]);q=ray(np.array([0,yy,ax[2]]),d);L_.append(np.array([0,yy,ax[2]])+d*(max(np.nan_to_num(q,nan=.6),.62)+.2+.03*k_))
        low.append(L_)
    R_=np.concatenate([R_,np.array(low)])
    for _ in range(7):
        z=(np.roll(R_,1,1)+np.roll(R_,-1,1)+R_*2)/4;z[1:-1]=(z[1:-1]*2+z[2:]+z[:-2])/4;z[0]=z[0].mean(0);R_=z
    # silliqlashdan keyin ham tanadan tashqarida qolsin, pastiga burmalar
    for a_ in range(len(R_)):
        for b_ in range(n_):
            d=R_[a_,b_]-hc;dn=np.linalg.norm(d)
            if a_<20 and a_>0:
                q=ray(hc,d/dn);
                if dn<q+.09:R_[a_,b_]=hc+d/dn*(q+.09)
    # yelkaga silliq tushsin: radiuslar tekislanadi, keyin burma beriladi
    o_=np.array([0,0,ax[2]]);lo=R_[20:]-o_;an=np.arctan2(lo[:,:,0],lo[:,:,2]);rd=np.hypot(lo[:,:,0],lo[:,:,2])
    for a_ in range(len(rd)):
        w_=(a_+1)/9
        for b_ in range(n_):q=float(np.nan_to_num(ray(np.array([0,lo[a_,b_,1],ax[2]]),np.array([np.sin(an[a_,b_]),0,np.cos(an[a_,b_])])),nan=0));rd[a_,b_]=max(rd[a_,b_],min(q,1.3)+.3+.25*w_)
    for _ in range(3):rd=np.maximum(rd,np.maximum(np.roll(rd,1,1),np.roll(rd,-1,1))*.985)
    for _ in range(14):
        z=(np.roll(rd,1,1)+np.roll(rd,-1,1)+rd*2)/4;z[1:-1]=(z[1:-1]*2+z[2:]+z[:-2])/4;rd=z
    top=np.hypot(R_[19,:,0],R_[19,:,2]-ax[2])
    for a_ in range(len(rd)):w_=(a_+1)/9;k_=min(1,(a_+1)/4);r_=(top*(1-k_)+rd[a_]*k_)+.05*w_*np.sin(np.arange(n_)/n_*2*np.pi*9+a_*.35);R_[20+a_,:,0]=np.sin(an[a_])*r_;R_[20+a_,:,2]=ax[2]+np.cos(an[a_])*r_
    P_=R_.reshape(-1,3);nr=len(R_);Q_=np.zeros((len(P_),20));yy=P_[:,1];h_=np.clip((yy-nk-.25)/.9,0,1);lo_=np.clip((nk+.25-yy)/.8,0,1);Q_[:,5]=h_;Q_[:,3]=lo_;Q_[:,4]=np.maximum(0,1-h_-lo_)
    F_=[[(a_*n_+b_,0),((a_+1)*n_+b_,0),((a_+1)*n_+(b_+1)%n_,0),(a_*n_+(b_+1)%n_,0)] for a_ in range(nr-1) for b_ in range(n_)]
    if (normals(P_,F_)*(P_-hc)).sum()<0:F_=[f[::-1] for f in F_]
    m=Mesh();m.add([P_]*3,Q_,F_,np.zeros((1,2)),lambda u:np.tile([1920.,2944.],(len(u),1)),7,1);b,h=m.out(info,[1,.45]);h['o']=len(blob);blob+=b;G['romol']=h
    # terining faqat ko'rinadigan qismi atlasga tushadi
    sk=Image.composite(sk,Image.new('RGB',sk.size,(200,152,126)),mask.filter(ImageFilter.MaxFilter(21)))
    atlas.paste(sk.crop((int(.62*2048),int(.15*2048),2048,int(.95*2048))).resize((768,1536),Image.LANCZOS),(0,2048));atlas.paste(sk.crop((0,0,int(XM*2048),2048)).resize((1024,1024),Image.LANCZOS),(768,2048))
    for c,f in(('shoes06','outfit_shoes06.jpg'),(LK[g]['koylak'][1],'outfit_shoes01.jpg') if g=='male' else ('shoes04','outfit_shoes04.jpg'),('eyes','eyes_brown.png')):atlas.paste(load(f,CELL[c][2]) if c=='eyes' else load(f,CELL[c][2]).convert('RGB'),CELL[c][:2])
    for c,f in(('brow','eyebrows_eyebrow0%s.png'%('08' if g=='male' else '01')),('lash','eyelashes_eyelashes0%d.png'%(1 if g=='male' else 3))):
        t=load(f,256);z=Image.new('RGBA',(256,256),(24,16,12,0));z.putalpha(t.split()[3]);atlas.paste(z,CELL[c][:2])
    atlas.paste((235,235,235,255),(1792,2816,2048,3072))
    atlas.save(f'{OUT}/{g[0]}.webp',quality=86,method=6,exact=True);open(f'{OUT}/{g[0]}.bin','wb').write(blob)
    meta[g[0]]={'g':G,'j':[[round(float(x),4) for x in (q*.1-[0,sole,0])] for q in J],'top':round(float(v[:13380,1].max()*.1-sole),4),'eye':[round(float(ey*.1-sole),4),round(float(eyeP[0][0][:,2].max()*.1),4)],'zb':round(float(v[:13380][v[:13380,1]>J[5][1]][:,2].min()*.1),4)}
hairIm.save(f'{OUT}/soch.webp',quality=84,method=6,exact=True);json.dump(meta,open(f'{OUT}/p.json','w'),separators=(',',':'))
