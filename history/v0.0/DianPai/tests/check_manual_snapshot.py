import socket,json,uuid
s=socket.socket(socket.AF_INET,socket.SOCK_DGRAM);s.settimeout(3)
session='manual-check-'+uuid.uuid4().hex
for seq,kind,extra in [(1,'hello',{}),(2,'step.set',dict(track=0,step=16,value=1))]:
 s.sendto(json.dumps(dict(v=1,seq=seq,session=session,type=kind,**extra)).encode(),('127.0.0.1',15160))
 while True:
  r=json.loads(s.recv(4096))
  if r.get('ack')==seq:break
 assert len(r['physicalCells'])==64 and len(r['cells'])==64
 if seq==2:assert r['status']=='rejected'
print(json.dumps(dict(result='PASS',separate_physical_and_memory_fields=True,invalid_input_rejected=True),indent=2))
