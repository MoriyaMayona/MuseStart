"""Shared serializable contract, independent of microphone, hardware and music DSP."""
import json
import re
from pathlib import Path
TOOLS = json.loads((Path(__file__).parent / 'static/tools.json').read_text(encoding='utf-8'))
SCHEMAS = {item['name']: item['parameters'] for item in TOOLS}

def valid_tool_arguments(name, args):
    schema = SCHEMAS.get(name)
    if not schema or not isinstance(args, dict) or set(args) - set(schema['properties']): return False
    if not set(schema['required']) <= set(args): return False
    for key, value in args.items():
        spec = schema['properties'][key]
        if spec['type'] == 'integer':
            if type(value) is not int or not spec['minimum'] <= value <= spec['maximum']: return False
        elif not isinstance(value, str) or len(value) < spec.get('minLength', 0) or len(value) > spec.get('maxLength', 500): return False
        if 'enum' in spec and value not in spec['enum']: return False
    if name in ('set_music_volume', 'set_assistant_volume'):
        if args['operation'] == 'set': return 'level' in args and 'amount' not in args
        return 'level' not in args
    if name == 'set_timbre':
        return args['timbre'] in ({'acoustic','rock','jazz','electronic_808','vintage_linn','jazz_brush'} if args['target']=='drums' else {'harmonica', 'acoustic_grand_piano', 'string_ensemble_1', 'strings', 'cello', 'soft', 'violin', 'electric_piano_1', 'clarinet', 'acoustic_guitar_nylon', 'original', 'trumpet', 'vibraphone', 'flute', 'alto_sax'})
    return True

def instructions(context):
    knowledge = (Path(__file__).parent / 'docs/豆包产品知识.md').read_text(encoding='utf-8')
    context = context if isinstance(context, dict) else {}
    # Retrieve complete sections instead of cutting a JSON string or injecting every catalogue.
    sections = re.split(r'(?m)(?=^## )', knowledge)
    course = (context.get('project') or {}).get('course') or context.get('tutorial') or {}
    query = json.dumps([course, context.get('dialogueMemory', {})], ensure_ascii=False)
    terms = re.findall(r'旋律|和弦|鼓点|拍号|调式|唱名|录制|矩阵|音色|主音|速度|连接|寻键', query)
    ranked = sorted(enumerate(sections[1:], 1), key=lambda x: (-sum(t in x[1] for t in terms), x[0]))
    chosen = {1, 2, 5, 7, 8} | {i for i, _ in ranked[:2]}
    # English stage IDs must retrieve the corresponding local teaching rules even without Chinese query terms.
    stage = course.get('stageId')
    stage_heading = '## 鼓点矩阵' if stage in ('drums','edit') else '## 唱名播报与寻键' if stage in ('melody','explore') else None
    if stage_heading:
        chosen |= {i for i, section in enumerate(sections[1:],1) if section.startswith(stage_heading)}
    chunks = [sections[0]]
    for i, section in enumerate(sections[1:], 1):
        if i in chosen and sum(map(len, chunks)) + len(section) <= 6500:
            chunks.append(section)
    allowed = ('interactionMode','selected','playback','project','keyGuide','controller','assistantVolume','tutorial','dialogueMemory')
    compact = {k: context[k] for k in allowed if k in context}
    # Each field remains valid JSON. Large hardware dumps/old operation logs are not teaching memory.
    for k in ('controller','keyGuide'):
        if isinstance(compact.get(k), dict):
            compact[k] = {a:b for a,b in compact[k].items() if a in ('connected','ready','profile','faults','enabled','mode','format','lastKey','target')}
    state = json.dumps(compact, ensure_ascii=False)
    if len(state) > 8000:
        compact.pop('dialogueMemory', None)
        state = json.dumps(compact, ensure_ascii=False)
    return '\n'.join(chunks) + '\n历史节选仅供参考，当前教学阶段、录制和开关以真实状态为准；不要自行推进未执行的步骤。\n真实产品状态：\n' + state

def tool_output(call_id, result):
    if isinstance(result, dict) and isinstance(result.get('state'), dict):
        result = {**result, 'state': {k:v for k,v in result['state'].items() if k in ('selected','playback','project','keyGuide','controller','assistantVolume','tutorial')}}
    return {'call_id':call_id,'role':'tool','content':[{'type':'input_text','text':json.dumps(result,ensure_ascii=False)}]}
