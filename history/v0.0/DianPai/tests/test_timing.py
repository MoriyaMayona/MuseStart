"""Live timing test; pauses playback and temporarily changes meter/tempo, then restores settings."""
import socket,json,time,uuid
sock=socket.socket(socket.AF_INET,socket.SOCK_DGRAM);sock.settimeout(2)
session='timing-'+uuid.uuid4().hex;seq=0

def req(t,**kw):
 global seq
 seq+=1;b=json.dumps(dict(v=1,session=session,seq=seq,type=t,**kw)).encode()
 for _ in range(3):
  sock.sendto(b,('127.0.0.1',15160))
  deadline=time.monotonic()+2
  while time.monotonic()<deadline:
   r=json.loads(sock.recv(4096))
   if r.get('ack')==seq:return r
 raise TimeoutError(t)

def turn(control,delta):
 while delta:
  chunk=max(-20,min(20,delta));req('encoder',control=control,delta=chunk);delta-=chunk

initial=req('hello');result={}
try:
 req('button',control='pause')
 if initial['chain']:req('button',control='mode')
 req('detent.set',control='meter',value=0);turn('meter',3-initial['numerator'])
 req('detent.set',control='meter',value=1)
 denominators=[2,4,8,16]
 for _ in range(abs(denominators.index(initial['denominator'])-1)):
  req('encoder',control='meter',delta=1 if initial['denominator']<4 else -1)
 req('detent.set',control='level',value=1);turn('level',int(240-initial['bpm']))
 req('button',control='restart')
 first=None;cycle=None;seen=set();deadline=time.monotonic()+6
 while time.monotonic()<deadline:
  r=req('state.get');step=r['playStep'];seen.add(step);now=time.monotonic()
  if step==0:
   if first is None:first=now
   elif 14 in seen:cycle=now-first;break
  time.sleep(.025)
 assert 15 not in seen and all(x in seen for x in range(15)),seen
 assert cycle is not None and abs(cycle-3.75)<.18,cycle
 req('button',control='pause');r=req('state.get');paused=r['playStep'];time.sleep(.4)
 assert req('state.get')['playStep']==paused,'pause advanced'
 result=dict(result='PASS',active_steps=15,observed=sorted(seen),cycle_seconds=cycle,expected_seconds=3.75,pause_retains_position=True)
finally:
 req('button',control='pause')
 req('detent.set',control='meter',value=0);turn('meter',initial['numerator']-3)
 req('detent.set',control='meter',value=1)
 for _ in range(abs(denominators.index(initial['denominator'])-1)):
  req('encoder',control='meter',delta=1 if initial['denominator']>4 else -1)
 req('detent.set',control='level',value=1);turn('level',int(initial['bpm']-240))
 req('detent.set',control='meter',value=int(initial['meterDown']))
 req('detent.set',control='level',value=int(initial['levelDown']))
 if initial['chain']:req('button',control='mode')
print(json.dumps(result,indent=2))
