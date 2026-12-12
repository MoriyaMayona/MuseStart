"""Validate design contracts and adversarial examples, not unfinished app features.

Requires jsonschema. No microphone, network, hardware, or user project is accessed.
The semantic assertions here are a specification oracle for later runtime validators.
"""
import copy
import json
import math
from pathlib import Path
from jsonschema import Draft202012Validator, FormatChecker
from jsonschema.exceptions import ValidationError

ROOT = Path(__file__).resolve().parents[1]
CONTRACTS = ROOT / 'contracts'

def load(name): return json.loads((CONTRACTS / name).read_text(encoding='utf-8'))
def finite_tree(value):
    if isinstance(value,float) and not math.isfinite(value): raise ValueError('non-finite number')
    if isinstance(value,dict):
        for item in value.values(): finite_tree(item)
    if isinstance(value,list):
        for item in value: finite_tree(item)

def semantic_project(p):
    """Cross-field examples of the required semantics, not a production validator."""
    instances=set()
    for sid,s in p['sections'].items():
        if sid != s['id']: raise ValueError('section map key')
        for track,versions in s['tracks'].items():
            layers={layer['id']:layer for layer in versions['layers']}
            if len(layers)!=len(versions['layers']): raise ValueError('duplicate layer')
            if versions['baseLayerId'] not in layers or versions['selectedLayerId'] not in layers: raise ValueError('unknown selected layer')
            for lid,layer in layers.items():
                if layer['activeTakeId'] is not None and layer['activeTakeId'] not in layer['takeIds']: raise ValueError('unknown active take')
                if len(set(layer['takeIds']))!=len(layer['takeIds']): raise ValueError('duplicate take reference')
                for tid in layer['takeIds']:
                    if tid not in p['takes']: raise ValueError('missing take')
                    t=p['takes'][tid]
                    if (t['sectionId'],t['track'],t['layerId'])!=(sid,track,lid): raise ValueError('take ownership')
    for tid,t in p['takes'].items():
        if tid!=t['id'] or t['sectionId'] not in p['sections']: raise ValueError('take identity')
        if t['range']['start']>=t['range']['end']: raise ValueError('empty range')
        if t['captureId'] not in p['captures']: raise ValueError('missing capture')
        if t['derivedFromTakeId'] is not None and t['derivedFromTakeId'] not in p['takes']: raise ValueError('missing raw take')
        if t['range']['end']>p['sections'][t['sectionId']]['lengthBeats']+1e-7: raise ValueError('range exceeds section')
        ids=set()
        for e in t['events']:
            if e['id'] in ids: raise ValueError('duplicate event id')
            ids.add(e['id'])
            if not 0<=e['position']<p['sections'][t['sectionId']]['lengthBeats']: raise ValueError('event outside section')
    for item in p['arrangement']:
        if item['instanceId'] in instances: raise ValueError('duplicate instance')
        instances.add(item['instanceId'])
        if item['sectionId'] not in p['sections']: raise ValueError('missing section')
        for track,bindings in item['pinnedTakes'].items():
            for binding in bindings:
                tid=binding['takeId']
                if tid not in p['takes'] or (p['takes'][tid]['sectionId'],p['takes'][tid]['track'],p['takes'][tid]['layerId'])!=(item['sectionId'],track,binding['layerId']): raise ValueError('invalid pinned take')

