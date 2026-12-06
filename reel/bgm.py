import numpy as np, wave
SR=44100; T=46.5; n=int(SR*T); out=np.zeros(n)
bpm=112; beat=60/bpm
def add(sig,t):
    i=int(t*SR); j=min(n,i+len(sig)); 
    if i<n: out[i:j]+=sig[:j-i]
def tone(f,d,a=0.2,dec=6,kind='tri'):
    t=np.arange(int(d*SR))/SR
    if kind=='tri': w=2*np.abs(2*((t*f)%1)-1)-1
    else: w=np.sin(2*np.pi*f*t)
    env=np.exp(-dec*t)*np.minimum(1,t*200)
    return a*w*env
midi=lambda m:440*2**((m-69)/12)
chords=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]]  # C G Am F
mel=[[72,76,79,76],[71,74,79,74],[72,76,81,76],[72,77,81,77]]
bars=int(T/(beat*4))+1
for b in range(bars):
    c=chords[b%4]; t0=b*beat*4
    for k in range(4):  # 패드: 박마다 화음
        for m in c: add(tone(midi(m),beat*1.2,0.05,3,'sin'),t0+k*beat)
    add(tone(midi(c[0]-12),beat*3.5,0.16,1.5,'sin'),t0)  # 베이스
    if b>=1:
        for k in range(8):  # 8분음표 플럭 멜로디
            m=mel[b%4][k%4]+(0 if k<4 else 0)
            add(tone(midi(m),beat*0.6,0.06,9),t0+k*beat/2)
    for k in range(4):  # 킥 & 하이햇
        tt=np.arange(int(0.25*SR))/SR
        if b>=1: add(0.5*np.sin(2*np.pi*(50+90*np.exp(-30*tt))*tt)*np.exp(-12*tt),t0+k*beat)
        hh=np.random.randn(int(0.05*SR))*np.exp(-80*np.arange(int(0.05*SR))/SR)*0.05
        add(hh,t0+k*beat+beat/2)
# 장면 전환 효과음(뿅)
for ts in [3.3,6.6,10.6,14.5,18.3,21.8,25.3,28.8,32.3,38.0,42.6]:
    tt=np.arange(int(0.18*SR))/SR
    add(0.12*np.sin(2*np.pi*(500+1500*tt/0.18)*tt)*np.exp(-14*tt),ts)
fade=np.ones(n); fo=int(2.0*SR); fade[-fo:]=np.linspace(1,0,fo); fade[:int(0.3*SR)]=np.linspace(0,1,int(0.3*SR))
out*=fade; out/=np.max(np.abs(out))*1.15
s=(out*32767).astype(np.int16); st=np.repeat(s[:,None],2,1)
w=wave.open('bgm.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes()); w.close()
