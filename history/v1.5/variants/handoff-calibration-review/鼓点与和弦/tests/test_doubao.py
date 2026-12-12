import sys,json,base64,tempfile,threading,queue,time,unittest,urllib.request,urllib.error,logging
from http import HTTPStatus
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path[:0]=[str(ROOT),str(ROOT/'vendor')]
from studio_config import ConfigStore,ServiceFault
from studio_tools import valid_tool_arguments,TOOLS
from doubao import session_event
import server
from websockets.sync.server import serve
from websockets.sync.client import connect
from websockets.exceptions import ConnectionClosed,InvalidStatus
logging.getLogger('websockets.server').setLevel(logging.CRITICAL)

class ConfigTests(unittest.TestCase):
 def test_environment_precedence_preservation_and_public_status(self):
  with tempfile.TemporaryDirectory(dir=ROOT/'tests') as folder:
   store=ConfigStore(folder,{});self.assertFalse(store.status()['configured']);store.save({'apiKey':'fixture-file','voice':'test_voice','speed':-10});store.save({'apiKey':'','speed':-20});self.assertEqual(store.load()['apiKey'],'fixture-file');self.assertEqual(store.status()['speed'],-20)
   env=ConfigStore(folder,{'DOUBAO_API_KEY':'fixture-env'});self.assertEqual(env.load()['apiKey'],'fixture-env');self.assertTrue(env.status()['environmentKey']);self.assertNotIn('fixture-',json.dumps(env.status()))
   with self.assertRaises(ServiceFault):store.save({'apiKey':'new-fixture','speed':1000})
   self.assertEqual(store.load()['apiKey'],'fixture-file')
 def test_read_failure_distinct_from_missing(self):
  with tempfile.TemporaryDirectory(dir=ROOT/'tests') as folder:
   store=ConfigStore(folder,{});store.file.parent.mkdir();store.file.write_text('{bad json');self.assertEqual(store.status()['error']['code'],'CONFIG_READ')
 def test_only_port_is_accepted_from_legacy_dotenv(self):
  with tempfile.TemporaryDirectory(dir=ROOT/'tests') as folder:
   root=Path(folder);(root/'.env').write_text('DOUBAO_API_KEY=ignored-fixture\nPORT=9876\n');store=ConfigStore(root,{});self.assertFalse(store.status()['configured']);self.assertEqual(store.env['PORT'],'9876');store.save({'apiKey':'json-fixture'});self.assertEqual(store.load()['apiKey'],'json-fixture')
 def test_legacy_migration_is_backend_only_and_keeps_source(self):
  with tempfile.TemporaryDirectory(dir=ROOT/'tests') as folder:
   root=Path(folder);old=root/'old';old.mkdir();(old/'doubao.json').write_text(json.dumps({'apiKey':'fixture-legacy','speed':-10}));project=root/'new';project.mkdir();store=ConfigStore(project,{'DIANPAI_CONFIG_DIR':str(old)});store.migrate_legacy();self.assertEqual(store.load()['apiKey'],'fixture-legacy');self.assertTrue((old/'doubao.json').exists());self.assertNotIn('fixture-legacy',json.dumps(store.status()))
 def test_shared_tools_strict(self):
  for tool in TOOLS:self.assertNotIn(tool['name'],['keyboard_layout','guide_key','set_teaching_mode'])
  self.assertTrue(valid_tool_arguments('select_drum_pattern',{'option':2}));self.assertFalse(valid_tool_arguments('select_drum_pattern',{'option':4}));self.assertFalse(valid_tool_arguments('set_tempo',{'bpm':True}));self.assertFalse(valid_tool_arguments('stop',{'extra':1}));self.assertFalse(valid_tool_arguments('set_music_volume',{'operation':'set'}));self.assertTrue(valid_tool_arguments('set_music_volume',{'operation':'decrease'}));self.assertTrue(valid_tool_arguments('set_assistant_volume',{'operation':'set','level':0}));self.assertFalse(valid_tool_arguments('set_timbre',{'target':'chords','timbre':'acoustic'}))

class ProtocolTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.tmp=tempfile.TemporaryDirectory(dir=ROOT/'tests');cls.events=queue.Queue();cls.remotes=queue.Queue()
  def provider(ws):
   cls.remotes.put(ws)
   try:
    for raw in ws:
     ev=json.loads(raw);cls.events.put(ev)
     if ev['type']=='session.create':ws.send(json.dumps({'type':'session.created'}))
     if ev['type']=='session.close':ws.send(json.dumps({'type':'session.closed'}));break
   except ConnectionClosed:pass
  cls.mock=serve(provider,'127.0.0.1',0);threading.Thread(target=cls.mock.serve_forever,daemon=True).start();cls.app=server.create_server(0,0,root=cls.tmp.name,env={},upstream_url=f'ws://127.0.0.1:{cls.mock.socket.getsockname()[1]}');threading.Thread(target=cls.app.serve_forever,daemon=True).start();cls.origin=f'http://127.0.0.1:{cls.app.server_port}'
 @classmethod
 def tearDownClass(cls):cls.app.voice.server.shutdown();cls.app.shutdown();cls.app.server_close();cls.mock.shutdown();cls.tmp.cleanup()
 def setUp(self):
  for _ in range(100):
   if not self.app.voice.active.locked():break
   time.sleep(.01)
  self.app.store.save({'apiKey':'test-fixture-only'})
  for q in (self.events,self.remotes):
   while not q.empty():q.get_nowait()
 def ws(self,token=None,origin=None):return connect(f'ws://127.0.0.1:{self.app.voice.ws_port}/voice?token={token or self.app.token}',origin=origin or self.origin,proxy=None,close_timeout=1)
 def begin(self,ws):
  ws.send(json.dumps({'type':'start','context':{'selected':{'volume':65},'tutorial':None}}));self.assertEqual(json.loads(ws.recv(timeout=3))['type'],'session.created');event=self.events.get(timeout=3)
  while event.get('type')!='session.create':event=self.events.get(timeout=3)
  self.assertEqual(event['session']['model'],'1.2.6.1');self.assertNotIn('14键',event['session']['instructions']);return self.remotes.get(timeout=3)
 def end(self,ws):
  ws.send(json.dumps({'type':'end'}));self.assertEqual(json.loads(ws.recv(timeout=3))['type'],'session.closed')
  for _ in range(100):
   if not self.app.voice.active.locked():return
   time.sleep(.02)
 def request(self,path,body=None,token=True):
  req=urllib.request.Request(self.origin+path,data=json.dumps(body).encode() if body is not None else None,headers={'Content-Type':'application/json',**({'X-Studio-Token':self.app.token} if token else {})});return urllib.request.urlopen(req,timeout=3)
 def test_missing_key_never_opens_upstream(self):
  self.app.store.file.unlink()
  with self.ws() as ws:
   ws.send(json.dumps({'type':'start','context':{}}));e=json.loads(ws.recv(timeout=3));self.assertEqual(e['code'],'CONFIG_MISSING')
  self.assertTrue(self.events.empty())
 def test_origin_and_token_guard(self):
  with self.assertRaises(InvalidStatus):self.ws(origin='https://invalid.example')
  with self.ws(token='invalid') as ws:
   with self.assertRaises(ConnectionClosed):ws.recv(timeout=2)
 def test_audio_mute_interrupt_state_and_close(self):
  with self.ws() as ws:
   remote=self.begin(ws);audio=base64.b64encode(bytes(640)).decode();ws.send(json.dumps({'type':'audio','audio':audio}));self.assertEqual(self.events.get(timeout=2)['type'],'input_audio_buffer.append')
   for event,expected in [({'type':'mute','value':True},'input_audio_mute.commit'),({'type':'mute','value':False},'input_audio_unmute.commit'),({'type':'interrupt'},'response.cancel')]:ws.send(json.dumps(event));self.assertEqual(self.events.get(timeout=2)['type'],expected)
   ws.send(json.dumps({'type':'context','context':{'selected':{'bpm':93}}}));self.assertIn('93',self.events.get(timeout=2)['session']['instructions']);self.end(ws)
 def test_tool_validation_pairing_duplicates_and_stop_fence(self):
  with self.ws() as ws:
   remote=self.begin(ws);remote.send(json.dumps({'type':'response.function_call_arguments.done','items':[{'call_id':'v','name':'set_music_volume','arguments':'{"operation":"decrease"}'},{'call_id':'bad','name':'select_drum_pattern','arguments':'{"option":8}'}]}));batch=json.loads(ws.recv(timeout=2));self.assertEqual(len(batch['items']),1)
   ws.send(json.dumps({'type':'tool_results','batch_id':batch['batch_id'],'items':[{'call_id':'v','result':{'ok':True,'level':55}}]}));outputs=self.events.get(timeout=2)['items'];self.assertEqual(len(outputs),2);self.assertFalse(json.loads(outputs[1]['content'][0]['text'])['ok'])
   remote.send(json.dumps({'type':'response.function_call_arguments.done','items':[{'call_id':'v','name':'set_music_volume','arguments':'{"operation":"decrease"}'}]}))
   with self.assertRaises(TimeoutError):ws.recv(timeout=.2)
   ws.send(json.dumps({'type':'stop_fence'}));self.assertEqual(self.events.get(timeout=2)['type'],'response.cancel');remote.send(json.dumps({'type':'response.function_call_arguments.done','items':[{'call_id':'old-play','name':'start_loop','arguments':'{}'}]}));blocked=self.events.get(timeout=2);self.assertFalse(json.loads(blocked['items'][0]['content'][0]['text'])['ok'])
   remote.send(json.dumps({'type':'conversation.item.input_audio_transcription.started'}));self.assertEqual(json.loads(ws.recv(timeout=2))['type'],'conversation.item.input_audio_transcription.started');remote.send(json.dumps({'type':'response.function_call_arguments.done','items':[{'call_id':'new-play','name':'start_loop','arguments':'{}'}]}));batch=json.loads(ws.recv(timeout=2));self.assertEqual(batch['items'][0]['name'],'start_loop');self.end(ws)
 def test_http_config_private_and_text_missing_explicit(self):
  with self.request('/api/status') as r:status=json.load(r)
  self.assertTrue(status['ready']);self.assertNotIn('test-fixture-only',json.dumps(status));self.assertEqual(status['provider'],'doubao')
  with self.assertRaises(urllib.error.HTTPError) as cm:self.request('/api/voice/config',{'apiKey':'wrong'},False)
  self.assertEqual(cm.exception.code,403)
  with self.assertRaises(urllib.error.HTTPError) as cm:self.request('/api/chat',{'message':'开放问题','context':{},'history':[]})
  self.assertEqual(json.load(cm.exception)['error']['code'],'TEXT_CONFIG_MISSING')
  for path in ['/.local/doubao.json','/doubao.py','/reference/dianpai/doubao.py']:
   with self.assertRaises(urllib.error.HTTPError) as cm:self.request(path)
   self.assertEqual(cm.exception.code,404)
 def test_read_failure_is_not_auth_failure(self):
  self.app.store.file.write_text('{bad')
  with self.ws() as ws:ws.send(json.dumps({'type':'start','context':{}}));self.assertEqual(json.loads(ws.recv(timeout=2))['code'],'CONFIG_READ')
 def test_actual_upstream_handshake_auth_and_permission(self):
  original=self.app.voice.upstream_url
  for status,code in [(HTTPStatus.UNAUTHORIZED,'UPSTREAM_AUTH'),(HTTPStatus.FORBIDDEN,'UPSTREAM_PERMISSION'),(HTTPStatus.NOT_FOUND,'UPSTREAM_ENDPOINT')]:
   mock=serve(lambda ws:None,'127.0.0.1',0,process_request=lambda connection,request:connection.respond(status,'test rejection'));threading.Thread(target=mock.serve_forever,daemon=True).start();self.app.voice.upstream_url=f'ws://127.0.0.1:{mock.socket.getsockname()[1]}'
   try:
    with self.ws() as ws:ws.send(json.dumps({'type':'start','context':{}}));self.assertEqual(json.loads(ws.recv(timeout=3))['code'],code)
    for _ in range(100):
     if not self.app.voice.active.locked():break
     time.sleep(.01)
   finally:mock.shutdown();self.app.voice.upstream_url=original
 def test_single_session_released_after_end(self):
  with self.ws() as first:
   self.begin(first)
   with self.ws() as second:
    second.send(json.dumps({'type':'start','context':{}}));self.assertEqual(json.loads(second.recv(timeout=2))['code'],'SESSION_BUSY')
   self.end(first)
  with self.ws() as again:self.begin(again);self.end(again)

if __name__=='__main__':unittest.main(verbosity=2)
