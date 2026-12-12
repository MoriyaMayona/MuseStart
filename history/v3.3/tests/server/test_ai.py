import sys,unittest,tempfile,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'server'))
from studio_config import ConfigStore,ServiceFault
from studio_tools import valid_tool_arguments
from text_chat import ChatBridge
class AI(unittest.TestCase):
 def test_private_config(self):
  with tempfile.TemporaryDirectory() as root:
   old=Path(root)/'old.json';old.write_text(json.dumps({'apiKey':'voice-private','deepseekApiKey':'do-not-inherit'}))
   store=ConfigStore(Path(root)/'runtime',env={},fallback=old)
   self.assertTrue(store.status()['configured']);self.assertFalse(store.status()['textConfigured'])
   self.assertFalse(store.file.exists());store.save({'deepseekApiKey':'text-private','deepseekModel':'test-model'})
   self.assertTrue(store.status()['textConfigured']);self.assertNotIn('private',json.dumps(store.status()))
   self.assertNotIn('voice-private',store.file.read_text());self.assertEqual(store.load()['apiKey'],'voice-private')
   store.save({'deepseekApiKey':''});self.assertEqual(store.load()['deepseekKey'],'text-private')
 def test_old_text_provider_removed(self):
  with tempfile.TemporaryDirectory() as root:
   store=ConfigStore(root,env={'ARK_API_KEY':'obsolete','ARK_MODEL':'obsolete'})
   self.assertFalse(store.status()['textConfigured'])
   store.file.parent.mkdir(parents=True);store.file.write_text(json.dumps({'arkApiKey':'obsolete','arkModel':'obsolete'}))
   store.save({'deepseekApiKey':'new-private'})
   self.assertFalse(any(k.startswith('ark') for k in json.loads(store.file.read_text())))
   self.assertEqual(store.status()['textProvider'],'deepseek')
   with self.assertRaises(ServiceFault):store.save({'arkApiKey':'obsolete'})
 def test_boundaries(self):
  self.assertTrue(valid_tool_arguments('get_status',{}))
  self.assertFalse(valid_tool_arguments('record',{}))
  self.assertFalse(valid_tool_arguments('select_tracks',{'tracks':['drums','drums']}))
  self.assertFalse(valid_tool_arguments('prepare_recording',{'track':'melody'}))
  self.assertFalse(valid_tool_arguments('set_music_parameter',{'parameter':'bpm','value':float('nan')}))
  self.assertFalse(valid_tool_arguments('get_status',{'extra':1}))
 def test_roundtrip_and_cancel(self):
  bridge=ChatBridge(None);answers=iter([{'tool_calls':[{'id':'a','type':'function','function':{'name':'recommend_chapter','arguments':'{"chapterId":"T04"}'}}]}, {'content':'请按播放键进入和弦转位。'}]);bridge.request=lambda messages:next(answers)
  result=bridge.start({'message':'我想学和弦转位','context':{}});self.assertEqual(result['kind'],'tools')
  with self.assertRaises(ServiceFault):bridge.continue_turn({'turnId':result['turnId'],'items':[]})
  result=bridge.continue_turn({'turnId':result['turnId'],'items':[{'call_id':'a','result':{'ok':True}}]});self.assertEqual(result['kind'],'answer')
  bridge.turns['cancel']={};bridge.cancel('cancel');self.assertNotIn('cancel',bridge.turns)
 def test_missing_text_config(self):
  with tempfile.TemporaryDirectory() as root:
   with self.assertRaises(ServiceFault) as error:ChatBridge(ConfigStore(root,env={})).start({'message':'你好','context':{}})
   self.assertEqual(error.exception.code,'TEXT_CONFIG_MISSING')
if __name__=='__main__':unittest.main()
