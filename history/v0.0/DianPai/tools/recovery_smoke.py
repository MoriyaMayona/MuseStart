import socket,json
s=socket.socket(socket.AF_INET,socket.SOCK_DGRAM);s.settimeout(4)
s.sendto(json.dumps(dict(v=1,seq=1,session='recovery-smoke',type='state.get')).encode(),('127.0.0.1',15160))
x=json.loads(s.recv(4096));print(json.dumps({k:x[k] for k in ['v','status','activeSteps','narration','recording','exporting']},ensure_ascii=False));assert len(x['cells'])==len(x['physicalCells'])==64
