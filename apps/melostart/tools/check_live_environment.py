"""Local release environment verification. Never records a microphone or prints secrets."""
import json,time,urllib.request,urllib.error
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server/vendor'))
from websockets.sync.client import connect
root=Path(__file__).resolve().parents[1];base='http://127.0.0.1:8793';status=json.load(urllib.request.urlopen(base+'/api/status',timeout=4))
assert status['apiRevision']=='3.8.0' and Path(status['storageRoot']).resolve()==root/'runtime'
result={'version':'3.8.0','ready':status['ready'],'configured':status['configured'],'textConfigured':status['textConfigured'],'storageRootMatches':True,'textLive':{},'voiceLive':{},'microphoneUsed':False,'humanListening':'pending'}
try:
 req=urllib.request.Request(base+'/api/chat',data=json.dumps({'message':'这是版本迁移连接测试，请仅回复连接正常，不要执行任何操作。','context':{},'history':[]}).encode(),headers={'Content-Type':'application/json','X-Studio-Token':status['token']})
 with urllib.request.urlopen(req,timeout=40) as r:answer=json.load(r);result['textLive']={'httpStatus':r.status,'answerReceived':answer.get('kind')=='answer' and bool(answer.get('text'))}
except urllib.error.HTTPError as e:result['textLive']={'httpStatus':e.code,'passed':False}
except Exception as e:result['textLive']={'passed':False,'errorType':type(e).__name__}
try:
 with connect('ws://127.0.0.1:'+str(status['wsPort'])+'/voice?token='+status['token'],origin=base,open_timeout=10,close_timeout=2) as ws:
  ws.send(json.dumps({'type':'start','context':{}}));deadline=time.monotonic()+25;created=False;frames=0;error=None
  while time.monotonic()<deadline:
   ev=json.loads(ws.recv(timeout=max(1,deadline-time.monotonic())));typ=ev.get('type')
   if typ=='session.created':
    created=True;ws.send(json.dumps({'type':'mute','value':True}));ws.send(json.dumps({'type':'speak','text':'连接正常。'}))
   elif typ=='response.output_audio.delta':
    frames+=1
    if frames>=3:break
   elif typ=='bridge.error':error=ev.get('code','bridge.error');break
  ws.send(json.dumps({'type':'end'}));result['voiceLive']={'sessionCreated':created,'audioFrames':frames,'errorCode':error,'passed':created and frames>0 and not error}
except Exception as e:result['voiceLive']={'passed':False,'errorType':type(e).__name__}
out=root/'tests/evidence/version-3.8/live-environment.json';out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(json.dumps(result,ensure_ascii=True))
