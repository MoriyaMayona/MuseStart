from pathlib import Path
import struct,json
P=Path('MIDI谱子')
def vl(n):
 a=[n&127];n>>=7
 while n:a.insert(0,(n&127)|128);n>>=7
 return bytes(a)
def readvl(b,i):
 n=0
 while True:
  v=b[i];i+=1;n=n*128+(v&127)
  if v<128:return n,i
def parse(b):
 i=t=0;out=[];status=0
 while i<len(b):
  dt,i=readvl(b,i);t+=dt;s=b[i]
  if s>=128:i+=1;status=s
  else:s=status
  if s==255:
   typ=b[i];i+=1;n,i=readvl(b,i);v=b[i:i+n];i+=n
   if typ!=47:out.append((t,bytes([255,typ])+vl(n)+v))
  else:
   n=1 if s&240 in (192,208) else 2;v=b[i:i+n];i+=n;out.append((t,bytes([s])+v))
 return out
def chunk(ev,end):
 d=b'';last=0
 for t,b in sorted(ev,key=lambda x:x[0]):
  t=round(t);d+=vl(t-last)+b;last=t
 d+=vl(end-last)+b'\xff\x2f\0';return b'MTrk'+struct.pack('>I',len(d))+d
def meta(s):
 b=s.encode();return b'\xff\x03'+vl(len(b))+b
scores={'小星星':['C','F C','F C','G7 C','C F','C G7','C F','C G7','C','F C','F C','G7 C'],'欢乐颂':['C','G7','C','G7','C','G7','C G7','C','G7 C','G7 C','G7 C','G7','C','G7','C G7','C']}
voicings={'C':[48,55,60,64],'F':[41,57,60,65],'G7':[43,55,59,62,65]}
for name,bars in scores.items():
 raw=(P/(name+'_经典和弦版.mid')).read_bytes();pos=14;tracks=[]
 while pos<len(raw):
  n=int.from_bytes(raw[pos+4:pos+8],'big');tracks.append(parse(raw[pos+8:pos+8+n]));pos+=n+8
 jazz=name=='小星星';title=name+('_3拍爵士圆舞曲' if jazz else '_6拍蓝调摇摆');bpm=112 if jazz else 96;end=len(bars)*1440
 control=[(0,meta(title)),(0,b'\xff\x51\x03'+round(60000000/bpm).to_bytes(3,'big')),(0,b'\xff\x58\x04'+bytes([3 if jazz else 6,2 if jazz else 3,24 if jazz else 36,8]))]
 melody=[(round(t*.75),b) for t,b in tracks[1]]
 chords=[(0,meta('Chords - Electric Piano')),(0,b'\xc1\x04')];drums=[(0,meta('Drums - Jazz Waltz' if jazz else 'Drums - Slow Shuffle'))]
 def note(ev,ch,t,p,d,v):ev.extend([(round(t),bytes([144+ch,p,v])),(round(t+d),bytes([128+ch,p,0]))])
 for bar,s in enumerate(bars):
  ns=s.split();span=1440//len(ns)
  for j,c in enumerate(ns):
   start=bar*1440+j*span;ps=voicings[c]
   note(chords,1,start,ps[0],span*.84,64)
   # Spread voicing, one comping gesture per harmonic event.
   for k,p in enumerate(ps[1:]):
    off=(120+k*120) if jazz else (k*80)
    note(chords,1,start+off,p,min(span-off-24,span*.55),57+k*3)
  for i in range(6):
   t=bar*1440+i*240
   note(drums,9,t,51 if jazz else 42,60,54 if i in (0,3) else 38)
  if jazz:
   note(drums,9,bar*1440,36,65,55)
   for off in (480,960):note(drums,9,bar*1440+off,44,65,48)
   note(drums,9,bar*1440+(840 if bar%2 else 720),37,60,44)
  else:
   note(drums,9,bar*1440,36,65,72);note(drums,9,bar*1440+720,38,65,64)
   if bar%2:note(drums,9,bar*1440+1200,36,60,52)
  if bar%4==3:
   for off,p in [(1200,45),(1320,38)]:note(drums,9,bar*1440+off,p,60,48)
 result=b'MThd'+struct.pack('>IHHH',6,1,4,480)+b''.join(chunk(e,end) for e in [control,melody,chords,drums])
 target=P/(title+'.mid');target.write_bytes(result)
 old=[b[1] for t,b in tracks[1] if b[0]&240==144 and b[2]>0]
 new=[b[1] for t,b in melody if b[0]&240==144 and b[2]>0]
 assert old==new
 assert all(round(t*.75)==nt for (t,b),(nt,nb) in zip(tracks[1],melody))
 print(title,'OK',len(old),'melody notes;',len(bars),'bars')
(P/'改编说明.txt').write_text('小星星：3/4爵士圆舞曲，112 BPM。欢乐颂：6/8蓝调摇摆风，四分音符96 BPM（附点四分音符64）。\n保持经典和弦版旋律音高、顺序，原每小节四拍等比例改为三拍；和弦与旋律同步缩放。\n和弦仍为C、F、G7，属于对话框大三、属七；不添加九音等额外和弦音。电钢琴采用开放排列、错位分解，鼓点各有风格及每四小节过门。\n蓝调摇摆风指节奏与音色，未改写成十二小节蓝调，也未加入蓝调旋律音。\n',encoding='utf-8')
