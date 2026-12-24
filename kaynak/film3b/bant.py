import numpy as np, subprocess, json
from scipy.signal import stft
SR=22050; y=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i','../../app/src/main/assets/www/ses/giris.mp3','-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,'<f4').astype(float)
H=SR//30; f,t,S=stft(y,SR,nperseg=2048,noverlap=2048-H,boundary='zeros'); M=np.abs(S)**2; O=2.29608; n=int(6*O*30)+2
kn=np.geomspace(55,8500,17); B=np.array([np.sqrt(M[(f>=a)&(f<max(b,a+12))].mean(0))[:n] for a,b in zip(kn[:-1],kn[1:])]); B/=np.percentile(B,97,axis=1)[:,None]; B=np.clip(B,0,1.15)**.8
for i in range(1,n): B[:,i]=np.maximum(B[:,i],B[:,i-1]*.80)
D='0123456789abcdefghijklmnopqrstuvwxyz'; bant=[''.join(D[int(min(35,v*30))] for v in b) for b in B]
json.dump(bant,open('m/bant.json','w')); print(n,[round(float(b.mean()),2) for b in B])
