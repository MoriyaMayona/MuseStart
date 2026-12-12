"""One local-bridge speech probe: no microphone, no saved audio, no printed credentials."""
import json,sys,time,base64,urllib.request
from pathlib import Path
root=Path(__file__).parent
sys.path.insert(0,str(root/'vendor'))
from websockets.sync.client import connect
with urllib.request.urlopen('http://127.0.0.1:8788/api/status',timeout=4) as r: state=json.load(r)
report={'microphone':False,'pcmBytes':0,'ok':False}
try:
    with connect(f"ws://127.0.0.1:{state['wsPort']}/voice?token={state['token']}",origin='http://127.0.0.1:8788',open_timeout=8,close_timeout=1) as ws:
        ws.send(json.dumps({'type':'start','context':{'probe':'按键播报测试，不接麦克风','selected':{'tonic':0,'scale':'大调'}}}))
        deadline=time.monotonic()+35
        started=False
        while time.monotonic()<deadline:
            e=json.loads(ws.recv(timeout=12));kind=e.get('type')
            if kind=='bridge.error':report['errorCode']=e.get('code');break
            if kind=='session.created':
                started=True;ws.send(json.dumps({'type':'mute','value':True}));ws.send(json.dumps({'type':'speak','text':'第八键，C4，哆。'},ensure_ascii=False))
            if kind=='response.output_audio.delta':report['pcmBytes']+=len(base64.b64decode(e.get('audio') or e.get('delta') or ''))
            if kind in ('response.done','response.output_audio.done') and report['pcmBytes']:
                report['ok']=True;break
        if started:ws.send(json.dumps({'type':'end'}))
except Exception as e:report['errorClass']=type(e).__name__
print(json.dumps(report,ensure_ascii=False))
