# ERKAM kapısı: usturlap kilitli, kündekâri ahşap kapı ve taş taçkapı. Bütün parçalar 2B şekilden kabartılır.
# Eksenler: x sağ, y yukarı, z izleyiciye doğru. Kilidin merkezi (0,0), dış yarıçapı ~1.
import numpy as np, math, random
import mapbox_earcut as ec
from shapely.geometry import Polygon, Point, box, LineString, MultiPolygon
from shapely.ops import unary_union
from shapely import affinity as af
rs=random.Random(7); PI=math.pi

def parcalar(g, enaz=1e-5):
    if g.is_empty: return []
    return [p for p in (g.geoms if hasattr(g,'geoms') else [g]) if p.geom_type=='Polygon' and p.area>enaz]
def temiz(c, e=1e-5):
    c=np.asarray(c)[:-1]; k=np.linalg.norm(c-np.roll(c,1,0),axis=1)>e; c=c[k]
    while len(c)>3:                          # aynı doğrudaki noktaları at
        a=c-np.roll(c,1,0); b=np.roll(c,-1,0)-c; s=np.abs(a[:,0]*b[:,1]-a[:,1]*b[:,0])/(np.linalg.norm(a,axis=1)*np.linalg.norm(b,axis=1)+1e-12)
        k=s>1e-4
        if k.all(): break
        c=c[k]
    return c
class Ag:
    def __init__(s): s.p=[];s.n=[];s.u=[];s.i=[];s.b=0
    def ekle(s,p,n,u,i):
        s.p.append(np.asarray(p,float)); s.n.append(np.asarray(n,float)); s.u.append(np.asarray(u,float)); s.i.append(np.asarray(i,int)+s.b); s.b+=len(p)
    def birlestir(s,o):
        for p,n,u,i in zip(o.p,o.n,o.u,[x for x in o.i]): pass
        P,N,U,I=o.dizi(); s.ekle(P,N,U,I)
    def dizi(s): return np.concatenate(s.p),np.concatenate(s.n),np.concatenate(s.u),np.concatenate(s.i).reshape(-1,3)
    def donustur(s,f):
        s.p=[f(p) for p in s.p]; return s
def halka_noktalari(poly):
    from shapely.geometry.polygon import orient
    poly=orient(poly,1.0); return [temiz(poly.exterior.coords)]+[temiz(r.coords) for r in poly.interiors]
