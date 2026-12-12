import base64,io,os,sys,tempfile,unittest,wave
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'server'))
from local_commands import LocalCommands
from studio_config import ServiceFault
class LocalCommandTests(unittest.TestCase):
 def test_bounds_and_pcm_validation(self):
  service=LocalCommands()
  for body in [{},{'frames':[]},{'frames':['%%%']*3},{'frames':[base64.b64encode(b'x'*638).decode()]*3},{'frames':['AA==']*401}]:
   with self.assertRaises(ServiceFault):service.recognize(body)
 @unittest.skipUnless(os.name=='nt' and os.environ.get('MELOSTART_LOCAL_SPEECH_TEST')=='1','Requires normal-user Windows recognizer, opt-in integration run')
 def test_real_grammar_and_reject_unrelated_speech(self):
  import audioop
  from guide_speech import GuideSpeech
  with tempfile.TemporaryDirectory() as folder:
   speech=GuideSpeech(folder);service=LocalCommands();results=[]
   for text,command in [('我现在在哪里','status'),('下一章','next'),('重听','repeat'),('继续讲解','resume'),('再练一次','restart'),('退出教学','exit'),('我想了解一下和弦转位有什么区别',None),('不要退出教学',None),('不要进入下一章',None)]:
    blob=speech.render({'text':text})
    with wave.open(io.BytesIO(blob),'rb') as w:pcm=w.readframes(w.getnframes());rate=w.getframerate()
    pcm=audioop.ratecv(pcm,2,1,rate,16000,None)[0];pcm+=b'\0'*(-len(pcm)%640)
    result=service.recognize({'frames':[base64.b64encode(pcm[i:i+640]).decode() for i in range(0,len(pcm),640)]})
    self.assertEqual(result['command'],command,(text,result));results.append({'expected':command,'recognized':result['recognized'],'confidence':result['confidence'],'tentative':result['tentative']})
   silence=service.recognize({'frames':[base64.b64encode(b'\0'*640).decode()]*30});self.assertFalse(silence['recognized'])
   import json
   (Path(__file__).resolve().parents[1]/'evidence/browser/local-command-engine.json').write_text(json.dumps({'realWindowsRecognizer':True,'audio':'synthesized, not human microphone','networkUsed':False,'results':results,'silenceRejected':True},indent=2),encoding='utf-8')
if __name__=='__main__':unittest.main()
