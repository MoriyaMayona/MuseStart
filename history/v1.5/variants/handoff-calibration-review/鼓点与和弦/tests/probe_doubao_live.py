"""Credential-conditional handshake only. Never opens a microphone or writes audio."""
import sys,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path[:0]=[str(ROOT),str(ROOT/'vendor')]
from studio_config import ConfigStore
from doubao import session_event,UPSTREAM_URL
from websockets.sync.client import connect
from websockets.exceptions import InvalidStatus
from uuid import uuid4
store=ConfigStore(ROOT);store.migrate_legacy();status=store.status();report={'provider':'doubao','model':'1.2.6.1','configured':status['configured'],'textConfigured':status['textConfigured'],'configurationReadError':status.get('error',{}).get('code'),'legacyMigrated':status['migrated'],'microphoneAccessed':False,'audioSaved':False,'attempted':False}
if status['configured'] and not status.get('error'):
    report['attempted']=True
    try:
        c=store.load()
        with connect(UPSTREAM_URL,additional_headers={'X-Api-Key':c['apiKey'],'X-Api-Connect-Id':str(uuid4())},open_timeout=12,close_timeout=2) as ws:
            ws.send(json.dumps(session_event({'probe':'connection-only; no user microphone'},c),ensure_ascii=False));event=json.loads(ws.recv(timeout=12));report['eventType']=event.get('type');report['handshakePassed']=event.get('type')=='session.created'
            if report['handshakePassed']:ws.send(json.dumps({'type':'input_audio_mute.commit'}));ws.send(json.dumps({'type':'session.close'}))
    except InvalidStatus as e:report['handshakePassed']=False;report['httpStatus']=e.response.status_code
    except Exception as e:report['handshakePassed']=False;report['errorClass']=type(e).__name__
else:report['reason']='未找到可用实时语音配置；未发起真实上游请求。'
(ROOT/'verification/doubao-live-probe.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print('Live probe: '+('attempted' if report['attempted'] else 'not attempted: no usable configuration')+'; no microphone capture.')
