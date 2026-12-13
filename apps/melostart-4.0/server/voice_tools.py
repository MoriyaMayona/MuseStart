"""Doubao requires primitive JSONSchema.type strings, unlike the text provider."""
from copy import deepcopy
from studio_tools import TOOLS,instructions

def nullable(schema):
 return isinstance(schema.get('type'),list) and 'null' in schema['type'] or any(s.get('type')=='null' for s in schema.get('anyOf',[]))

def voice_schema(schema):
 source=deepcopy(schema)
 if isinstance(source.get('type'),list):
  kinds=[kind for kind in source['type'] if kind!='null']
  if len(kinds)!=1:raise ValueError('Unsupported voice schema union')
  source['type']=kinds[0]
 if 'anyOf' in source:
  choices=[s for s in source.pop('anyOf') if s.get('type')!='null']
  if len(choices)!=1:raise ValueError('Unsupported voice schema alternatives')
  source={**source,**choices[0]}
 if source.get('type')=='object':
  original=schema.get('properties',{})
  source['properties']={name:voice_schema(s) for name,s in original.items()}
  source['required']=[name for name in source.get('required',[]) if not nullable(original[name])]
  for name,s in original.items():
   if nullable(s):source['properties'][name]['description']='未提供时省略，不猜默认值；适配后为null。'+source['properties'][name].get('description','')
 if 'items' in source:source['items']=voice_schema(source['items'])
 return source

VOICE_TOOLS=[{**deepcopy(tool),'parameters':voice_schema(tool['parameters'])} for tool in TOOLS]

def canonical_arguments(name,args):
 if not isinstance(args,dict):return args
 tool=next((t for t in TOOLS if t['name']==name),None)
 if not tool:return args
 result=deepcopy(args)
 for key,schema in tool['parameters'].get('properties',{}).items():
  if key not in result and nullable(schema):result[key]=None
 return result


def voice_instructions(context):
 return instructions(context)+'拍号用中文上方数字在前、下方数字在后的读法，例如6/4读六四拍，4/4读四四拍，6/8读六八拍，不能读四分之六。'+'语音工具中未提供的可选参数请省略，不输出null或猜值，适配层会补回正式契约。以工具实际结果为准：requiresPlayConfirmation表示仅请求复习，必须请用户双击播放键确认，不说已重播；真正启动的讲解只需简短确认，正文在你的回答音频结束后接续。普通问答不重复本章完成等固定尾句。'