def kabart(ag,poly,z0,z1,pah=.01,seg=3,kose=32,uvf=None,kapak=True,duvar=True,egim=None,profil=None,bol=None):
    """poly'yi z0->z1 kabartır; üst kenarı yuvarlak pahlı. profil: [(içe kayma, z, normal içeri açısı)] verilirse onu kullanır."""
    for P in parcalar(poly):
        R=[c for c in halka_noktalari(P) if len(c)>=3]
        if not R: continue
        uv=uvf(P) if uvf else (lambda q:q)
        if profil is None:
            pr=[(0,z0,0.)] if duvar else []
            for k in range(seg+1):
                t=PI/2*k/seg; pr.append((pah*(1-math.cos(t)),z1-pah+pah*math.sin(t),t))
            if pah<=0: pr=[(0,z0,0.),(0,z1,0.)]
        else: pr=profil
        son=[]
        for c in R:
            m=len(c); d=np.roll(c,-1,0)-c; d/=np.linalg.norm(d,axis=1)[:,None]; ne=np.stack([d[:,1],-d[:,0]],1); nb=np.roll(ne,1,0)
            dot=np.clip((ne*nb).sum(1),-1,1); ort=(ne+nb); ort/=np.maximum(1e-6,np.linalg.norm(ort,axis=1))[:,None]
            kay=-(ne+nb)/np.maximum(.16,1+dot)[:,None]; yum=dot>math.cos(math.radians(kose))
            n0=np.where(yum[:,None],ort,ne); j=np.roll(np.arange(m),-1); n1=np.where(yum[j][:,None],ort[j],ne)
            seviye=[c+kay*of for of,_,_ in pr]; son.append(seviye[-1])
            for a in range(len(pr)-1):
                o0,za,ta=pr[a]; o1,zb,tb=pr[a+1]; A,B=seviye[a],seviye[a+1]
                if abs(za-zb)<1e-9 and abs(o0-o1)<1e-9: continue
                V=np.concatenate([np.c_[A,np.full(m,za)],np.c_[A[j],np.full(m,za)],np.c_[B[j],np.full(m,zb)],np.c_[B,np.full(m,zb)]])
                f=lambda n,t:np.c_[n*math.cos(t),np.full(m,math.sin(t))]
                N=np.concatenate([f(n0,ta),f(n1,ta),f(n1,tb),f(n0,tb)])
                q=np.arange(m); I=np.concatenate([np.c_[q,q+m,q+2*m],np.c_[q,q+2*m,q+3*m]])
                ag.ekle(V,N,uv(V[:,:2]) if uvf else V[:,:2],I)
        if kapak:
          gruplar=[son]
          if bol:
            ust=Polygon(son[0],son[1:]).buffer(0); gruplar=[]
            for ra,rb in zip([0]+bol,bol+[99]):
                dl=cember(rb,220) if rb<99 else box(-99,-99,99,99); dl=dl.difference(cember(ra,220)) if ra>0 else dl
                for q in parcalar(ust.intersection(dl),1e-6): gruplar.append([c for c in halka_noktalari(q) if len(c)>=3])
          for sn in gruplar:
            if not sn: continue
            v=np.concatenate(sn); e=np.cumsum([len(x) for x in sn]).astype(np.uint32); t=ec.triangulate_float64(v,e).reshape(-1,3)
            if len(t):
                a,b,cc=v[t[:,0]],v[t[:,1]],v[t[:,2]]; ar=(b[:,0]-a[:,0])*(cc[:,1]-a[:,1])-(b[:,1]-a[:,1])*(cc[:,0]-a[:,0]); t=np.where((ar<0)[:,None],t[:,::-1],t); t=t[np.abs(ar)>1e-10]
                zt=pr[-1][1]; ag.ekle(np.c_[v,np.full(len(v),zt)],np.tile([0,0,1.],(len(v),1)),uv(v) if uvf else v,t)
    return ag
def torna(ag,prof,n=48,a0=0,a1=2*PI,eksen='z',kose=40):
    """prof: [(r,z)] dıştan içe/aşağıdan yukarı çizgi; z ekseni etrafında döner."""
    prof=np.asarray(prof,float); d=np.diff(prof,axis=0); ln=np.linalg.norm(d,axis=1); d=d[ln>1e-9]; keep=np.r_[True,ln>1e-9]; prof=prof[keep]; d/=np.linalg.norm(d,axis=1)[:,None]; ne=np.stack([d[:,1],-d[:,0]],1)
    A=np.linspace(a0,a1,n+1); ca,sa=np.cos(A),np.sin(A)
    for k in range(len(prof)-1):
        def nn(i,k):
            if 0<i<len(prof)-1:
                x=ne[i-1]+ne[i]
                if (ne[i-1]*ne[i]).sum()>math.cos(math.radians(kose)): return x/np.linalg.norm(x)
            return ne[k]
        V=[];N=[];U=[]
        for i in (k,k+1):
            r,z=prof[i]; q=nn(i,k); V.append(np.c_[r*ca,r*sa,np.full(n+1,z)]); N.append(np.c_[q[0]*ca,q[0]*sa,np.full(n+1,q[1])]); U.append(np.c_[A*.5,np.full(n+1,i*.1)])
        i=np.arange(n); m=n+1; I=np.concatenate([np.c_[i,i+1,i+m+1],np.c_[i,i+m+1,i+m]]); ag.ekle(np.concatenate(V),np.concatenate(N),np.concatenate(U),I)
    return ag
def cember(r,n=160,cx=0,cy=0): return Polygon([(cx+r*math.cos(2*PI*i/n),cy+r*math.sin(2*PI*i/n)) for i in range(n)])
def bilezik(r0,r1,n=160): return Polygon(cember(r1,n).exterior.coords,[cember(r0,n).exterior.coords])
def yildiz(k,R,oran,don=0,cx=0,cy=0): return Polygon([(cx+(R if i%2==0 else R*oran)*math.cos(don+i*PI/k),cy+(R if i%2==0 else R*oran)*math.sin(don+i*PI/k)) for i in range(2*k)])
YARIK=.0019
SOL=box(-9,-9,-YARIK,9); SAG=box(YARIK,-9,9,9)
M={}   # ad -> (Ag, malzeme)
def par(ad,mal): M[ad]=(Ag(),mal); return M[ad][0]

