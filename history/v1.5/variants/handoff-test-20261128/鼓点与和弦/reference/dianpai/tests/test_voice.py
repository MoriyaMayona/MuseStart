"""No paid provider calls. Exercise the actual relay against a local mock provider."""
import base64
import json
from pathlib import Path
import queue
import sys
import tempfile
import threading
import time
import unittest
import urllib.request
import urllib.error
ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT), str(ROOT / '.deps')]
import doubao
from server import Handler, ThreadingHTTPServer
from websockets.sync.client import connect
from websockets.sync.server import serve
from websockets.exceptions import ConnectionClosed, InvalidStatus

class VoiceIntegration(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        cls.old_config = doubao.CONFIG
        doubao.CONFIG = Path(cls.temp.name) / 'doubao.json'
        cls.received = queue.Queue()
        cls.remote = queue.Queue()
        def provider(ws):
            cls.remote.put(ws)
            try:
                for raw in ws:
                    event = json.loads(raw); cls.received.put(event)
                    if event['type'] == 'session.create':
                        ws.send(json.dumps({'type':'session.created','session':{'id':'test'}}))
                    if event['type'] == 'session.close':
                        ws.send(json.dumps({'type':'session.closed'})); break
            except ConnectionClosed: pass
        cls.mock = serve(provider, '127.0.0.1', 0)
        threading.Thread(target=cls.mock.serve_forever,daemon=True).start()
        cls.original_url = doubao.UPSTREAM_URL
        doubao.UPSTREAM_URL = f'ws://127.0.0.1:{cls.mock.socket.getsockname()[1]}'
        cls.http = ThreadingHTTPServer(('127.0.0.1',0),Handler)
        cls.port = cls.http.server_port
        cls.bridge = doubao.VoiceBridge(cls.port,0); cls.bridge.start(); cls.http.voice=cls.bridge
        threading.Thread(target=cls.http.serve_forever,daemon=True).start()
        cls.origin=f'http://127.0.0.1:{cls.port}'
    @classmethod
    def tearDownClass(cls):
        cls.bridge.server.shutdown(); cls.mock.shutdown(); cls.http.shutdown(); cls.http.server_close()
        doubao.CONFIG=cls.old_config; doubao.UPSTREAM_URL=cls.original_url; cls.temp.cleanup()
    def setUp(self):
        for q in [self.received,self.remote]:
            while not q.empty(): q.get_nowait()
        doubao.save_configuration({'apiKey':'test-only-local-secret','voice':doubao.VOICE,'speed':-10})
    def request(self,path,data=None,headers=None):
        req=urllib.request.Request(self.origin+path, data=json.dumps(data).encode() if data is not None else None,
             headers={'Content-Type':'application/json',**(headers or {})})
        with urllib.request.urlopen(req,timeout=3) as r: return json.load(r)
    def ws(self,token=None,origin=None):
        return connect(f'ws://127.0.0.1:{self.bridge.ws_port}/voice?token={token or doubao.TOKEN}',
                       origin=origin or self.origin,proxy=None,close_timeout=1)
    def begin(self,ws):
        ws.send(json.dumps({'type':'start','context':{'track':'melody','bar':2}}))
        self.assertEqual(json.loads(ws.recv(timeout=3))['type'],'session.created')
        return self.received.get(timeout=3)
    def end(self,ws):
        ws.send(json.dumps({'type':'end'})); self.assertEqual(json.loads(ws.recv(timeout=3))['type'],'session.closed')
        for _ in range(100):
            if not doubao.ACTIVE.locked(): break
            time.sleep(.01)
    def test_config_is_masked_and_changes_are_authenticated(self):
        status=self.request('/api/status')
        self.assertTrue(status['configured']); self.assertNotIn('test-only-local-secret',json.dumps(status))
        with self.assertRaises(urllib.error.HTTPError) as exc:
            self.request('/api/voice/config',{'apiKey':'bad'})
        self.assertEqual(exc.exception.code,403)
        self.request('/api/voice/config',{'apiKey':'','voice':doubao.VOICE,'speed':-20},{'X-Dianpai-Token':doubao.TOKEN})
        self.assertEqual(doubao.configuration()['apiKey'],'test-only-local-secret')
        self.assertEqual(doubao.configuration()['speed'],-20)
        with self.assertRaises(urllib.error.HTTPError):
            self.request('/api/voice/config',{'apiKey':'new','speed':900},{'X-Dianpai-Token':doubao.TOKEN})
        self.assertEqual(doubao.configuration()['apiKey'],'test-only-local-secret')
    def test_origins_and_tokens_block_unrelated_websites(self):
        with self.assertRaises(InvalidStatus): self.ws(origin='https://unrelated.example')
        with self.ws(token='invalid') as ws:
            with self.assertRaises(ConnectionClosed): ws.recv(timeout=2)
    def test_missing_key_does_not_contact_provider(self):
        doubao.CONFIG.unlink()
        with self.ws() as ws:
            ws.send(json.dumps({'type':'start','context':{}}))
            ev=json.loads(ws.recv(timeout=3)); self.assertEqual(ev['type'],'bridge.error')
            self.assertIn('API Key',ev['message'])
        self.assertTrue(self.received.empty())
    def test_audio_mute_interrupt_context_tools_and_clean_shutdown(self):
        with self.ws() as ws:
            create=self.begin(ws); remote=self.remote.get(timeout=2)
            self.assertEqual(create['session']['model'],'1.2.6.1')
            self.assertEqual(create['session']['audio']['output']['format']['type'],'pcm_s16le')
            self.assertIn('14枚',create['session']['instructions'])
            audio=base64.b64encode(bytes(640)).decode()
            ws.send(json.dumps({'type':'audio','audio':audio}))
            self.assertEqual(self.received.get(timeout=2)['audio'],audio)
            for typ,value,expected in [('mute',True,'input_audio_mute.commit'),('mute',False,'input_audio_unmute.commit'),('interrupt',None,'response.cancel')]:
                ws.send(json.dumps({'type':typ,'value':value})); self.assertEqual(self.received.get(timeout=2)['type'],expected)
            ws.send(json.dumps({'type':'context','context':{'bar':3}}))
            self.assertIn('"bar": 3',self.received.get(timeout=2)['session']['instructions'])
            remote.send(json.dumps({'type':'response.function_call_arguments.done','items':[
                {'call_id':'q','name':'query','arguments':'{}'},
                {'call_id':'evil','name':'delete_project','arguments':'{}'}]}))
            batch=json.loads(ws.recv(timeout=2)); self.assertEqual(batch['type'],'bridge.tools')
            self.assertEqual(batch['items'],[{'call_id':'q','name':'query'}])
            ws.send(json.dumps({'type':'tool_results','batch_id':batch['batch_id'],'items':[{'call_id':'q','result':{'bar':3}}]}))
            result=self.received.get(timeout=2)
            self.assertEqual(len(result['items']),2)
            self.assertFalse(json.loads(result['items'][1]['content'][0]['text'])['ok'])
            remote.send(json.dumps({'type':'response.output_audio.delta','delta':audio}))
            self.assertEqual(json.loads(ws.recv(timeout=2))['delta'],audio)
            self.end(ws)
    def test_spatial_arguments_and_exact_hardware_feedback_are_relayed(self):
        with self.ws() as ws:
            create=self.begin(ws); remote=self.remote.get(timeout=2)
            tools={t['name']:t for t in create['session']['tools']}
            self.assertEqual(tools['guide_key']['parameters']['required'],['note'])
            remote.send(json.dumps({'type':'response.function_call_arguments.done','items':[
                {'call_id':'locate','name':'locate_key','arguments':'{"note":"C4"}'},
                {'call_id':'invalid','name':'guide_key','arguments':'{"note":"C4","steps":7}'},
                {'call_id':'missing','name':'guide_key','arguments':'{}'}]}))
            batch=json.loads(ws.recv(timeout=2))
            self.assertEqual(batch['items'],[{'call_id':'locate','name':'locate_key','arguments':{'note':'C4'}}])
            ws.send(json.dumps({'type':'tool_results','batch_id':batch['batch_id'],'items':[
                {'call_id':'locate','result':{'ok':True,'text':'同一排向左移动7个键'}}]}))
            result=self.received.get(timeout=2)
            self.assertEqual(len(result['items']),3)
            self.assertIn('7',result['items'][0]['content'][0]['text'])
            self.end(ws)
    def test_key_voice_uses_real_event_then_signals_precise_pitch_after_audio(self):
        from hardware import BRIDGE
        actual=BRIDGE.ingest({'v':1,'type':'note.on','key':8},'COM99')
        revision=actual['revision']; ident=str(revision)
        with self.ws() as ws:
            self.begin(ws);remote=self.remote.get(timeout=2)
            ws.send(json.dumps({'type':'key_announce','key':9,'revision':revision}))
            self.assertEqual(self.received.get(timeout=2)['type'],'response.cancel')
            speech=self.received.get(timeout=2)
            self.assertEqual(speech['type'],'speech_text_buffer.commit');self.assertEqual(speech['text'],'D4')
            # The provider does not have to acknowledge a cancel while idle.
            remote.send(json.dumps({'type':'response.output_audio.started','question_id':'key-q'}))
            started=json.loads(ws.recv(timeout=2))
            self.assertEqual((started['type'],started['note'],started['midi']),('bridge.key_start','D4',62))
            self.assertEqual(json.loads(ws.recv(timeout=2))['type'],'response.output_audio.started')
            remote.send(json.dumps({'type':'response.output_audio.delta','delta':'AA==','question_id':'key-q'}))
            self.assertEqual(json.loads(ws.recv(timeout=2))['bridge_key_id'],ident)
            remote.send(json.dumps({'type':'response.output_audio.done','question_id':'key-q'}))
            self.assertEqual(json.loads(ws.recv(timeout=2))['type'],'response.output_audio.done')
            self.assertEqual(json.loads(ws.recv(timeout=2)),{'type':'bridge.key_done','id':ident})
            ws.send(json.dumps({'type':'key_announce','key':9,'revision':revision}))
            self.assertEqual(json.loads(ws.recv(timeout=2))['type'],'bridge.key_failed')
            fake=BRIDGE.ingest({'v':1,'type':'note.on','key':8,'device':'COM99'},'test')
            ws.send(json.dumps({'type':'key_announce','key':9,'revision':fake['revision']}))
            self.assertEqual(json.loads(ws.recv(timeout=2))['type'],'bridge.key_failed')
            self.end(ws)
    def test_teaching_mode_and_volume_arguments_reach_browser_with_clarification_result(self):
        with self.ws() as ws:
            create=self.begin(ws);remote=self.remote.get(timeout=2)
            names={t['name'] for t in create['session']['tools']}
            self.assertTrue({'set_teaching_mode','adjust_volume','resolve_volume_target'}<=names)
            remote.send(json.dumps({'type':'response.function_call_arguments.done','items':[
                {'call_id':'mode','name':'set_teaching_mode','arguments':'{"enabled":"False"}'},
                {'call_id':'volume','name':'adjust_volume','arguments':'{"target":"unspecified","operation":"decrease"}'},
                {'call_id':'bad','name':'adjust_volume','arguments':'{"target":"voice","operation":"set","level":999}'}]}))
            batch=json.loads(ws.recv(timeout=2))
            self.assertEqual(batch['items'],[
                {'call_id':'mode','name':'set_teaching_mode','arguments':{'enabled':False}},
                {'call_id':'volume','name':'adjust_volume','arguments':{'target':'unspecified','operation':'decrease'}}])
            ws.send(json.dumps({'type':'tool_results','batch_id':batch['batch_id'],'items':[
                {'call_id':'mode','result':{'ok':True,'teachingMode':False}},
                {'call_id':'volume','result':{'ok':False,'needsClarification':True,'changed':False,'question':'豆包还是琴键？'}}]}))
            results=self.received.get(timeout=2)['items']
            self.assertEqual(len(results),3)
            self.assertTrue(json.loads(results[1]['content'][0]['text'])['needsClarification'])
            self.assertFalse(json.loads(results[2]['content'][0]['text'])['ok'])
            self.end(ws)
    def test_single_session_and_reconnect_release(self):
        with self.ws() as ws:
            self.begin(ws)
            with self.ws() as other:
                self.assertIn('已有',json.loads(other.recv(timeout=2))['message'])
            self.end(ws)
        with self.ws() as ws:
            self.begin(ws); self.end(ws)
if __name__=='__main__': unittest.main(verbosity=2)
