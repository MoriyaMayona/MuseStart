import json
from studio_tools import instructions
state={'selected':{'lesson':1},'project':{'course':{'title':'学习和弦','bar':2}},'dialogueMemory':{'recent':[{'role':'user','text':'唱名'}]},'catalog':{'dump':'x'*100000},'recentOperations':['x'*1000]*99}
text=instructions(state)
assert len(text)<14500
assert '真实产品状态' in text and '学习和弦' in text
tail=text.split('真实产品状态：\n')[1]
assert json.loads(tail)['project']['course']['bar']==2
assert 'catalog' not in json.loads(tail)
drums=instructions({'project':{'course':{'stageId':'drums','drumStep':1,'drumRowStep':2}}})
assert 'drumTracks' in drums and '3/4' in drums
assert len(drums)<14500
print('PASS valid compact context and teaching knowledge retrieval:',len(text),'characters')