# ------------------------------------------------------------ KİLİT
ZB=.055
for yan,yari in (('L',SOL),('R',SAG)):
    k=lambda P:P.intersection(yari)
    a=par('taban'+yan,'bronz'); kabart(a,k(cember(1.075,200)),.0,ZB+.012,.006,2,bol=[.40,.65,.808,1.02])
    a=par('cerceve'+yan,'altin')
    kabart(a,k(bilezik(1.028,1.078,220)),.02,ZB+.10,.017,5)
    kabart(a,k(bilezik(1.0225,1.0275,200)),.02,ZB+.060,.002,2)
    # 40 yuvalı mücevher halkası
    P=bilezik(.812,1.016,220); yuva=unary_union([cember(.0335,22,.914*math.cos(t),.914*math.sin(t)) for t in [PI/2-(i+.5)*PI/20 for i in range(40)]])
    a=par('yuvali'+yan,'altin'); kabart(a,k(P.difference(yuva)),.03,ZB+.070,.007,3,bol=[.845,.872,.957,.984])
    kabart(a,k(bilezik(.818,.832,200)),ZB+.066,ZB+.083,.0055,3); kabart(a,k(bilezik(.996,1.010,200)),ZB+.066,ZB+.083,.0055,3)
    # yuvalar arasında ince oyma damlalar
    dml=[af.rotate(af.translate(af.scale(cember(.0085,14),.62,2.0),0,.914),-(i)*9,origin=(0,0)) for i in range(1,40) if i!=20]
    kabart(a,k(unary_union(dml)),ZB+.066,ZB+.0765,.004,2)
    a=par('yuvaici'+yan,'bronz'); kabart(a,k(bilezik(.86,.968,160)),.0,ZB+.034,.0,1)
    # rakam halkası (koyu), üstüne 40 rakam ayrı
    a=par('rakamhalka'+yan,'bronz'); kabart(a,k(bilezik(.655,.804,200)),.03,ZB+.052,.007,3,bol=[.676,.690,.730,.770,.784])
    a=par('rakamdudak'+yan,'altin'); kabart(a,k(bilezik(.6585,.6695,180)),ZB+.05,ZB+.064,.0045,3); kabart(a,k(bilezik(.7895,.8005,200)),ZB+.05,ZB+.064,.0045,3)
    # kafes halka (usturlap ankebûtu): kiriş geçmeleri
    r0,r1=.397,.645; cz=[]
    for i in range(20):
        t=PI/2+PI/20+i*PI/10
        for atla,en in ((6,.0135),(4,.0105)):
            u=t+atla*PI/10; cz.append(LineString([(.632*math.cos(t),.632*math.sin(t)),(.632*math.cos(u),.632*math.sin(u))]).buffer(en/2,cap_style=2))
    K=unary_union(cz).intersection(bilezik(r0+.006,r1-.006,200)); K=unary_union([K,bilezik(r0,r0+.021,180),bilezik(r1-.021,r1,200)]+[cember(.0125,16,.548*math.cos(PI/2+i*PI/10),.548*math.sin(PI/2+i*PI/10)) for i in range(20)])
    a=par('kafes'+yan,'altin'); kabart(a,k(K),ZB+.02,ZB+.060,.0042,2)
    a=par('mineL' if yan=='L' else 'mineR','mine'); kabart(a,k(bilezik(.39,.652,160)),.0,ZB+.026,.0,1,bol=[.42,.45,.49,.53,.57,.60,.628])
    a=par('gobek'+yan,'mine'); kabart(a,k(cember(.372,140)),.0,ZB+.040,.0,1,bol=[.05,.11,.17,.22,.262,.285,.305,.325])
    a=par('gobekcerceve'+yan,'altin'); kabart(a,k(bilezik(.350,.3885,180)),.02,ZB+.092,.013,5); kabart(a,k(bilezik(.3355,.3425,160)),.03,ZB+.049,.003,2)
