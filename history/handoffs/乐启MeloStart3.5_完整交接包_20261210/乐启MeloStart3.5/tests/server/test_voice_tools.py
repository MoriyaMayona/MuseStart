import unittest,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'server'))
from studio_tools import TOOLS,valid_tool_arguments
from voice_tools import VOICE_TOOLS,canonical_arguments
class VoiceToolTests(unittest.TestCase):
 def test_voice_schema_has_only_string_type_and_no_null_union(self):
  def check(node):
   if isinstance(node,dict):
    if 'type' in node:self.assertIsInstance(node['type'],str);self.assertNotEqual(node['type'],'null')
    self.assertNotIn('anyOf',node)
    for child in node.values():check(child)
   elif isinstance(node,list):
    for child in node:check(child)
  check(VOICE_TOOLS)
  original=next(t for t in TOOLS if t['name']=='recording_setup')['parameters']
  voice=next(t for t in VOICE_TOOLS if t['name']=='recording_setup')['parameters']
  self.assertEqual(voice['required'],['action']);self.assertEqual(original['properties']['bpm']['type'],['integer','null'])
 def test_missing_nullable_args_are_restored_without_weakening_validation(self):
  result=canonical_arguments('recording_setup',{'action':'new','meter':'4/4'})
  self.assertIsNone(result['bpm']);self.assertTrue(valid_tool_arguments('recording_setup',result))
  self.assertFalse(valid_tool_arguments('recording_setup',canonical_arguments('recording_setup',{'action':'new','bpm':'90'})))
  self.assertFalse(valid_tool_arguments('recording_setup',canonical_arguments('recording_setup',{'action':'new','unexpected':1})))
  self.assertFalse(valid_tool_arguments('recording_setup',canonical_arguments('recording_setup',{})))
if __name__=='__main__':unittest.main()
