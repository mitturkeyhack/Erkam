# Köşeleri birleştirir, ortam gölgesini (AO) ışın atarak hesaplar, sıkıştırıp tek dosyaya yazar.
import pickle, numpy as np, math, json, zlib, base64, time
from trimesh.ray.ray_pyembree import RayMeshIntersector
import trimesh
D=pickle.load(open('m/ham.pkl','rb')); M=D['M']; S=D['sabit']; PI=math.pi; ZB=S['ZB']
def tekil(P,N,U,I):
    q=np.concatenate([np.round(P*2e4),np.round(N*60),np.round(U*4000)],1).astype(np.int64); _,ilk,ters=np.unique(q,axis=0,return_index=True,return_inverse=True); I=ters.reshape(-1)[I]
    P,N,U=P[ilk],N[ilk],U[ilk]; I=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2])]
    ar=np.linalg.norm(np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]),axis=1); I=I[ar>2e-9]
    # sarım yönü normalle uyuşsun
    fn=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); mn=N[I].sum(1); ters2=(fn*mn).sum(1)<0; I[ters2]=I[ters2][:,::-1]
    # önbellek dostu sıra + kullanılan köşeler
    sira=np.full(len(P),-1); son=0; ds=I.reshape(-1); u,ix=np.unique(ds,return_index=True); o=u[np.argsort(ix)]; sira[o]=np.arange(len(o)); return P[o],N[o],U[o],sira[I]
G={}
for k,((P,N,U,I),m) in M.items():
    if k.endswith('L') and k!='rakamL': continue       # sol yarılar sağın aynası
    G[k]=(*tekil(P,N,U,I),m)
print('tekil köşe',sum(len(g[0]) for g in G.values()),'üçgen',sum(len(g[3]) for g in G.values()))
print({k:len(g[0]) for k,g in G.items()})
# sahne: kapalı kapı + kilit + taş
Vs=[];Fs=[];b=0
def koy(P,I):
    global b; Vs.append(P); Fs.append(I+b); b+=len(P)
def rz(P,a): c,s=math.cos(a),math.sin(a); return np.c_[P[:,0]*c-P[:,1]*s,P[:,0]*s+P[:,1]*c,P[:,2]]
kilit=[k for k in G if k[-1] in 'R' or k in('rakamL','hilal','yildiz')]
for k in kilit:
    P,I=G[k][0],G[k][3]; koy(P,I)
    if k.endswith('R') and k!='rakamR': koy(P*[-1,1,1],I[:,::-1])
kapi=['kanat','kanatzemin','kakma']
for k in kapi: koy(G[k][0],G[k][3]); koy(G[k][0]*[-1,1,1],G[k][3][:,::-1])
for k in ('tas_ic','tas_bant','tas_duvar','zemin','esik'): koy(G[k][0],G[k][3])
koy(G['tas_bant'][0]*[-1,1,1],G['tas_bant'][3][:,::-1])
for x,y,z,o in D['KAB']:
    for s in(-1,1): koy(G['kabara'][0]*o+[s*x,y,z],G['kabara'][3])
for i in range(40):
    t=PI/2-(i+.5)*PI/20; q=[.914*math.cos(t),.914*math.sin(t),ZB+.070]
    koy(G['yuva'][0]+q,G['yuva'][3]); 
    if i<39: koy(G['tas'][0]+q,G['tas'][3])
