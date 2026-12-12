from pathlib import Path
import struct,json

def parse(path):
 b=path.read_bytes();fmt,nt,ppq=struct.unpack('>HHH',b[8:14]);pos=8+int.from_bytes(b[4:8],'big');tracks=[];meta=[]
 def var(data,i):
  v=0
  while True:
   x=data[i];i+=1;v=v*128+(x&127)
   if x<128:return v,i
 for ti in range(nt):
  size=int.from_bytes(b[pos+4:pos+8],'big');d=b[pos+8:pos+8+size];pos+=8+size;i=0;t=0;running=None;on={};notes=[];name=''
  while i<len(d):
   dt,i=var(d,i);t+=dt;st=d[i]
   if st<128:st=running
   else:i+=1
   if st==255:
    typ=d[i];i+=1;n,i=var(d,i);v=d[i:i+n];i+=n
    if typ==3:name=v.decode('utf-8',errors='replace')
    if typ in [81,88,89]:meta.append({'type':typ,'tick':t,'data':list(v)})
   elif st in [240,247]:n,i=var(d,i);i+=n
   else:
    running=st;n=1 if st>>4 in [12,13] else 2;v=d[i:i+n];i+=n;ch=st&15
    if st>>4==9 and v[1]>0:on.setdefault((ch,v[0]),[]).append((t,v[1]))
    elif st>>4==8 or st>>4==9 and v[1]==0:
     q=on.get((ch,v[0]),[])
     if q:
      start,vel=q.pop(0);notes.append({'start':start/ppq,'duration':(t-start)/ppq,'midi':v[0],'velocity':vel,'channel':ch})
  tracks.append({'name':name,'notes':sorted(notes,key=lambda x:(x['start'],x['midi']))})
 return {'title':path.stem,'ppq':ppq,'meta':meta,'tracks':tracks}
all=[]
for p in Path('MIDI谱子').glob('*经典和弦版.mid'):
 r=parse(p);all.append(r);print(r['title'],r['ppq'],r['meta']);
 for tr in r['tracks']:print(tr['name'],len(tr['notes']),tr['notes'][:8])
Path('work/parsed-midi.json').write_text(json.dumps(all,ensure_ascii=False),encoding='utf-8')
