"""Explicit live smoke test; no microphone, no credential output, tiny TTS request."""
import sys, json, time, urllib.request
sys.path.insert(0,'vendor')
from websockets.sync.client import connect
c=json.load(urllib.request.urlopen('http://127.0.0.1:8791/api/status'))
assert c.get('configured'), 'Live voice not configured'
counts={}
with connect(f"ws://127.0.0.1:{c['wsPort']}/voice?token={c['token']}",origin='http://127.0.0.1:8791',open_timeout=10) as ws:
    ws.send(json.dumps({'type':'start','context':{'selected':{'lesson':0},'project':{'course':{'stageId':'chords','bar':1}}}}))
    deadline=time.monotonic()+35
    while time.monotonic()<deadline:
        e=json.loads(ws.recv(timeout=10));typ=e.get('type','');counts[typ]=counts.get(typ,0)+1
        if typ=='bridge.error':raise RuntimeError('Live bridge error code: '+str(e.get('code')))
        if typ=='session.created':
            ws.send(json.dumps({'type':'mute','value':True}))
            ws.send(json.dumps({'type':'speak','text':'你好，可以开始学习和弦。'}))
        if typ=='response.output_audio.done' or typ=='response.done' and counts.get('response.output_audio.delta'):
            ws.send(json.dumps({'type':'end'}));break
assert counts.get('response.output_audio.delta',0)>0, 'No real cloud audio received'
print('PASS real cloud TTS round trip, event counts only:',json.dumps(counts))
