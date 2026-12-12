import unittest,tempfile,sys,os,io,wave
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'server'))
from guide_speech import GuideSpeech
from studio_config import ServiceFault
class GuideSpeechTests(unittest.TestCase):
 def test_input_is_bounded(self):
  with tempfile.TemporaryDirectory() as root:
   with self.assertRaises(ServiceFault):GuideSpeech(root).render({'text':''})
   with self.assertRaises(ServiceFault):GuideSpeech(root).render({'text':'a'*1201})
 @unittest.skipUnless(os.name=='nt','Windows voice integration')
 def test_actual_wave_and_cache(self):
  with tempfile.TemporaryDirectory() as root:
   service=GuideSpeech(root);first=service.render({'text':'录制准备。'});second=service.render({'text':'录制准备。'});self.assertEqual(first,second)
   with wave.open(io.BytesIO(first),'rb') as audio:self.assertGreater(audio.getnframes(),1000);self.assertEqual(audio.getnchannels(),1)
   self.assertEqual(len(list((Path(root)/'fixed-speech').glob('*.wav'))),1)
if __name__=='__main__':unittest.main()