def main():
    schemas={name:load(name+'.schema.json') for name in ['domain','commands','result','lesson-task']}
    for s in schemas.values(): Draft202012Validator.check_schema(s)
    validators={n:Draft202012Validator(s,format_checker=FormatChecker()) for n,s in schemas.items()}
    passed=[]
    def accept(name, value, schema='domain', semantic=None):
        finite_tree(value); validators[schema].validate(value)
        if semantic: semantic(value)
        passed.append(name)
    def reject(name,value,schema='domain',semantic=None):
        try:
            finite_tree(value); validators[schema].validate(value)
            if semantic: semantic(value)
        except (ValueError,ValidationError):
            passed.append(name); return
        raise AssertionError(name+' was unexpectedly accepted')

    asset={'id':'synthetic-piano','version':'fixture-1','sha256':'0'*64}
    settings={'bpm':90,'meter':'4/4','tonic':0,'scaleId':'major','styleId':'pop','chordPatternId':'legacy',
              'melodyInstrument':asset,'chordInstrument':asset,'drumKit':asset,'preset':asset}
    snapshot={'settings':settings,'drumBits':'0'*32,'drumsEnabled':False,'activeChord':None,
              'heldNotes':[],'trackGains':{t:1 for t in ['melody','drums','chords']}}
    input_event={'deviceId':'fixture','sequence':1,'connectionEpoch':1,'receivedMonotonicMs':1000,
                 'deviceMonotonicMs':None,'value':{'kind':'assistant','pressed':True}}
    capture={'id':'capture-1','audioStartMonotonicMs':1000,'onsetGraceMs':120,'stopSeconds':1,
             'lastCheckpointSeconds':1,'events':[{'relativeSeconds':-.03,'input':{**input_event,
                 'receivedMonotonicMs':970,'value':{'kind':'piano','index':0,'pressed':True}}},
                 {'relativeSeconds':.9,'input':{**input_event,'sequence':2,'receivedMonotonicMs':1900,
                 'value':{'kind':'piano','index':0,'pressed':False}}}]}
    quant={'enabled':True,'gridBeats':.25,'strength':1,'pitchCorrection':False,'algorithmVersion':'quantize-1'}
    source={'mode':'performanceLesson','courseId':'performance','chapterId':'P02','taskId':'P02.1','courseVersion':'1'}
    take={'id':'take-1','sectionId':'section-A','track':'melody','layerId':'melody-base',
          'parentTakeId':None,'operationId':'op-1','createdAt':'2026-12-08T01:00:00Z',
          'status':'complete','stopReason':'recordKey','range':{'start':0,'end':4},
          'initialSnapshot':snapshot,'events':[{'id':'e1','position':0,'sequence':1,'value':{
              'kind':'note','noteId':'note-1','midi':60,'duration':1,'velocity':.8,'instrument':asset}}],
          'renderEvents':[],'renderer':{'id':'fixture','version':'1','sampleRate':48000},
          'captureId':'capture-1','derivedFromTakeId':None,'timing':'raw','quantization':{**quant,'enabled':False},'corrections':[]}
    tracks={}
    for track in ['melody','drums','chords']:
        lid=track+'-base'
        tracks[track]={'baseLayerId':lid,'selectedLayerId':lid,'layers':[{'id':lid,'name':'基础层','muted':False,
            'gain':1,'activeTakeId':'take-1' if track=='melody' else None,'takeIds':['take-1'] if track=='melody' else []}]}
    project={'id':'project-1','schemaVersion':1,'revision':1,'title':'Synthetic contract fixture',
        'createdAt':'2026-12-08T01:00:00Z','updatedAt':'2026-12-08T01:00:00Z',
        'sections':{'section-A':{'id':'section-A','name':'A','settings':settings,'plannedBars':1,'lengthBeats':4,'tracks':tracks}},
        'takes':{'take-1':take},'arrangement':[{'instanceId':'A-first','sectionId':'section-A','repeatCount':1,
        'pinnedTakes':{t:[] for t in tracks}}],'captures':{'capture-1':capture},'assets':[asset],'lessonSource':None}
    wrap=lambda p:{'kind':'Project','data':p}
    sem=lambda value:semantic_project(value['data'])
    accept('valid project with base layers and captured early input',wrap(project),semantic=sem)
    accept('physical assistant press',{'kind':'InputEvent','data':input_event})
    accept('raw capture keeps negative onset',{'kind':'RawCapture','data':capture})
    selection={'source':{'kind':'section','projectId':'project-1','instanceId':'A-first','range':{'start':0,'end':4}},
               'tracks':['melody','chords'],'takeOverrides':{t:[] for t in tracks},'positionSeconds':0,'purpose':'audition','loop':False}
    accept('valid two-track section selection',{'kind':'PlaybackSelection','data':selection})
    plan={'id':'plan-1','mode':'multitrack','owner':{'kind':'project','projectId':'project-1'},
          'sectionId':'section-A','track':'melody','layerId':'melody-base','edit':'replace','range':{'start':0,'end':4},
          'settings':settings,'reference':None,'countInBars':1,'expectedRevision':1,'confirmedSummary':True,
          'quantization':quant,'onsetGraceMs':120}
    accept('valid recording plan',{'kind':'RecordingPlan','data':plan})
    accept('valid overdub plan',{'kind':'RecordingPlan','data':{**plan,'edit':'overdub'}})
    task={'id':'T04.1','mode':'theoryLesson','courseId':'theory','chapterId':'T04','courseVersion':'1',
          'title':'转位听辨','instruction':[{'id':'line-1','text':'比较相同和弦的两种低音。','audio':None}],
          'nextTaskIds':[],'requiresNavigationConfirmation':True,'kind':'listeningComparison',
          'examples':[selection,selection],'prompt':'哪一种低音更低？'}
    accept('valid theory task structure',task,'lesson-task')
    cmd={'commandId':'cmd-1','sessionId':'session-1','generation':1,'expectedRevision':None,
         'origin':'assistant','projectId':None,'leaseId':None,'name':'status.get','args':{}}
    accept('valid status tool command',cmd,'commands')
    accept('valid local physical input command',{**cmd,'origin':'hardware','name':'input.dispatch','args':{'event':input_event}},'commands')
    accept('valid record preparation tool',{**cmd,'name':'recording.prepare','args':{'plan':plan}},'commands')
    result={'commandId':'cmd-1','ok':True,'status':'prepared','revision':1,'errorCode':'NONE','message':'参数已确认，按录制键开始。',
            'changedIds':[],'jobId':None,'proposalId':'plan-1'}
    accept('valid prepared result',result,'result')

    mutations=[
        ('reject unknown project field',lambda p:p.update({'legacyAutoTutorial':True})),
        ('reject missing section reference',lambda p:p['arrangement'][0].update({'sectionId':'missing'})),
        ('reject missing active take',lambda p:p['sections']['section-A']['tracks']['melody']['layers'][0].update({'activeTakeId':'missing'})),
        ('reject wrong take owner',lambda p:p['takes']['take-1'].update({'track':'drums'})),
        ('reject reversed recording range',lambda p:p['takes']['take-1'].update({'range':{'start':3,'end':1}})),
        ('reject out-of-section event',lambda p:p['takes']['take-1']['events'][0].update({'position':4})),
        ('reject missing capture',lambda p:p['takes']['take-1'].update({'captureId':'missing'})),
        ('reject invalid MIDI',lambda p:p['takes']['take-1']['events'][0]['value'].update({'midi':999})),
        ('reject NaN',lambda p:p['sections']['section-A']['settings'].update({'bpm':float('nan')})),
        ('reject invalid meter',lambda p:p['sections']['section-A']['settings'].update({'meter':'7/13'})),
        ('reject missing selected layer',lambda p:p['sections']['section-A']['tracks']['melody'].update({'selectedLayerId':'missing'})),
        ('reject duplicate arrangement instance',lambda p:p['arrangement'].append(copy.deepcopy(p['arrangement'][0]))),
    ]
    for name,mutate in mutations:
        p=copy.deepcopy(project); mutate(p); reject(name,wrap(p),semantic=sem)
    reject('model cannot invent physical press',{**cmd,'name':'input.dispatch','args':{'event':input_event}},'commands')
    reject('model cannot take over writer lease',{**cmd,'name':'lease.takeover','args':{'projectId':'project-1'}},'commands')
    reject('unknown tool rejected',{**cmd,'name':'recording.start','args':{}},'commands')
    reject('extra command argument rejected',{**cmd,'args':{'runShell':'echo bad'}},'commands')
    reject('model cannot finalize recording',{**cmd,'name':'recording.finalize','args':{'captureId':'capture-1',
        'rawTake':take,'correctedTake':take,'adopt':True}},'commands')
    reject('successful result cannot contain failure status',{**result,'status':'failed'},'result')
    reject('failed result cannot have NONE error',{**result,'ok':False,'status':'failed'},'result')
    reject('successful result cannot contain error',{**result,'errorCode':'SAVE_FAILED'},'result')
    reject('duplicate playback tracks',{'kind':'PlaybackSelection','data':{**selection,'tracks':['melody','melody']}})
    reject('invalid matrix length',{'kind':'InputEvent','data':{**input_event,'value':{'kind':'matrix','bits':'0'*31}}})
    reject('zero velocity is not a note-on',wrap({**project,'takes':{'take-1':{**take,'events':[
        {**take['events'][0],'value':{**take['events'][0]['value'],'velocity':0}}]}}}),semantic=sem)
    catalog=load('command-catalog.json')
    assert len({c['name'] for c in catalog['commands']})==len(catalog['commands'])
    assert len(catalog['commands'])==len(schemas['commands']['oneOf'])
    passed.append('command catalog and schemas cover identical unique command names')
    report={'scope':'pre-implementation contracts only; not application/hardware/AI acceptance',
            'passed':len(passed),'cases':passed,'fixtures':'synthetic asset hashes; no production audio implied'}
    evidence=ROOT/'tests'/'evidence'; evidence.mkdir(parents=True,exist_ok=True)
    (evidence/'contracts-check.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    examples=CONTRACTS/'examples'; examples.mkdir(exist_ok=True)
    for name,value in [('project',wrap(project)),('recording-plan',{'kind':'RecordingPlan','data':plan}),('theory-task',task),('status-command',cmd)]:
        (examples/(name+'.json')).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print('PASS',len(passed),'contract checks. No application or hardware tests executed.')

if __name__=='__main__': main()
