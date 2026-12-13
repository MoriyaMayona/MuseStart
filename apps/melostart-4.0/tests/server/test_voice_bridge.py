import json,sys,tempfile,threading,unittest
from pathlib import Path
sys.path[:0]=[str(Path(__file__).resolve().parents[2]/'server'),str(Path(__file__).resolve().parents[2]/'server/vendor')]
from websockets.sync.server import serve
from websockets.sync.client import connect
from doubao import VoiceBridge
from studio_config import ConfigStore
class VoiceBridgeSchemaTests(unittest.TestCase):
 def test_initial_update_and_omitted_args_use_voice_adapter(self):
  seen=[];failures=[]
  def validate(node):
   if isinstance(node,dict):
    if 'type' in node:self.assertIsInstance(node['type'],str)
    for v in node.values():validate(v)
   elif isinstance(node,list):
    for v in node:validate(v)
  def upstream(ws):
   try:
    first=json.loads(ws.recv(timeout=5));validate(first['session']['tools']);seen.append('initial')
    ws.send(json.dumps({'type':'session.created'}))
    ws.send(json.dumps({'type':'response.function_call_arguments.done','items':[{'name':'recording_setup','call_id':'one','arguments':json.dumps({'action':'new','meter':'4/4'})}]}))
    while True:
     event=json.loads(ws.recv(timeout=5))
     if event['type']=='session.update':validate(event['session']['tools']);seen.append('update');ws.send(json.dumps({'type':'response.output_text.done','text':'checked'}));break
   except Exception as e:failures.append(str(e))
  with tempfile.TemporaryDirectory() as folder:
   provider=serve(upstream,'127.0.0.1',0);threading.Thread(target=provider.serve_forever,daemon=True).start()
   bridge=VoiceBridge(12345,0,ConfigStore(folder,env={'DOUBAO_API_KEY':'local-test-key'}),'local-token',upstream_url='ws://127.0.0.1:'+str(provider.socket.getsockname()[1]));bridge.start()
   try:
    with connect('ws://127.0.0.1:'+str(bridge.ws_port)+'/voice?token=local-token',origin='http://127.0.0.1:12345') as client:
     client.send(json.dumps({'type':'start','context':{'mode':'multitrack'}}));self.assertEqual(json.loads(client.recv(timeout=5))['type'],'session.created')
     event=json.loads(client.recv(timeout=5));self.assertEqual(event['type'],'bridge.tools');args=event['items'][0]['arguments'];self.assertEqual(args['meter'],'4/4');self.assertIsNone(args['bpm']);self.assertIsNone(args['projectId'])
     client.send(json.dumps({'type':'tool_results','batch_id':event['batch_id'],'items':[{'call_id':'one','result':{'ok':True,'data':{}}}]}));client.send(json.dumps({'type':'context','context':{'mode':'multitrack'}}))
     reply=json.loads(client.recv(timeout=5));self.assertEqual(reply['type'],'response.output_text.done')
    self.assertEqual(seen,['initial','update']);self.assertEqual(failures,[])
   finally:bridge.server.shutdown();provider.shutdown()
if __name__=='__main__':unittest.main()
