"""Small real-service speech probe; no microphone, no audio file, no key output."""
import sys,json,time,base64
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(ROOT),str(ROOT/'vendor')]
from studio_config import ConfigStore
from doubao import session_event,UPSTREAM_URL
from websockets.sync.client import connect
from uuid import uuid4
report={'microphoneAccessed':False,'audioSaved':False,'sessionCreated':False,'audioBytes':0,'eventTypes':[]}
try:
    c=ConfigStore(ROOT).load()
    with connect(UPSTREAM_URL,additional_headers={'X-Api-Key':c['apiKey'],'X-Api-Connect-Id':str(uuid4())},open_timeout=12,close_timeout=2) as ws:
        ws.send(json.dumps(session_event({},c)))
        e=json.loads(ws.recv(timeout=12));report['sessionCreated']=e.get('type')=='session.created'
        ws.send(json.dumps({'type':'input_audio_mute.commit'}))
        ws.send(json.dumps({'type':'speech_text_buffer.commit','text':'你好，点拍音乐工作台已准备好。'}))
        deadline=time.monotonic()+20
        while time.monotonic()<deadline:
            e=json.loads(ws.recv(timeout=max(.1,deadline-time.monotonic())));typ=e.get('type','')
            if typ not in report['eventTypes']:report['eventTypes'].append(typ)
            if typ=='response.output_audio.delta':report['audioBytes']+=len(base64.b64decode(e.get('audio') or e.get('delta','')))
            if typ in ('response.output_audio.done','response.done','error'):break
        ws.send(json.dumps({'type':'session.close'}))
except Exception as e:report['errorClass']=type(e).__name__
(ROOT/'verification/current-live-speech.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(report,ensure_ascii=False))