V=np.concatenate(Vs); F=np.concatenate(Fs); R=RayMeshIntersector(trimesh.Trimesh(V,F,process=False)); print('sahne üçgen',len(F))
gen=np.random.default_rng(3); ISIN=160
u1=(np.arange(ISIN)+.5)/ISIN; fi=2*PI*((np.arange(ISIN)*.61803398875)%1); yon=np.c_[np.sqrt(u1)*np.cos(fi),np.sqrt(u1)*np.sin(fi),np.sqrt(1-u1)]
def ao(P,N,uzak,I=None):
    t=np.where(np.abs(N[:,2:3])<.9,np.array([[0,0,1.]]),np.array([[1.,0,0]])); X=np.cross(t,N); X/=np.linalg.norm(X,axis=1)[:,None]; Y=np.cross(N,X); out=np.zeros(len(P))
    # köşeyi kendi yüzlerinin içine doğru az kaydır: bitişik duvarın içinde kalmasın
    ic=np.zeros_like(P); say=np.zeros(len(P)); mrk=P[I].mean(1)
    for c in range(3): np.add.at(ic,I[:,c],mrk-P[I[:,c]]); np.add.at(say,I[:,c],1)
    ic/=np.maximum(1,say)[:,None]; ln=np.linalg.norm(ic,axis=1)[:,None]; ic=ic/np.maximum(ln,1e-9)*np.minimum(ln*.35,.0035)
    B=20000
    for s in range(0,len(P),B):
        e=min(len(P),s+B); a=gen.uniform(0,2*PI,e-s); ca,sa=np.cos(a)[:,None],np.sin(a)[:,None]; dx=yon[None,:,0]*ca-yon[None,:,1]*sa; dy=yon[None,:,0]*sa+yon[None,:,1]*ca
        d=dx[...,None]*X[s:e,None]+dy[...,None]*Y[s:e,None]+yon[None,:,2,None]*N[s:e,None]; o=np.repeat((P[s:e]+ic[s:e]+N[s:e]*.0012)[:,None],ISIN,1)
        loc,ray,_=R.intersects_location(o.reshape(-1,3),d.reshape(-1,3),multiple_hits=False); m=np.linalg.norm(loc-o.reshape(-1,3)[ray],axis=1); g=np.zeros((e-s)*ISIN); g[ray]=np.clip(1-m/uzak,0,1)**.6; out[s:e]=1-g.reshape(-1,ISIN).mean(1)
    return out
t0=time.time(); AO={}
for k,(P,N,U,I,m) in G.items():
    if k in ('tas','yuva','pim','vida','surgu','klavuz','kabara'): AO[k]=np.ones(len(P)); continue
    AO[k]=ao(P,N,{'tas':1.1,'zemin':1.6}.get(m,.30 if k in kapi else .16 if k in kilit else 1.0),I)
print('AO sn',round(time.time()-t0,1),{k:round(float(v.mean()),2) for k,v in AO.items()})
# yazım: konum int16, normal oct int8x2, uv uint16x2, AO uint8, dizin uint16/32
buf=bytearray(); man=[]
def oct_(n):
    n=n/np.abs(n).sum(1)[:,None]; x,y=n[:,0].copy(),n[:,1].copy(); alt=n[:,2]<0; x2=(1-np.abs(y))*np.where(x>=0,1,-1); y2=(1-np.abs(x))*np.where(y>=0,1,-1); x[alt]=x2[alt]; y[alt]=y2[alt]; return np.clip(np.round(np.c_[x,y]*127),-127,127).astype(np.int8)
def delta(a): return a
def yaz(a):
    global buf
    while len(buf)%4: buf+=b'\0'
    o=len(buf); buf+=a.tobytes(); return o
for k,(P,N,U,I,m) in G.items():
    lo,hi=P.min(0),P.max(0); s=np.maximum(hi-lo,1e-6); q=np.round((P-lo)/s*65535).astype(np.uint16); ul,uh=U.min(0),U.max(0); us=np.maximum(uh-ul,1e-6); w=np.round((U-ul)/us*65535).astype(np.uint16)
    e=dict(ad=k,mal=m,n=len(P),i=len(I)*3,lo=[round(float(x),6) for x in lo],s=[round(float(x),6) for x in s],ul=[round(float(x),5) for x in ul],us=[round(float(x),5) for x in us])
    e['p']=yaz(q.T.copy()); e['q']=yaz(oct_(N).T.copy()); e['a']=yaz(np.round(AO[k]*255).astype(np.uint8))
    if m in('ahsap','ahsapkoyu','tas','zemin'): e['u']=yaz(w.T.copy())
    e['b']=16 if len(P)<65536 else 32; f=I.reshape(-1); 
    d=np.diff(f,prepend=0); e['x']=yaz(((d<<1)^(d>>31)).astype(np.uint16 if e['b']==16 else np.uint32)); man.append(e)
z=zlib.compress(bytes(buf),9); print('ham',len(buf),'sıkışık',len(z),'base64',len(z)*4//3)
js='/* ERKAM giriş filmi: 3B kapı verisi. uc/geo.py + uc/pisir.py üretir, elle değiştirme. */\nwindow.ERKAM_KAPI='+json.dumps(dict(man=man,kab=[[round(v,4) for v in k] for k in D['KAB']],bit=D['BIT'],sabit=S,veri=base64.b64encode(z).decode()),separators=(',',':'),ensure_ascii=False)+';\n'
open('m/film-veri.js','w').write(js); pickle.dump(dict(G=G,AO=AO,KAB=D['KAB'],S=S),open('m/pis.pkl','wb')); print('js',len(js))
