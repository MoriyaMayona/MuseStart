"""Synthetic Chinese speech -> real configured ASR. No microphone, UI edits, or credentials in evidence."""
from pathlib import Path
import sys,json,urllib.request,io,wave,audioop,base64,time
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'server/vendor'))
from websockets.sync.client import connect
base='http://127.0.0.1:8793';status=json.load(urllib.request.urlopen(base+'/api/status',timeout=4));receipts=[]
for target,word in [('rhythm','节奏'),('melody','旋律'),('theory','乐理'),('segmentedRecording','分段录制')]:
 text='建立长期'+word+'目标，每周练三次，每次二十分钟。';record={'target':target,'spoken':text,'recognized':'','passed':False}
 try:
  req=urllib.request.Request(base+'/api/guide/speech',data=json.dumps({'text':text}).encode(),headers={'Content-Type':'application/json','X-Studio-Token':status['token']})
  raw=urllib.request.urlopen(req,timeout=25).read()
  with wave.open(io.BytesIO(raw)) as w:
   pcm=w.readframes(w.getnframes());rate=w.getframerate();width=w.getsampwidth();channels=w.getnchannels()
  if channels==2:pcm=audioop.tomono(pcm,width,.5,.5)
  if width!=2:pcm=audioop.lin2lin(pcm,width,2)
  pcm=audioop.ratecv(pcm,2,1,rate,16000,None)[0]+bytes(16000*2)
  with connect('ws://127.0.0.1:'+str(status['wsPort'])+'/voice?token='+status['token'],origin=base,open_timeout=10,close_timeout=2) as ws:
   ws.send(json.dumps({'type':'start','context':{'mode':'personalCoach','testOnly':True,'instruction':'这是一条识别测试，不执行任何作品修改。'}}));created=False;deadline=time.monotonic()+20
   while time.monotonic()<deadline:
    ev=json.loads(ws.recv(timeout=deadline-time.monotonic()))
    if ev.get('type')=='bridge.error':raise RuntimeError(ev.get('code','bridge.error'))
    if ev.get('type')=='session.created':created=True;break
   if not created:raise RuntimeError('SESSION_TIMEOUT')
   ws.send(json.dumps({'type':'mute','value':False}));start=time.monotonic()
   for offset in range(0,len(pcm),640):
    frame=pcm[offset:offset+640];ws.send(json.dumps({'type':'audio','audio':base64.b64encode(frame).decode()}));delay=start+(offset+len(frame))/32000-time.monotonic()
    if delay>0:time.sleep(delay)
   ws.send(json.dumps({'type':'mute','value':True}));deadline=time.monotonic()+30
   while time.monotonic()<deadline:
    ev=json.loads(ws.recv(timeout=deadline-time.monotonic()));typ=ev.get('type')
    if typ=='conversation.item.input_audio_transcription.completed':
     record['recognized']=ev.get('text') or ev.get('transcript') or ''.join(x.get('text','') for x in ev.get('results',[]));record['passed']=bool(record['recognized']);break
    if typ=='bridge.error':raise RuntimeError(ev.get('code','bridge.error'))
   ws.send(json.dumps({'type':'end'}))
 except Exception as e:record['errorType']=type(e).__name__;record['errorCode']=str(e)[:80] if isinstance(e,RuntimeError) else 'connection-or-audio-failure'
 receipts.append(record);print(json.dumps(record,ensure_ascii=True),flush=True);time.sleep(.8)
result={'recognitionPassed':all(r['passed'] for r in receipts),'source':'Windows synthesized Chinese speech, actual configured Doubao ASR','microphoneUsed':False,'physicalBoard':'pending per user','humanVoice':'pending','receipts':receipts}
(ROOT/'tests/evidence/version-4.0/expanded-real-asr.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
