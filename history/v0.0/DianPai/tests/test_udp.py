import json, socket, time, uuid
HOST=('127.0.0.1',15160)
s=socket.socket(socket.AF_INET,socket.SOCK_DGRAM);s.settimeout(2)
session='test-'+uuid.uuid4().hex
seq=0

def request(kind, retry=False, **fields):
 global seq
 if not retry: seq+=1
 message=dict(v=1,session=session,seq=seq,type=kind,**fields)
 payload=json.dumps(message).encode()
 for attempt in range(4):
  s.sendto(payload,HOST)
  deadline=time.monotonic()+2
  while time.monotonic()<deadline:
   reply=json.loads(s.recv(4096))
   if reply.get('ack')==seq:return reply
 raise TimeoutError(message)

initial=request('hello')
request('button',control='pause')
target=request('pattern.select',value=23)
old_value=int(target['cells'][48])
reply=request('step.set',track=3,step=0,value=1)
assert reply['cells'][48]=='1'
revision=reply['revision']
reply=request('step.set',retry=True,track=3,step=0,value=1)
assert reply['revision']==revision, 'duplicate applied twice'
reply=request('step.set',track=3,step=16,value=1)
assert reply['status']=='rejected'
request('step.set',track=3,step=0,value=old_value)
reply=request('pattern.select',value=initial['selected'])
print(json.dumps(dict(result='PASS',checks=['UDP handshake','absolute step state','duplicate suppression','invalid step rejection','segment restored'],initial=initial),ensure_ascii=False,indent=2))