# rakamlar: ERKAM = 01000101 01010010 01001011 01000001 01001101 (40 bit, 40 ışık)
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
F=instantiateVariableFont(TTFont('/home/claude/erkam/app/src/main/assets/www/font/alexandria-latin.woff2'),{'wght':600}); gs=F.getGlyphSet(); cm=F.getBestCmap()
def harf(ch):
    p=DecomposingRecordingPen(gs); gs[cm[ord(ch)]].draw(p); yol=[];c=[]
    for op,ar in p.value:
        if op=='moveTo': c=[ar[0]]
        elif op=='lineTo': c.append(ar[0])
        elif op=='qCurveTo':
            pts=list(ar); s=c[-1]
            for i in range(len(pts)-1):
                q=pts[i]; e=pts[i+1] if i==len(pts)-2 else ((pts[i][0]+pts[i+1][0])/2,(pts[i][1]+pts[i+1][1])/2)
                for t in np.linspace(0,1,7)[1:]: c.append(((1-t)**2*s[0]+2*t*(1-t)*q[0]+t*t*e[0],(1-t)**2*s[1]+2*t*(1-t)*q[1]+t*t*e[1]))
                s=e
        elif op in('closePath','endPath'):
            if len(c)>2: yol.append(Polygon(c))
    yol.sort(key=lambda q:-q.area); s=yol[0].buffer(0)
    for q in yol[1:]: s=s.difference(q.buffer(0)) if s.contains(q.representative_point()) else s.union(q.buffer(0))
    x0,y0,x1,y1=s.bounds; o=.076/(y1-y0); return af.scale(af.translate(s,-(x0+x1)/2,-(y0+y1)/2),o,o,origin=(0,0))
BIT=''.join(format(ord(c),'08b') for c in 'ERKAM'); assert len(BIT)==40
H={b:harf(b).simplify(.0004) for b in '01'}
for yan in 'LR': par('rakam'+yan,'altin')
for i,b in enumerate(BIT):
    ac=-(i+.5)*9; P=af.rotate(af.translate(H[b],0,.7295),ac,origin=(0,0)); kabart(M['rakam'+('R' if i<20 else 'L')][0],P,ZB+.045,ZB+.063,.0042,2)
