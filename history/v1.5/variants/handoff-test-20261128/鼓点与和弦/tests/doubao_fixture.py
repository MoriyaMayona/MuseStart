"""Test-only upstreams. Production never imports this file or these credentials."""
from pathlib import Path
import sys, json, tempfile, threading, time, math, struct, base64
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
ROOT=Path(__file__).resolve().parents[1];sys.path[:0]=[str(ROOT),str(ROOT/'vendor')]
import server
from websockets.sync.server import serve
from websockets.exceptions import ConnectionClosed

connections=[];events=[];stats={'audioFrames':0,'voiceConnections':0,'chatCalls':0,'lastContext':{},'toolOutputs':[],'historySeen':False};lock=threading.Lock()
def provider(ws):
    connections.append(ws);stats['voiceConnections']+=1
    try:
        for raw in ws:
            e=json.loads(raw);typ=e['type']
            if typ=='session.create':
                assert e['session']['model']=='1.2.6.1';assert 'set_music_volume' in str(e['session']['tools']);assert 'keyboard_layout' not in str(e['session']['tools']);stats['lastContext']=e['session']['instructions'];ws.send(json.dumps({'type':'session.created'}))
            elif typ=='input_audio_buffer.append':stats['audioFrames']+=1
            elif typ=='session.update':stats['lastContext']=e['session']['instructions']
            elif typ=='conversation.item.create':
                for item in e.get('items',[]):stats['toolOutputs'].append({'call_id':item['call_id'],'result':json.loads(item['content'][0]['text'])})
            elif typ=='session.close':ws.send(json.dumps({'type':'session.closed'}));break
            elif typ=='speech_text_buffer.commit':
                # A product cue is synthesized; NOT a user-text question.
                ws.send(json.dumps({'type':'response.output_audio.started','question_id':'cue'}));ws.send(json.dumps({'type':'response.output_text.done','text':e['text'],'question_id':'cue'}));ws.send(json.dumps({'type':'response.done'}))
    except ConnectionClosed:pass
    finally:
        if ws in connections:connections.remove(ws)

class Control(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def send(self,data):
        raw=json.dumps(data,ensure_ascii=False).encode();self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(raw)));self.end_headers();self.wfile.write(raw)
    def do_GET(self):self.send(stats)
    def do_POST(self):
        body=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        if self.path=='/emit':
            for event in body['events']:
                for ws in list(connections):
                    try:ws.send(json.dumps(event,ensure_ascii=False))
                    except ConnectionClosed:pass
            return self.send({'ok':True})
        if self.path=='/audio':
            q=body.get('question','fixture-audio');duration=body.get('duration',.6);pcm=b''.join(struct.pack('<h',int(math.sin(i*2*math.pi*330/24000)*5000)) for i in range(int(duration*24000)))
            for ws in list(connections):
                ws.send(json.dumps({'type':'response.output_audio.started','question_id':q}));ws.send(json.dumps({'type':'response.output_audio.delta','question_id':q,'audio':base64.b64encode(pcm).decode()}))
            return self.send({'ok':True})
        if self.path=='/corrupt_config':
            app.store.file.write_text('{bad json');return self.send({'ok':True})
        if self.path=='/configured':
            if body['value']:app.store.save({'apiKey':'local-fixture-only','arkApiKey':'local-ark-fixture-only','arkModel':'fixture-model'})
            else:app.store.file.unlink(missing_ok=True)
            return self.send({'ok':True})
        if self.path=='/chat/completions':
            stats['chatCalls']+=1;messages=body['messages'];user=next((m['content'] for m in reversed(messages) if m['role']=='user'),'');tool_messages=[m for m in messages if m['role']=='tool'];stats['historySeen']=any(m['role']=='assistant' for m in messages)
            if tool_messages:
                result=json.loads(tool_messages[-1]['content']);message={'content':'已根据真实结果执行。' if result['ok'] and result.get('status')!='pending' else '操作尚未实际生效，请以页面结果为准。'}
            elif '换个音色' in user:message={'content':'你想更换鼓组音色还是和弦音色？'}
            elif '和弦' in user and stats['historySeen']:message={'content':None,'tool_calls':[{'id':'text-timbre-'+str(stats['chatCalls']),'type':'function','function':{'name':'set_timbre','arguments':json.dumps({'target':'chords','timbre':'strings'})}}]}
            elif '音量' in user:message={'content':None,'tool_calls':[{'id':'text-volume-'+str(stats['chatCalls']),'type':'function','function':{'name':'set_music_volume','arguments':json.dumps({'operation':'decrease'})}}]}
            else:message={'content':'这是协议测试上游的开放式回答；建议先慢速听清鼓点，再加入和弦。'}
            return self.send({'choices':[{'message':message}]})
        self.send({'ok':False})

temp=tempfile.TemporaryDirectory(prefix='.doubao-fixture-',dir=ROOT/'tests');store=Path(temp.name);(store/'.local').mkdir();(store/'.local/doubao.json').write_text(json.dumps({'apiKey':'local-fixture-only','arkApiKey':'local-ark-fixture-only','arkModel':'fixture-model'}))
mock=serve(provider,'127.0.0.1',0,origins=None);threading.Thread(target=mock.serve_forever,daemon=True).start();control=ThreadingHTTPServer(('127.0.0.1',0),Control);threading.Thread(target=control.serve_forever,daemon=True).start()
app=server.create_server(0,0,root=store,env={'ARK_API_BASE':f'http://127.0.0.1:{control.server_port}'},upstream_url=f'ws://127.0.0.1:{mock.socket.getsockname()[1]}');threading.Thread(target=app.serve_forever,daemon=True).start()
print(json.dumps({'url':f'http://127.0.0.1:{app.server_port}','control':f'http://127.0.0.1:{control.server_port}'}),flush=True)
try:
    for line in sys.stdin:
        if line.strip()=='exit':break
finally:app.voice.server.shutdown();app.shutdown();app.server_close();mock.shutdown();control.shutdown();control.server_close();temp.cleanup()
