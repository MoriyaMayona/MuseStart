import sys,json
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT.parent/'SimulatorV2/.deps'))
from hardware import BRIDGE
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
 def log_message(self,*a):pass
 def send(self,data,status=200):
  b=json.dumps(data).encode();self.send_response(status);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
 def do_GET(self):
  if self.path=='/status':
   with BRIDGE.condition:events=list(BRIDGE.events)
   snaps=[e for e in events if e['type']=='snapshot']
   return self.send({**BRIDGE.ports(),'devices':BRIDGE.devices,'snapshot':snaps[-1] if snaps else None})
  return super().do_GET()
 def do_POST(self):
  if self.headers.get('Origin') not in (None,'http://localhost:8771','http://127.0.0.1:8771'):return self.send({'error':'localhost only'},403)
  try:
   b=json.loads(self.rfile.read(min(int(self.headers.get('Content-Length',0)),1000)))
   if self.path=='/connect':BRIDGE.connect(b['port'])
   elif self.path=='/disconnect':BRIDGE.disconnect(b['port'])
   else:return self.send({'error':'unknown route'},404)
   self.send({'ok':True})
  except Exception as e:self.send({'error':str(e)},400)
ThreadingHTTPServer(('127.0.0.1',8771),Handler).serve_forever()
