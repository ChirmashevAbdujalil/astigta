"""Odam harakatlari (static/people/h.bin, h.json): Quaternius, Universal Animation Library 1 va 2 (Standard), CC0.

  1) UAL1_Standard.fbx va UAL2_Standard.fbx ni Blenderda glTF ga o'girish (export_animation_mode='ACTIONS')
  2) python tools/harakat.py u1.gltf u2.gltf static/people

Manba skeletidagi har bir bo'g'imning tinch holatdan burilishi bizning skeletga ko'chiriladi: avval suyak yo'nalishlari
tekislanadi, keyin burilish qo'yiladi. Oyoq yerdan ko'tarilib yoki botib qolmasligi uchun chanoq balandligi har kadrda to'g'rilanadi.
h.bin: har kadrda 20 ta suyakning burilishi (int16 x4) va chanoq siljishi (int16 x3, chanoq balandligiga nisbatan).
"""
import json,sys,os
import numpy as np
FPS=20
# o'yindagi nom: (fayl, manba nomi, aylanadimi)
CL={'tur':(0,'Idle_Loop',1),'gap':(0,'Idle_Talking_Loop',1),'yur':(0,'Walk_Loop',1),'yurish2':(0,'Walk_Formal_Loop',1),'yugur':(0,'Jog_Fwd_Loop',1),'chop':(0,'Sprint_Loop',1),
'otir':(0,'Sitting_Idle_Loop',1),'otirgap':(0,'Sitting_Talking_Loop',1),'tuzat':(0,'Fixing_Kneeling',1),'ol':(0,'PickUp_Table',0),'teg':(0,'Interact',0),'itar':(0,'Push_Loop',1),'raqs':(0,'Dance_Loop',1),
'qol':(1,'Idle_FoldArms_Loop',1),'yoq':(1,'Idle_No_Loop',1),'ha':(1,'Yes',0),'telefon':(1,'Idle_TalkingPhone_Loop',1),'kotar':(1,'Walk_Carry_Loop',1),
'sugor':(1,'Farm_Watering',0),'ek':(1,'Farm_PlantSeed',0),'ter':(1,'Farm_Harvest',0),'chop_daraxt':(1,'TreeChopping_Loop',1)}
def mul(a,b):
    ax,ay,az,aw=np.moveaxis(a,-1,0);bx,by,bz,bw=np.moveaxis(b,-1,0)
    return np.stack([aw*bx+ax*bw+ay*bz-az*by,aw*by-ax*bz+ay*bw+az*bx,aw*bz+ax*by-ay*bx+az*bw,aw*bw-ax*bx-ay*by-az*bz],-1)
inv=lambda q:q*np.array([-1,-1,-1,1.])
def rot(q,v):
    u=q[...,:3];t=2*np.cross(u,np.broadcast_to(v,u.shape));return v+q[...,3:]*t+np.cross(u,t)
