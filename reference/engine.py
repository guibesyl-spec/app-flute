import math, json
def c_of(T): return 331.3+0.606*T
def freq(note_semis_from_A4, ref=440.0): return ref*2**(note_semis_from_A4/12)
def interp(pts, x):
    if isinstance(pts,(int,float)): return pts
    pts=sorted(pts)
    if x<=pts[0][0]: return pts[0][1]
    for (x0,b0),(x1,b1) in zip(pts,pts[1:]):
        if x<=x1: return b0+(b1-b0)*(x-x0)/(x1-x0)
    return pts[-1][1]
def compute(case):
    T=case['T']; c=c_of(T)*1000  # mm/s
    ref=case.get('ref',440.0); wall=case['wall']; bore=case['bore']
    f0=freq(case['fund'],ref); fs=[freq(n,ref) for n in case['holes_notes']]
    ds=case['holes_d']; N=len(ds)
    if 'emb_d' in case: de=case['emb_d']
    else: l,w=case['window']; de=2*math.sqrt(l*w/math.pi)
    b_emb=interp(bore,0)
    Cemb=(b_emb/de)**2*10.84*wall*de/(b_emb+2*wall)
    te=[wall+0.75*d for d in ds]
    # first pass: positions guess with average bore
    X=[None]*N
    for it in range(20):
        bk=[interp(bore,X[k] if X[k] else 200) for k in range(N)]
        Cc=[0.25*wall*(ds[k]/bk[k])**2 for k in range(N)]
        L0=c/(2*f0)
        b_end=interp(bore,1e9)
        Cend=0.6133*b_end/2
        Xeff_end=L0-Cemb-sum(Cc)
        Xphys_end=Xeff_end-Cend
        P=Xeff_end; newX=[]
        for k in range(N):  # k=0 bottom hole
            L=c/(2*fs[k])-Cemb-sum(Cc[k+1:])
            K=te[k]*(bk[k]/ds[k])**2
            a=2; bq=-P-3*L+K; cq=P*(L-K)+L*L
            x=(-bq-math.sqrt(bq*bq-4*a*cq))/(2*a)
            newX.append(x); P=x
        if X[0] is not None and max(abs(a-b) for a,b in zip(X,newX))<0.01: X=newX;break
        X=newX
    # cutoff for each hole k>=1 (spacing to hole below)
    fc=[]
    for k in range(N):
        s=(X[k-1]-X[k]) if k>0 else (Xeff_end-X[0])
        fc.append(c/(2*math.pi)*(ds[k]/bk[k])/math.sqrt(s*te[k]))
    return dict(c=round(c/1000,2),f0=round(f0,2),Cemb=round(Cemb,2),Cend=round(Cend,2),
        tube=round(Xphys_end,1),holes=[dict(f=round(fs[k],2),x=round(X[k],1),from_end=round(Xphys_end-X[k],1),
        gap_above=round(X[k]-X[k+1],1) if k+1<N else None,fc=round(fc[k]),fc_ratio=round(2*fs[k]/fc[k],2)) for k in range(N)])
# semitones from A4
D5=5; E5=7; Fs5=9; G5=10; A5=12; B5=14; Cs6=16; C5=3; D6=17
C5_=3
cases=[
 dict(id=1,name="Tin whistle en Ré, PVC",fund=D5,holes_notes=[E5,Fs5,G5,A5,B5,Cs6],holes_d=[7,7.5,6.5,7,7,6],bore=15,wall=1.5,window=(5,10),T=20),
 dict(id=2,name="Tin whistle en Do, laiton",fund=3,holes_notes=[5,7,8,10,12,14],holes_d=[7,7.5,6.5,7,7,6],bore=14,wall=0.8,window=(4.5,9),T=20),
 dict(id=3,name="Tin whistle en Ré à 30 °C (effet température)",fund=D5,holes_notes=[E5,Fs5,G5,A5,B5,Cs6],holes_d=[7,7.5,6.5,7,7,6],bore=15,wall=1.5,window=(5,10),T=30),
 dict(id=4,name="NAF en La mineur (La4), 5 trous",fund=0,holes_notes=[3,5,7,10,12],holes_d=[9,9,9,9,9],bore=22,wall=3,window=(6,8),T=20),
 dict(id=5,name="NAF en Fa# mineur (Fa#4), 5 trous",fund=-3,holes_notes=[0,2,4,7,9],holes_d=[10,10,10,10,10],bore=25,wall=3.5,window=(7,9),T=20),
 dict(id=6,name="Flûte irlandaise en Ré (cylindre équivalent)",fund=-7,holes_notes=[-5,-3,-2,0,2,4],holes_d=[8,9,7.5,8,9,7],bore=19,wall=4,emb_d=10,T=20),
 dict(id=7,name="Flûte baroque simplifiée en Ré, diapason 415",ref=415,fund=-7,holes_notes=[-5,-3,-2,0,2,4],holes_d=[6,7,6,6.5,7,6],bore=19,wall=5,emb_d=9,T=20),
 dict(id=8,name="Fifre en Si♭",fund=1,holes_notes=[3,5,6,8,10,12],holes_d=[6,6.5,6,6,6.5,6],bore=12,wall=2.5,emb_d=7.5,T=20),
 dict(id=9,name="Flûte bambou en Sol, perce cylindrique",fund=-2,holes_notes=[0,2,3,5,7,9],holes_d=[9,9,9,9,9,9],bore=20,wall=3,emb_d=10,T=20),
 dict(id=10,name="Flûte bambou en Sol, perce mesurée (21→18 mm)",fund=-2,holes_notes=[0,2,3,5,7,9],holes_d=[9,9,9,9,9,9],bore=[(0,21),(150,20),(300,19),(450,18)],wall=3,emb_d=10,T=20),
]
def main():
  pass
if __name__=='__main__':
    out=[]
    for cs in cases:
        r=compute(cs); out.append((cs,r))
        print(cs['id'],cs['name'],'Cemb',r['Cemb'],'Cend',r['Cend'],'tube',r['tube'])
        for h in r['holes']: print('   ',h)
    json.dump([{**{k:v for k,v in c.items()},'expected':r} for c,r in out],open('cases.json','w'),indent=1,ensure_ascii=False)