# amblem: markanın ay-yıldızı (24'lük simge ölçüsünden)
RA=.255; o=RA/10
hilal=cember(10,220,0,0).difference(cember(7.93,200,3.93,0)); hilal=max(parcalar(hilal),key=lambda g:g.area).buffer(-.30,24).buffer(.30,24).simplify(.006)
yil=yildiz(5,5.44,.437,PI/2,4.8,.36).buffer(-.05,8).buffer(.05,8).simplify(.006)
a=par('hilal','altin')
# hilal: bombeli, dökme altın. Boyuna s, enine v; kesit yarım elips, uçlar yuvarlak
def hilal_ag(ag,ns=132,nv=18):
    A0=math.atan2(7.437,6.685); B0=math.atan2(7.437,2.755); z0,zd=ZB+.030,ZB+.052
    dis=lambda s:np.array([10*math.cos(A0+s*(2*PI-2*A0)),10*math.sin(A0+s*(2*PI-2*A0))]); ic=lambda s:np.array([3.93+7.93*math.cos(B0+s*(2*PI-2*B0)),7.93*math.sin(B0+s*(2*PI-2*B0))])
    gen=lambda s:np.linalg.norm(dis(s)-ic(s)); lo,hi=0,.4
    for _ in range(50): m=(lo+hi)/2; lo,hi=(m,hi) if gen(m)<.56 else (lo,m)
    s0=lo; yuk=lambda w:.016+.064*(1-math.exp(-w/2.0))        # yarı genişliğe göre yükseklik
    S=[]                                                       # her kesit: orta, yarı vektör, boyuna yön
    ks=np.linspace(0,1,ns); ks=.5-.5*np.cos(PI*ks)*(.35)-.0*ks if False else ks
    for q in ks: s=s0+(1-2*s0)*q; d,i=dis(s),ic(s); S.append(((d+i)/2,(d-i)/2))
    def nokta(m,h,u,w):                                        # u: -1..1
        z=zd+yuk(w)*math.sqrt(max(0,1-u*u)); p=m+h*u; return [p[0]*o,p[1]*o,z]
    # uç kapakları: yarım daire boyunca daralan kesitler
    def kapak(m,h,yon):
        r=np.linalg.norm(h); t=np.array([-h[1],h[0]])/r; t=t if np.dot(t,yon)>0 else -t; return [(m+t*r*math.sin(a),h*math.cos(a)) for a in np.linspace(0,PI/2*.985,7)[1:]]
    bas=kapak(*S[0],S[0][0]-S[1][0]); son=kapak(*S[-1],S[-1][0]-S[-2][0]); T=bas[::-1]+S+son; nT=len(T); us=np.sin(np.linspace(-PI/2,PI/2,nv))
    P=np.array([[nokta(m,h,u,np.linalg.norm(h)) for u in us] for m,h in T]); ds=np.gradient(P,axis=0); dv=np.gradient(P,axis=1); N=np.cross(ds,dv); N/=np.linalg.norm(N,axis=2)[...,None]+1e-12
    if N[nT//2,nv//2,2]<0: N=-N
    for k in(0,-1):                                            # kenarda normal yatay: duvarla yumuşak birleşsin
        h=np.array([t[1] for t in T]); h=h/np.linalg.norm(h,axis=1)[:,None]*(1 if k else -1); N[:,k]=np.c_[h*.94,np.full(nT,.34)]
    I=[]; ix=lambda a,b:a*nv+b
    for a in range(nT-1):
        for b in range(nv-1): I+=[(ix(a,b),ix(a+1,b),ix(a+1,b+1)),(ix(a,b),ix(a+1,b+1),ix(a,b+1))]
    ag.ekle(P.reshape(-1,3),N.reshape(-1,3),P.reshape(-1,3)[:,:2],I)
    cev=np.concatenate([P[:,0],P[::-1,-1]]); nn=np.concatenate([N[:,0],N[::-1,-1]]); n2=nn.copy(); n2[:,2]=0; n2/=np.linalg.norm(n2,axis=1)[:,None]; alt=cev.copy(); alt[:,2]=z0; n=len(cev)
    ag.ekle(np.r_[cev,alt],np.r_[n2,n2],np.r_[cev[:,:2],cev[:,:2]],[t for i in range(n) for t in((i,(i+1)%n,n+(i+1)%n),(i,n+(i+1)%n,n+i))])
hilal_ag(a)
a=par('yildiz','altin')
# yıldız: ortadan uçlara sırtlı (gerçek kuyumcu yüzü)
Y=np.array([( (5.44 if i%2==0 else 5.44*.437)*math.cos(PI/2+i*PI/5)*o+4.8*o,(5.44 if i%2==0 else 5.44*.437)*math.sin(PI/2+i*PI/5)*o+.36*o) for i in range(10)]); mrk=np.array([4.8*o,.36*o]); zt,zk=ZB+.128,ZB+.076
for i in range(10):
    j=(i+1)%10; A,B=np.r_[Y[i],zk],np.r_[Y[j],zk]; C=np.r_[mrk,zt]; n=np.cross(A-C,B-C); n=n if n[2]>0 else -n; n/=np.linalg.norm(n)
    a.ekle([C,A,B],[n]*3,[C[:2],A[:2],B[:2]],[(0,1,2)] if np.cross(A-C,B-C)[2]>0 else [(0,2,1)])
kabart(a,Polygon(Y),ZB+.030,zk,.004,2,kapak=False)
# tekrarlananlar
a=par('tas','cevher'); torna(a,[(.0268,-.004),(.0268,.004),(.0262,.009),(.0235,.0150),(.0185,.0198),(.0115,.0230),(.0045,.0242),(0,.0244)],20)
a=par('yuva','altin'); torna(a,[(.0365,-.03),(.0365,.0035),(.0352,.0062),(.0325,.0072),(.0298,.0062),(.0283,.0030),(.0278,-.006)],26)
a=par('pim','altin'); g=Polygon([(-.0092,0),(.0092,0),(.0092,.168),(.0055,.180),(-.0055,.180),(-.0092,.168)]); kabart(a,g,-.011,.011,.0045,2)
a=par('vida','altin'); torna(a,[(.020,-.01),(.020,.004),(.0178,.0085),(.0125,.0112),(0,.0118)],24)
a=par('surgu','altin'); 
def yatay(ag,prof,n=28):
    b=Ag(); torna(b,prof,n); P,N,U,I=b.dizi(); ag.ekle(P[:,[2,1,0]]*[1,1,-1],N[:,[2,1,0]]*[1,1,-1],U,I); return ag
yatay(a,[(0,-.47),(.026,-.47),(.034,-.462),(.034,-.43),(.030,-.424),(.030,.424),(.034,.43),(.034,.462),(.026,.47),(0,.47)])
a=par('klavuz','bronz'); kabart(a,Polygon([(-.05,-.085),(.05,-.085),(.05,.085),(-.05,.085)]).buffer(.01,4),0,.02,.005,2); kabart(a,box(-.032,-.055,.032,.055).buffer(.008,4),.0,.108,.012,3)
print({k:len(v[0].dizi()[0]) for k,v in M.items()})

# ------------------------------------------------------------ KAPI KANADI (sağ; sol aynası)
W,YS,CX,ALT=1.5,1.15,.55,-2.7; RK=W+CX
def kemer(ek=0,alt=ALT,n=40):
    R=RK+ek; s=[]; ap=math.acos(CX/R)
    s=[(W+ek,alt)]+[(-CX+R*math.cos(ap*i/n),YS+R*math.sin(ap*i/n)) for i in range(n+1)]
    return Polygon(s+[(-x,y) for x,y in s[::-1] if x>1e-9])
def ahsapuv(seed):
    def f(P):
        q=random.Random(int(abs(P.centroid.x*7919+P.centroid.y*104729)*1000)+seed); x0,y0,x1,y1=P.bounds; dik=(y1-y0)>=(x1-x0)*1.02
        ac=(0 if dik else PI/2)+q.uniform(-.05,.05)+(q.choice([0,PI/2,PI/4,-PI/4]) if .8<(y1-y0)/(x1-x0+1e-6)<1.25 else 0); ox,oy=q.uniform(0,1),q.uniform(0,1); c,s=math.cos(ac),math.sin(ac)
        return lambda v:np.c_[(v[:,0]*c-v[:,1]*s)*.62+ox,(v[:,0]*s+v[:,1]*c)*.62+oy]
    return f
kan=kemer(-.012).intersection(box(YARIK,-9,9,9)); kan=max(parcalar(kan),key=lambda g:g.area)
CR=.135; ic=max(parcalar(kan.buffer(-CR,join_style=2)),key=lambda g:g.area)
a=par('kanatzemin','ahsapkoyu')
d=par('kanat','ahsap')
# dış çerçeve: boylama ve başlık tahtaları ayrı parçalar
cer=kan.difference(ic); bas=ic.bounds; 
kabart(d,cer.intersection(box(-1,ALT+CR,9,9)).buffer(-.0015),0,.052,.010,3,uvf=ahsapuv(1)); kabart(d,cer.intersection(box(-1,-9,9,ALT+CR)).buffer(-.0015),0,.052,.010,3,uvf=ahsapuv(2))
A=(ic.bounds[2]-ic.bounds[0])/2; x0=ic.bounds[0]; y0=ALT+CR; ST=[];HC=[]
for r in range(0,12):
    for c in range(-1,3): ST.append((x0+A*(c+.5),y0+A*(r+.5)))
yld=[yildiz(8,A/2,.7654,0,*m) for m in ST]; hepsi=unary_union([y.buffer(1e-6) for y in yld]); 
hac=parcalar(box(x0-A,y0-A,x0+3*A,y0+12*A).difference(hepsi),1e-3)
KL=.031                                          # kiriş genişliği
kiris=unary_union([LineString(list(y.exterior.coords)).buffer(KL/2,join_style=2) for y in yld]).intersection(ic); cer2=ic.difference(ic.buffer(-.020,join_style=2)); kiris=unary_union([kiris,cer2]).buffer(-.004,join_style=2).buffer(.004,join_style=2)
kabart(d,kiris,0,.040,.007,3,uvf=ahsapuv(3))
bos=ic.difference(kiris); pan=[]
for g in parcalar(bos,.0012):
    q=g.buffer(-.0055,join_style=2)
    for z in parcalar(q,.0012): pan.append(z)
# tablalar: geniş kırık yüzlü (elmas kesim), ortası düz
for z in pan:
    w=min(.026,math.sqrt(z.area)*.16); ich=parcalar(z.buffer(-w-.004,join_style=2),1e-4)
    if not ich: kabart(d,z,0,.022,.005,2,uvf=ahsapuv(5)); continue
    eg=math.atan2(.014,w); pr=[(0,0,0.),(0,.012,0.),(.0018,.0150,.6),(.0018,.0150,PI/2-eg),(w,.029,PI/2-eg)]
    kabart(d,z,0,.029,uvf=ahsapuv(5),profil=pr)
kabart(a,kan,-.12,0,.0,1,uvf=ahsapuv(6))
# pirinç kakma ve kabaralar
k=par('kakma','altin'); KAB=[]
for (mx,my),y in zip(ST,yld):
    g=y.buffer(-.066,join_style=2); 
    if ic.buffer(-.03).contains(g): kabart(k,g.difference(g.buffer(-.0062,join_style=2)),.024,.0318,.0016,1); s2=yildiz(8,.052,.62,PI/8,mx,my); kabart(k,s2,.024,.036,.006,2); KAB.append((mx,my,.036,.62))
for h in hac:
    c=h.centroid
    if ic.buffer(-.10).contains(Point(c)): kabart(k,yildiz(4,.040,.5,0,c.x,c.y),.024,.0335,.0045,2)
yk=[]
for yy in np.arange(ALT+.07,YS+1.2,.235):
    for xx in (.0725,W-.012-.0675):
        if kan.buffer(-.05).contains(Point(xx,yy)): KAB.append((xx,yy,.052,1.))
for xx in (.40,.72,1.04): KAB.append((xx,ALT+.068,.052,1.))
for i in range(1,9):
    ap=math.acos(CX/RK); t=ap*i/9.2; KAB.append((-CX+(RK-.012-.0675)*math.cos(t),YS+(RK-.0795)*math.sin(t),.052,1.))
a=par('kabara','altin'); torna(a,[(.0285,-.004),(.0285,.004),(.0268,.0072),(.0228,.0078),(.0222,.0082),(.0205,.0150),(.0160,.0208),(.0095,.0242),(0,.0252)],24)

# ------------------------------------------------------------ TAŞ TAÇKAPI
def tasuv(P):
    q=random.Random(int(abs(P.centroid.x*7919+P.centroid.y*104729)*1000)); ox,oy=q.uniform(0,1),q.uniform(0,1); return lambda v:np.c_[v[:,0]*.42+ox,v[:,1]*.42+oy]
def sars(P,m,z): return P
t=par('tas_ic','tas'); tb=par('tas_bant','tas'); td=par('tas_duvar','tas')
def bloklar(e0,e1,adimy,z0,z1,ag,pah=.016,n=11,kay=0):
    hal=kemer(e1,ALT-.02,60).difference(kemer(e0,ALT-.05,60)); g=.0045
    y=ALT; k=0
    while y<YS-.05:
        h=min(adimy*(1 if kay==0 else 1),YS-y); h=YS-y if YS-(y+h)<adimy*.4 else h
        for s in (-1,1): 
            P=hal.intersection(box(*(sorted((0,s*9))[0],y+g,sorted((0,s*9))[1],y+h-g)))
            for q in parcalar(P,.003): kabart(ag,q,z0,z1+rs.uniform(-.012,.012),pah,3,uvf=tasuv)
        y+=h
    ap=math.acos(CX/(RK+e1))
    for s in (-1,1):
        for i in range(n):
            a0,a1=i/n,(i+1)/n; Rb=RK+e1+1; f=lambda a:( -CX+Rb*math.cos(ap*a),YS+Rb*math.sin(ap*a)); w=Polygon([(-CX,YS),f(a0),f((a0+a1)/2),f(a1)]).buffer(-g,join_style=2)
            q=hal.intersection(w).intersection(box(0,YS,9,9)); q=max(parcalar(q,.003),key=lambda z:z.area,default=None)
            if q is not None: kabart(ag,q if s>0 else af.scale(q,-1,1,origin=(0,0)),z0,z1+rs.uniform(-.010,.010),pah,3,uvf=tasuv)
bloklar(.012,.33,.46,-.42,.30,t); 
# oymalı bant: yıldız geçme
bn=kemer(.60,ALT-.02,80).difference(kemer(.345,ALT-.05,80)); kabart(tb,bn.intersection(box(0,-9,9,9)),-.1,.205,.006,2,uvf=tasuv)
ds=[]; yy=ALT+.13
while yy<YS-.02: ds+= [(W+.4725,yy,0)]; yy+=.255
ap=math.acos(CX/(RK+.4725)); L=(RK+.4725)*ap; nn=int(L/.255); 
for i in range(nn): a0=ap*(i+.35)/nn; ds.append((-CX+(RK+.4725)*math.cos(a0),YS+(RK+.4725)*math.sin(a0),a0))
gc=[]
for x,y,a0 in ds:
    for R,o2 in ((.1275,.7654),): 
        s=yildiz(8,R,o2,a0,x,y); gc.append(s.exterior.buffer(.0105,join_style=2)); gc.append(yildiz(8,.062,.7654,a0+PI/8,x,y).exterior.buffer(.0075,join_style=2)); gc.append(cember(.020,14,x,y))
G=unary_union(gc+[kemer(.60,ALT-.02,80).difference(kemer(.576,ALT-.05,80)),kemer(.369,ALT-.02,80).difference(kemer(.345,ALT-.05,80))]).intersection(bn)
G=G.intersection(box(0,-9,9,9)).simplify(.0012); kabart(tb,G,.19,.235,.007,1,uvf=tasuv)
bloklar(.615,.86,.62,-.1,.285,t,.018,9)
# duvar blokları
dv=box(-4.2,ALT-.02,4.2,6.4).difference(kemer(.872,ALT-.05,60)); y=ALT; sr=0
while y<6.2:
    h=.52+rs.uniform(-.03,.05); x=-4.2-rs.uniform(0,.5)
    while x<4.2:
        w=.85+rs.uniform(-.18,.3); q=dv.intersection(box(x+.006,y+.006,x+w-.006,y+h-.006))
        for z in parcalar(q,.01): kabart(td,z,-.1,.17+rs.uniform(-.022,.022),.020,3,uvf=tasuv)
        x+=w
    y+=h; sr+=1
# zemin döşemesi (xz düzleminde; y=ALT)
z=par('zemin','zemin'); za=Ag(); zz=-.5
while zz<11.5:
    h=.62+rs.uniform(-.04,.06); x=-4.6-rs.uniform(0,.6)
    while x<4.6: w=.95+rs.uniform(-.2,.25); kabart(za,box(x+.006,zz+.006,x+w-.006,zz+h-.006),-.1,rs.uniform(-.006,.006),.012,2,uvf=tasuv); x+=w
    zz+=h
P,N,U,I=za.dizi(); z.ekle(np.c_[P[:,0],P[:,2]+ALT,P[:,1]],np.c_[N[:,0],N[:,2],N[:,1]],U,I[:,::-1])
# eşik ve kapı aralığı yan yüzleri
e=par('esik','tas'); kabart(e,box(-W-.02,-.42,W+.02,.32),-.1,.055,.02,3,uvf=tasuv); P,N,U,I=e.dizi(); e.p=[np.c_[P[:,0],P[:,2]+ALT,P[:,1]]]; e.n=[np.c_[N[:,0],N[:,2],N[:,1]]]; e.u=[U]; e.i=[I[:,::-1]]
top=0
for k,(g,m) in M.items():
    P,N,U,I=g.dizi(); top+=len(P)
print('köşe',top,'üçgen',sum(len(g.dizi()[3]) for g,_ in M.values()),'kabara',len(KAB))
import pickle; pickle.dump(dict(M={k:(g.dizi(),m) for k,(g,m) in M.items()},KAB=KAB,BIT=BIT,sabit=dict(W=W,YS=YS,CX=CX,ALT=ALT,ZB=ZB,YARIK=YARIK,RA=RA)),open('m/ham.pkl','wb'))
for k in ('kanat','kanatzemin','kakma','tas_ic','tas_bant','tas_duvar','zemin','esik'): P,N,U,I=M[k][0].dizi(); print(k,len(P),len(I))