def arc(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);q=np.append(np.cross(a,b),1+a@b);return q/np.linalg.norm(q)
class Src:
    def __init__(s,p):
        g=s.g=json.load(open(p));s.b=np.fromfile(os.path.join(os.path.dirname(p),g['buffers'][0]['uri']),np.uint8)
        N=g['nodes'];s.par=[-1]*len(N)
        for i,n in enumerate(N):
            for c in n.get('children',[]):s.par[c]=i
        s.ix={n.get('name',''):i for i,n in enumerate(N)};s.order=[]
        def go(i):
            s.order.append(i)
            for c in N[i].get('children',[]):go(c)
        for r in g['scenes'][0]['nodes']:go(r)
    def acc(s,i):
        a=s.g['accessors'][i];v=s.g['bufferViews'][a['bufferView']];n={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']]
        assert a['componentType']==5126
        return np.frombuffer(s.b,'<f4',a['count']*n,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n).astype(float)
    def clip(s,name,fps=FPS):
        a=next(a for a in s.g['animations'] if a['name'].split('|')[-1]==name);t0=min(s.acc(q['input'])[0,0] for q in a['samplers']);T=max(s.acc(q['input'])[-1,0] for q in a['samplers'])-t0;n=max(2,round(T*fps)+1);t=np.linspace(0,T,n)
        N=s.g['nodes'];Q={i:np.tile(np.array(N[i].get('rotation',[0,0,0,1.])),(n,1)) for i in s.order};P={i:np.tile(np.array(N[i].get('translation',[0,0,0.])),(n,1)) for i in s.order}
        for c in a['channels']:
            q=a['samplers'][c['sampler']];x=s.acc(q['input'])[:,0]-t0;y=s.acc(q['output']);i=c['target']['node'];w=c['target']['path']
            if w=='scale':continue
            if w=='rotation':
                y=y.copy()
                for k in range(1,len(y)):
                    if y[k]@y[k-1]<0:y[k]*=-1
            v=np.stack([np.interp(t,x,y[:,k]) for k in range(y.shape[1])],1)
            if w=='rotation':Q[i]=v/np.linalg.norm(v,axis=1,keepdims=True)
            else:P[i]=v
        GQ={};GP={}
        for i in s.order:
            p=s.par[i]
            if p<0:
                y=np.tile([0,1.,0,0],(n,1));GQ[i],GP[i]=mul(y,Q[i]),rot(y,P[i])   # FBX orqaga qaragan: yarim aylana
            else:GQ[i]=mul(GQ[p],Q[i]);GP[i]=GP[p]+rot(GQ[p],P[i])
        return GQ,GP,T
def ramka(d,n):
    d=d/np.linalg.norm(d);n=n-d*(n@d);n/=np.linalg.norm(n);return np.stack([d,n,np.cross(d,n)],1)
def dan(m):
    w=np.sqrt(max(0,1+m[0,0]+m[1,1]+m[2,2]))/2;return np.array([m[2,1]-m[1,2],m[0,2]-m[2,0],m[1,0]-m[0,1],4*w*w])/(4*w)
KAFT=np.array([1,-.3,0])   # o'ng kaftning tinch holatdagi yuzi
def quloqqa(G,J,B,par):
    """Telefon: o'ng bilakni quloq yoniga olib boradi, kaft boshga qaraydi."""
    U,F,H,hd=[B.index(b) for b in('upperarm_r','lowerarm_r','hand_r','head')];dh=J[H]-J[F]
    for k in range(len(G)):
        g=G[k];r1=lambda q,v:rot(q[None],v[None])[0];p=np.zeros((20,3))
        for b in range(1,20):p[b]=p[par[b]]+r1(g[par[b]],J[b]-J[par[b]])
        m=p[hd]+r1(g[hd],np.array([-.135,-.03,.03]));a,c=J[F]-J[U],J[H]-J[F];la,lc=np.linalg.norm(a),np.linalg.norm(c);v=m-p[U];d=min(np.linalg.norm(v),la+lc-.01);v/=np.linalg.norm(v)
        x=(la*la-lc*lc+d*d)/(2*d);h=np.sqrt(max(0,la*la-x*x));t=np.array([-.55,-1,.1]);t-=v*(t@v);t/=np.linalg.norm(t);e=p[U]+v*x+t*h
        for i,o,q in((U,a,e-p[U]),(F,c,m-e)):g[i]=mul(arc(r1(g[i],o),q),g[i])
        g[H]=dan(ramka(r1(g[hd],np.array([.22,1,-.12])),r1(g[hd],np.array([1,-.1,0])))@ramka(dh,KAFT).T)
TIK={'tur','gap','qol','yoq','ha','telefon','teg','sugor'}
def oyoq(G,hip,J,B,par):
    """To'plamdagi turish jangovar: oyoqlar keng, tizza bukik. Tovonlarni yaqinlashtirib, tizzani to'g'rilaydi."""
    r1=lambda q,v:rot(q[None],v[None])[0]
    for k in range(len(G)):
        g=G[k];h=J[0]+hip[k]*J[0,1];T={}
        for d in 'lr':
            a,b,c=[B.index(f'{n}_{d}') for n in('thigh','calf','foot')];A=h+r1(g[0],J[a]-J[0]);K=A+r1(g[a],J[b]-J[a]);T[d]=[a,b,c,A,K,K+r1(g[b],J[c]-J[b])]
        z=(T['l'][5][2]+T['r'][5][2])/2;up=1e9
        for d in 'lr':
            a,b,c,A,K,F=T[d];s=1 if d=='l' else -1;F=np.array([s*(.075+.25*max(0,abs(F[0])-.075)),F[1],h[2]+(F[2]-z)*.42]);T[d][5]=F;L=(np.linalg.norm(J[b]-J[a])+np.linalg.norm(J[c]-J[b]))*.992;up=min(up,F[1]+np.sqrt(L*L-(A[0]-F[0])**2-(A[2]-F[2])**2)-A[1])
        hip[k,1]+=up/J[0,1]
        for d in 'lr':
            a,b,c,A,K,F=T[d];A=A+np.array([0,up,0]);u,w=J[b]-J[a],J[c]-J[b];la,lc=np.linalg.norm(u),np.linalg.norm(w);v=F-A;D=min(np.linalg.norm(v),la+lc-1e-4);v/=np.linalg.norm(v);x=(la*la-lc*lc+D*D)/(2*D);t=np.array([.12*(1 if d=='l' else -1),0,1.]);t-=v*(t@v);t/=np.linalg.norm(t);e=A+v*x+t*np.sqrt(max(0,la*la-x*x))
            g[a]=mul(arc(r1(g[a],u),e-A),g[a]);g[b]=mul(arc(r1(g[b],w),F-e),g[b])
def main():
    u=[Src(p) for p in sys.argv[1:3]];OUT=sys.argv[3];pj=json.load(open(OUT+'/p.json'));B=pj['bones'];par=pj['parent'];J=np.array(pj['m']['j'],float);J2=np.array(pj['f']['j'],float);nx={'head':'Head'}
    meta={};out=[]
    for name,(k,src,loop) in CL.items():
        s=u[k];ix=[s.ix[nx.get(b,b)] for b in B];RQ,RP,_=s.clip('A_TPose');rq=np.array([RQ[i][0] for i in ix]);rp=np.array([RP[i][0] for i in ix]);GQ,GP,T=s.clip(src)
        if name=='tur':assert rp[B.index('foot_l')][0]>0 and RP[s.ix['ball_l']][0][2]>rp[B.index('foot_l')][2],'yo‘nalish: +Z oldinga, +X chapga'
        A=np.tile([0,0,0,1.],(20,1))
        def align(b,c,base=None):
            i,j=B.index(b),B.index(c);q=np.array([0,0,0,1.]) if base is None else base;A[i]=mul(arc(rot(np.asarray(q)[None],(J[j]-J[i])[None])[0],rp[j]-rp[i]),q);return A[i]
        for d in 'lr':
            q=align(f'upperarm_{d}',f'lowerarm_{d}');q=align(f'lowerarm_{d}',f'hand_{d}',q);A[B.index(f'hand_{d}')]=q
            q=align(f'thigh_{d}',f'calf_{d}');align(f'calf_{d}',f'foot_{d}',q)
        n=len(GQ[ix[0]]);G=np.stack([mul(mul(GQ[i],inv(rq[b])[None]),A[b][None]) for b,i in enumerate(ix)],1)
        if name=='telefon':quloqqa(G,J,B,par)
        L=G.copy()
        for b in range(20):
            if par[b]>=0:L[:,b]=mul(inv(G[:,par[b]]),G[:,b])
        L/=np.linalg.norm(L,axis=-1,keepdims=True);L[L[...,3]<0]*=-1
        H=rp[0,1];hip=(GP[ix[0]]-rp[0])/H
        if name in TIK:
            oyoq(G,hip,J,B,par);L=G.copy()
            for b in range(20):
                if par[b]>=0:L[:,b]=mul(inv(G[:,par[b]]),G[:,b])
            L/=np.linalg.norm(L,axis=-1,keepdims=True);L[L[...,3]<0]*=-1
        # oyoq tagi: to'piq va oyoq uchi; manba bilan bir xil balandlikda tursin
        def fk(J,hp):
            p=np.zeros((n,20,3));p[:,0]=J[0]+hp*J[0,1]
            for b in range(1,20):p[:,b]=p[:,par[b]]+rot(G[:,par[b]],(J[b]-J[par[b]])[None])
            lo=[];ft=[]
            for f in('foot_l','foot_r'):
                b=B.index(f)
                for o in([0,-J[b,1],-.05],[0,-J[b,1],.13]):lo.append((p[:,b]+rot(G[:,b],np.array(o)[None]))[:,1])
                ft.append(p[:,b]+rot(G[:,b],np.array([0,-J[b,1],.04])[None]))
            return np.min(lo,0),ft,p
        sl=[]
        for f in 'lr':
            fi,ba=s.ix[f'foot_{f}'],s.ix[f'ball_{f}'];z=RP[ba][0][1]
            sl+= [GP[ba][:,1]-z, (GP[fi]+rot(mul(GQ[fi],inv(RQ[fi][0])[None]),np.array([0,-RP[fi][0][1],-.05])[None]))[:,1]]
        sl=np.min(sl,0)/H
        d=(fk(J,hip)[0]/J[0,1]+fk(J2,hip)[0]/J2[0,1])/2-sl;hip[:,1]-=d
        m={'n':n,'t':round(T,4),'l':loop}
        lo,ft,p=fk(J,hip)
        if name in('yur','yurish2','yugur','chop','kotar'):
            # tayanch oyoq orqaga suriladigan tezlik = yurish tezligi
            v=[];dt=T/(n-1)
            for f in ft:
                vz=-np.gradient(f[:,2],dt);c=f[:,1]<f[:,1].min()+.03;v.append(np.median(vz[c]))
            m['v']=round(float(np.mean(v)),3);z=ft[0][:,2]-ft[1][:,2];m['ph']=round(float(np.argmax(z)/(n-1)),3);cv=np.gradient(z);m['L']=[round(float(x),2) for x in z[::3]]
        print(name,n,round(T,2),'poshna',lo.min().round(3),lo.max().round(3),'chanoq',p[:,0,1].min().round(2),p[:,0,1].max().round(2),{k:v for k,v in m.items() if k in('v','ph')},'sil',np.abs(hip[:,[0,2]]).max().round(2))
        m.pop('L',None);meta[name]=m;out.append(np.concatenate([np.round(L*32767).reshape(n,-1),np.round(np.clip(hip,-1.9,1.9)*16000)],1).astype('<i2'))
    open(OUT+'/h.bin','wb').write(b''.join(o.tobytes() for o in out));json.dump(meta,open(OUT+'/h.json','w'),separators=(',',':'));print(sum(o.nbytes for o in out))
main()
