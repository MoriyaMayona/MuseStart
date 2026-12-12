import sys, unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(ROOT),str(ROOT/'.deps')]
from doubao import valid_tool_arguments,normalize_tool_arguments,TOOLS
class SettingsTools(unittest.TestCase):
 def test_provider_string_booleans_are_normalized_without_truthiness_errors(self):
  for raw,expected in [('True',True),('False',False),('true',True),('false',False)]:
   args=normalize_tool_arguments('set_teaching_mode',{'enabled':raw})
   self.assertIs(args['enabled'],expected);self.assertTrue(valid_tool_arguments('set_teaching_mode',args))
  for raw in ['yes','0',1,None,[]]:
   args=normalize_tool_arguments('set_teaching_mode',{'enabled':raw})
   self.assertFalse(valid_tool_arguments('set_teaching_mode',args))
 def test_voice_settings_have_narrow_validated_schemas(self):
  tools={t['name']:t for t in TOOLS}
  self.assertEqual(tools['set_teaching_mode']['parameters']['required'],['enabled'])
  for name,args in [('set_teaching_mode',{'enabled':True}),('set_teaching_mode',{'enabled':False}),('adjust_volume',{'target':'unspecified','operation':'decrease'}),('adjust_volume',{'target':'piano','operation':'set','level':0}),('resolve_volume_target',{'target':'voice'})]:
   self.assertTrue(valid_tool_arguments(name,args),(name,args))
  for name,args in [('set_teaching_mode',{'enabled':'false'}),('set_teaching_mode',{'enabled':1}),('adjust_volume',{'target':'voice','operation':'set'}),('adjust_volume',{'target':'voice','operation':'increase','amount':True}),('adjust_volume',{'target':'voice','operation':'set','level':101}),('adjust_volume',{'target':'piano','operation':'set','level':50,'extra':'x'}),('resolve_volume_target',{'target':'unspecified'})]:
   self.assertFalse(valid_tool_arguments(name,args),(name,args))
if __name__=='__main__':unittest.main()
