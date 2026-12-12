import json,io,base64
from pathlib import Path
import numpy as np
from scipy.signal import correlate
from scipy.io.wavfile import write
r=Path(__file__).resolve().parents[1]
a=json.loads((r/'public/ethnic-samples/guzheng.pcm.json').read_text());rate=a['rate'];x=np.array(a['samples']);frame=int(rate*.12);energy=np.array([np.mean(x[i:i+frame]**2) for i in range(0,len(x)-frame,frame)])
onset=int(np.where(energy>energy.max()*.1)[0][0])*frame
p=x[onset+int(.08*rate):onset+int(.28*rate)];p=p-p.mean();c=correlate(p,p,method='fft')[len(p)-1:];lo=int(rate/1800);hi=int(rate/80);lag=lo+np.argmax(c[lo:hi]);freq=rate/lag;midi=round(69+12*np.log2(freq/440));cents=1200*np.log2(freq/(440*2**((midi-69)/12)))
y=x[max(0,onset-int(.01*rate)):min(len(x),onset+int(2.5*rate))].copy();y=y/max(abs(y))*.3;n=int(.03*rate);y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n);b=io.BytesIO();write(b,rate,(y*32767).astype(np.int16));(r/'public/static/sample-guzheng.json').write_text(json.dumps({str(midi):'data:audio/wav;base64,'+base64.b64encode(b.getvalue()).decode()}));print({'midi':midi,'frequency':round(freq,2),'cents':round(cents,1),'onset':round(onset/rate,3)})
