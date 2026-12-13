"""Build pre-implementation JSON contracts. No product runtime or user data is touched."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'contracts'
MODES = ['onboarding', 'performanceLesson', 'theoryLesson', 'multitrack', 'free', 'personalCoach']
TRACKS = ['melody', 'drums', 'chords']

def obj(properties, required=None):
    return {'type': 'object', 'properties': properties,
            'required': list(properties) if required is None else required, 'additionalProperties': False}

def ref(name): return {'$ref': '#/$defs/' + name}
def enum(*values): return {'enum': list(values)}
def arr(items, maximum=10000, minimum=0):
    return {'type': 'array', 'items': items, 'maxItems': maximum, 'minItems': minimum}
def nullable(value): return {'anyOf': [value, {'type': 'null'}]}
def num(low=0, high=1000000): return {'type': 'number', 'minimum': low, 'maximum': high}
def integer(low=0, high=1000000): return {'type': 'integer', 'minimum': low, 'maximum': high}
def text(maximum=2000): return {'type': 'string', 'minLength': 1, 'maxLength': maximum}
def mapping(value, maximum=10000):
    return {'type': 'object', 'propertyNames': ref('Id'), 'additionalProperties': value, 'maxProperties': maximum}
def variant(kind, fields): return obj({'kind': {'const': kind}, **fields})

D = {
    'Id': {'type': 'string', 'pattern': '^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$'},
    'Timestamp': {'type': 'string', 'format': 'date-time'},
    'Mode': enum(*MODES), 'Track': enum(*TRACKS), 'Beat': num(0, 1000000),
    'Range': obj({'start': ref('Beat'), 'end': ref('Beat')}),
    'AssetRef': obj({'id': ref('Id'), 'version': text(80), 'sha256': {'type': 'string', 'pattern': '^[0-9a-f]{64}$'}}),
    'Meter': enum('2/4', '3/4', '4/4', '5/4', '6/4', '8/4', '7/8', '11/8', '6/8', '9/8', '12/8'),
    'Settings': obj({'bpm': num(40, 180), 'meter': ref('Meter'), 'tonic': integer(0, 11),
        'scaleId': ref('Id'), 'styleId': ref('Id'), 'chordPatternId': ref('Id'),
        'melodyInstrument': ref('AssetRef'), 'chordInstrument': ref('AssetRef'),
        'drumKit': ref('AssetRef'), 'preset': ref('AssetRef')}),
    'MatrixBits': {'type': 'string', 'pattern': '^[01]{32}$'},
    'Renderer': obj({'id': ref('Id'), 'version': text(80), 'sampleRate': enum(44100, 48000)}),
}

# Domain values are tagged unions; arbitrary payload objects are not executable contracts.
D['EventValue'] = {'oneOf': [
    variant('note', {'noteId': ref('Id'), 'midi': integer(21,108), 'duration': num(0.000001,1000000),
        'velocity': num(0.000001,1), 'instrument': ref('AssetRef')}),
    variant('chord', {'slot': integer(0,7), 'voicing': arr(integer(21,108),16,1),
        'pattern': ref('AssetRef'), 'instrument': ref('AssetRef')}),
    variant('drumConfig', {'bits': ref('MatrixBits'), 'enabled': {'type':'boolean'},
        'kit': ref('AssetRef'), 'preset': ref('AssetRef')}),
    variant('trackGain', {'gain': num(0,2)}),
    variant('instrument', {'instrument': ref('AssetRef')}),
    variant('chordStop', {}), variant('drumsStop', {}),
]}
D['GrooveSnapshot'] = obj({'id':ref('Id'),'bars':integer(1,1024),'barTicks':num(1,100000),'beatTicks':num(1,100000),'events':arr(obj({'tick':num(0,1000000),'slot':ref('Id'),'velocity':integer(1,127)}),200000)})
for value in D['EventValue']['oneOf']:
    if value['properties']['kind']['const']=='drumConfig': value['properties']['sourceGroove']=ref('GrooveSnapshot')
D['MusicEvent'] = obj({'id':ref('Id'), 'position':ref('Beat'), 'sequence':integer(), 'value':ref('EventValue')})
D['RenderEvent'] = obj({'id':ref('Id'), 'track':ref('Track'), 'startSeconds':num(0,7200),
    'durationSeconds':num(0.000001,7200), 'midi':integer(0,127), 'velocity':num(0.000001,1),
    'instrument':ref('AssetRef'), 'gain':num(0,2)})
D['Snapshot'] = obj({'settings':ref('Settings'), 'drumBits':ref('MatrixBits'), 'drumsEnabled':{'type':'boolean'},
    'activeChord':nullable(ref('EventValue')), 'heldNotes':arr(ref('RenderEvent'),128),
    'trackGains':obj({t:num(0,2) for t in TRACKS})})
D['LayerVersions'] = obj({'id':ref('Id'),'name':text(100),'muted':{'type':'boolean'},
    'gain':num(0,2),'activeTakeId':nullable(ref('Id')), 'takeIds':arr(ref('Id'),10000)})
D['TrackVersions'] = obj({'baseLayerId':ref('Id'),'selectedLayerId':ref('Id'),
    'layers':arr(ref('LayerVersions'),32,1)})
D['TrackTakeBindings'] = obj({t:arr(obj({'layerId':ref('Id'),'takeId':ref('Id')}),32) for t in TRACKS})
D['Section'] = obj({'id':ref('Id'), 'name':text(100), 'settings':ref('Settings'),
    'plannedBars':integer(1,1024), 'lengthBeats':num(0.000001,1000000),
    'tracks':obj({t:ref('TrackVersions') for t in TRACKS})})
D['Quantization'] = obj({'enabled':{'type':'boolean'},'gridBeats':num(0.000001,4),
    'strength':num(0,1),'pitchCorrection':{'type':'boolean'},'algorithmVersion':text(80)})
D['CorrectionChange'] = obj({'sourceEventId':ref('Id'),'targetEventId':ref('Id'),
    'field':enum('position','duration','midi'),'before':num(0,1000000),'after':num(0,1000000)})
D['Take'] = obj({'id':ref('Id'), 'sectionId':ref('Id'), 'track':ref('Track'),'layerId':ref('Id'),
    'parentTakeId':nullable(ref('Id')), 'operationId':ref('Id'), 'createdAt':ref('Timestamp'),
    'status':enum('draft','complete','empty','interrupted'), 'stopReason':enum('natural','recordKey','assistant','deviceLost','recovered'),
    'range':ref('Range'), 'initialSnapshot':ref('Snapshot'), 'events':arr(ref('MusicEvent'),200000),
    'renderEvents':arr(ref('RenderEvent'),400000), 'renderer':ref('Renderer'),
    'captureId':ref('Id'),'derivedFromTakeId':nullable(ref('Id')), 'timing':enum('raw','quantized'),
    'quantization':ref('Quantization'),'corrections':arr(ref('CorrectionChange'),600000)})
D['ArrangementItem'] = obj({'instanceId':ref('Id'), 'sectionId':ref('Id'), 'repeatCount':integer(1,100),
    'pinnedTakes':ref('TrackTakeBindings')})
D['Source'] = obj({'mode':enum('onboarding','performanceLesson','theoryLesson'), 'courseId':ref('Id'),
    'chapterId':ref('Id'), 'taskId':ref('Id'), 'courseVersion':text(80)})
D['RawCapture'] = obj({'id':ref('Id'),'audioStartMonotonicMs':num(0,1000000000000000),
    'onsetGraceMs':integer(0,250),'stopSeconds':num(0,7200),'lastCheckpointSeconds':num(0,7200),
    'events':arr(obj({'relativeSeconds':num(-0.25,7200),'input':ref('InputEvent')}),200000)})
D['Project'] = obj({'id':ref('Id'), 'schemaVersion':{'const':1}, 'revision':integer(), 'title':text(100),
    'createdAt':ref('Timestamp'), 'updatedAt':ref('Timestamp'), 'sections':mapping(ref('Section'),1024),
    'takes':mapping(ref('Take'),10000), 'arrangement':arr(ref('ArrangementItem'),4096),
    'captures':mapping(ref('RawCapture'),10000),'assets':arr(ref('AssetRef'),10000), 'lessonSource':nullable(ref('Source'))})
D['CompositionTask'] = obj({'id':ref('Id'),'sectionId':ref('Id'),'phase':enum('active','paused','ready'),'pendingTrack':nullable(ref('Track')),'waiting':enum('none','partial','draft','review')})
D['CompositionTask']['properties']['reviewQueue'] = arr(obj({'track':ref('Track'),'takeId':ref('Id')}),3)
D['CompositionTask']['properties']['drumSetup'] = obj({'preset':integer(0,2),'manual':{'type':'boolean'},'bits':ref('MatrixBits')})
D['Project']['properties']['compositionTask'] = nullable(ref('CompositionTask'))
D['ProjectArchive'] = obj({'format':{'const':'melostart-project'},'formatVersion':{'const':1},'project':ref('Project')})
D['TempoPoint'] = obj({'seconds':num(0,7200), 'beat':ref('Beat'), 'bpm':num(40,180)})
D['MeterPoint'] = obj({'seconds':num(0,7200), 'beat':ref('Beat'), 'meter':ref('Meter')})
D['ControlValue'] = {'oneOf':[
    variant('tempo',{'bpm':num(40,180)}), variant('meter',{'meter':ref('Meter')}),
    variant('tonality',{'tonic':integer(0,11),'scaleId':ref('Id')}),
    variant('style',{'preset':ref('AssetRef'),'pattern':ref('AssetRef')}),
    variant('music',{'track':ref('Track'),'event':ref('EventValue')}),
    variant('monitorVolume',{'level':num(0,1)}),
]}
D['Performance'] = obj({'id':ref('Id'), 'schemaVersion':{'const':1}, 'revision':integer(), 'title':text(100),
    'durationSeconds':num(0,7200), 'status':enum('draft','complete','interrupted'),
    'initialSnapshot':ref('Snapshot'), 'capture':ref('RawCapture'),'tempoMap':arr(ref('TempoPoint'),10000,1),
    'meterMap':arr(ref('MeterPoint'),10000,1), 'events':arr(obj({'seconds':num(0,7200),
        'sequence':integer(),'value':ref('ControlValue')}),200000),
    'renderEvents':arr(ref('RenderEvent'),400000), 'rawRenderEvents':arr(ref('RenderEvent'),400000),
    'quantization':ref('Quantization'),'corrections':arr(ref('CorrectionChange'),600000), 'renderer':ref('Renderer'),
    'audioAsset':nullable(ref('AssetRef')), 'createdAt':ref('Timestamp')})
D['PlaybackSource'] = {'oneOf':[
    variant('song',{'projectId':ref('Id')}),
    variant('section',{'projectId':ref('Id'),'instanceId':ref('Id'),'range':ref('Range')}),
    variant('lesson',{'asset':ref('AssetRef'),'range':ref('Range')}),
    variant('performance',{'performanceId':ref('Id')}),
]}
D['PlaybackSelection'] = obj({'source':ref('PlaybackSource'), 'tracks':{**arr(ref('Track'),3,1),'uniqueItems':True},
    'takeOverrides':ref('TrackTakeBindings'), 'positionSeconds':num(0,7200),
    'purpose':enum('audition','reference','demonstration','export'), 'loop':{'type':'boolean'}})
D['RecordingPlan'] = obj({'id':ref('Id'),'mode':enum('onboarding','performanceLesson','theoryLesson','multitrack','free'),
    'owner':{'oneOf':[variant('project',{'projectId':ref('Id')}),variant('lesson',{'source':ref('Source')}),variant('free',{'performanceId':ref('Id')})]},
    'sectionId':nullable(ref('Id')), 'track':nullable(ref('Track')), 'layerId':nullable(ref('Id')),
    'edit':enum('replace','overdub','extend','newSection','performance'),
    'range':nullable(ref('Range')), 'settings':ref('Settings'),'reference':nullable(ref('PlaybackSelection')),
    'countInBars':integer(0,2),'expectedRevision':integer(),'confirmedSummary':{'type':'boolean'},
    'quantization':ref('Quantization'),'onsetGraceMs':integer(0,250)})
D['Observation'] = obj({'metric':enum('pitchOrder','onset','duration','inputPosition','listeningResponse'),
    'status':enum('observed','notMeasured','skipped'),'value':nullable(num(0,1000000)), 'unit':enum('count','beat','second','ratio','none'),
    'evidenceIds':arr(ref('Id'),1000),'message':text(500)})
D['LessonSession'] = obj({'id':ref('Id'),'source':ref('Source'),'revision':integer(),
    'phase':enum('instruction','demonstration','practice','feedback','reflection','suspended','completed'),
    'sentenceIndex':integer(),'takeIds':arr(ref('Id'),10000),'heard':{'type':'boolean'},
    'selfReport':nullable(enum('understood','unsure','repeat','skip','continue')),
    'observations':arr(ref('Observation'),1000),'updatedAt':ref('Timestamp')})
D['NavigationTarget'] = obj({'mode':ref('Mode'),'lesson':nullable(ref('Source'))})
D['PendingNavigation'] = obj({'id':ref('Id'),'target':ref('NavigationTarget'),'generation':integer(),
    'prompt':text(500),'confirmedBy':{'const':'playKey'}})
D['InputValue'] = {'oneOf':[
    variant('assistant',{'pressed':{'type':'boolean'}}),variant('record',{'pressed':{'type':'boolean'}}),
    variant('play',{'pressed':{'type':'boolean'}}),variant('piano',{'index':integer(0,13),'pressed':{'type':'boolean'}}),
    variant('chord',{'index':integer(0,7),'pressed':{'type':'boolean'}}),
    variant('matrix',{'bits':ref('MatrixBits')}),variant('encoder',{'index':integer(1,7),'delta':enum(-1,1)}),
    variant('encoderPress',{'index':integer(1,7),'pressed':{'type':'boolean'}}),
    variant('drumPreset',{'index':integer(0,3),'pressed':{'type':'boolean'}}),
    variant('drumAudition',{'index':integer(0,3),'pressed':{'type':'boolean'}}),variant('disconnect',{}),
]}
D['InputEvent'] = obj({'deviceId':ref('Id'),'sequence':integer(),'connectionEpoch':integer(),
    'receivedMonotonicMs':num(0,1000000000000000),'deviceMonotonicMs':nullable(num(0,1000000000000000)),
    'value':ref('InputValue')})
D['Utterance'] = obj({'id':ref('Id'),'generation':integer(),'text':text(4000),
    'source':enum('voice','text'),'contextRevision':integer(),'final':{'const':True}})

def document(name, schema):
    return {'$schema':'https://json-schema.org/draft/2020-12/schema',
            '$id':'urn:melostart:contracts:'+name+':1', 'title':'MeloStart '+name, '$defs':D, **schema}

COMMANDS = {}
def cmd(name, args, origins=('assistant','text','ui','shortcut'), guard='safe', persistent=False):
    COMMANDS[name] = {'args':args,'origins':list(origins),'guard':guard,'persistent':persistent,
                      'revisionScope':'project' if persistent else 'session'}

cmd('status.get',obj({}),guard='any')
cmd('lessons.list',obj({'mode':enum('onboarding','performanceLesson','theoryLesson')}),guard='any')
cmd('navigation.propose',obj({'target':ref('NavigationTarget')}))
cmd('navigation.cancel',obj({}),guard='any')
cmd('mode.enter',obj({'mode':enum('multitrack','free')}))
cmd('lesson.report',obj({'report':enum('understood','unsure','repeat','skip','continue')}),guard='lesson',persistent=True)
cmd('lesson.explanation',obj({'action':enum('resume','repeat','pause')}),guard='lesson')
cmd('recording.prepare',obj({'plan':ref('RecordingPlan')}),guard='stopped')
cmd('transport.play',obj({}),guard='playable')
cmd('transport.pause',obj({}),guard='playing')
cmd('transport.stop',obj({}),guard='any')
cmd('playback.select',obj({'selection':ref('PlaybackSelection')}))
cmd('tracks.select',obj({'tracks':{**arr(ref('Track'),3,1),'uniqueItems':True}}))
cmd('project.create',obj({'title':text(100)}),persistent=True)
COMMANDS['project.create']['revisionScope']='newProject'
cmd('project.open',obj({'projectId':ref('Id')}))
cmd('project.saveAs',obj({'title':text(100)}),persistent=True)
cmd('section.create',obj({'name':text(100),'settings':ref('Settings'),'bars':integer(1,1024)}),persistent=True)
cmd('section.select',obj({'instanceId':ref('Id')}))
cmd('section.clone',obj({'instanceId':ref('Id'),'name':text(100)}),persistent=True)
cmd('arrangement.set',obj({'items':arr(ref('ArrangementItem'),4096)}),persistent=True)
cmd('takes.list',obj({'sectionId':ref('Id'),'track':ref('Track')}),guard='any')
cmd('take.adopt',obj({'takeId':ref('Id')}),persistent=True)
cmd('layer.select',obj({'layerId':ref('Id')}))
cmd('layer.mix',obj({'layerId':ref('Id'),'muted':{'type':'boolean'},'gain':num(0,2)}),persistent=True)
cmd('edit.clear',obj({'sectionId':ref('Id'),'track':ref('Track'),'range':ref('Range')}),persistent=True)
cmd('edit.undo',obj({}),persistent=True)
cmd('edit.quantizePreview',obj({'takeId':ref('Id'),'division':enum(2,3,4),'strength':num(0,1)}))
cmd('parameter.set',obj({'value':ref('ControlValue')}),guard='parameter')
cmd('matrix.respond',obj({'action':enum('adoptPanel','alignThenEdit','cancel','queryDifference')}),guard='matrix')
cmd('lesson.copyToProject',obj({'title':text(100)}),guard='lesson',persistent=True)
COMMANDS['lesson.copyToProject']['revisionScope']='newProject'
cmd('performance.convertPreview',obj({'performanceId':ref('Id')}))
cmd('performance.convertCommit',obj({'previewId':ref('Id'),'padSilence':{'type':'boolean'}}),persistent=True)
cmd('export.project',obj({'includeAssets':{'type':'boolean'}}),guard='snapshot')
cmd('export.audio',obj({'selection':ref('PlaybackSelection'),'sampleRate':enum(44100,48000),'tailSeconds':num(0,10)}),guard='snapshot')
cmd('import.validate',obj({'uploadId':ref('Id')}),guard='safe')
cmd('import.commit',obj({'previewId':ref('Id')}),persistent=True)
cmd('job.cancel',obj({'jobId':ref('Id')}),guard='any')
cmd('lease.takeover',obj({'projectId':ref('Id')}),origins=('ui',),guard='stopped')
# Physical events cannot be invented by the model.
cmd('input.dispatch',obj({'event':ref('InputEvent')}),origins=('hardware','ui','keyboard','test'),guard='input')
cmd('capture.checkpoint',obj({'capture':ref('RawCapture'),'batchIndex':integer(),
    'previousHash':nullable({'type':'string','pattern':'^[0-9a-f]{64}$'})}),origins=('engine',),guard='capture',persistent=True)
COMMANDS['capture.checkpoint']['revisionScope']='capture'
cmd('recording.finalize',obj({'captureId':ref('Id'),'rawTake':ref('Take'),'correctedTake':ref('Take'),
    'adopt':{'type':'boolean'}}),origins=('engine',),guard='finalizing',persistent=True)
COMMANDS['lesson.report']['revisionScope']='lesson'

# Personal learning records are separate from musical works and raw recordings.
D['LearningConcept'] = enum('hardware','tempo','meter','rest','dotted','tonality','chordBuild','inversion','function','phrase','form','texture','melody','drums','chordPlaying','recording','segments')
D['LearningEvidence'] = obj({'id':ref('Id'),'at':ref('Timestamp'),'chapter':text(20),'unit':integer(0,100),'trial':integer(0,20),'concept':ref('LearningConcept'),'taskVersion':text(100),'source':enum('theoryPractice','performance','listening','legacy','recordingAction'),'quality':enum('measured','historical','unmeasured'),'score':nullable(num(0,100)),'correct':nullable({'type':'boolean'}),'inputCount':integer(0,100000),'completed':{'type':'boolean'},'reason':text(500)})
D['StudyItem'] = obj({'id':ref('Id'),'chapter':text(20),'unit':integer(0,100),'concept':ref('LearningConcept'),'title':text(150),'reason':text(500),'estimatedMinutes':integer(1,30),'role':enum('review','learn','transfer'),'status':enum('pending','active','completed','skipped'),'baselineIds':arr(ref('Id'),1000),'outcomeIds':arr(ref('Id'),1000)})
D['StudyPlan'] = obj({'id':ref('Id'),'createdAt':ref('Timestamp'),'goal':enum('start','theory','chords','melody','rhythm','record'),'minutes':integer(5,60),'status':enum('proposed','active','paused','completed'),'cursor':integer(0,20),'items':arr(ref('StudyItem'),6,1)})
D['LearningReview'] = obj({'at':ref('Timestamp'),'fingerprint':text(120),'summary':text(1500)})
D['LearningError'] = enum('wrongChord','early','late','missed','extra','wrongNote','shortHold','longHold','missingCell','extraCell','emptyRecording','missingReview','missingSection','unsaved')
D['PracticeDiagnosis'] = obj({'version':{'const':1},'assessed':{'type':'boolean'},'expected':integer(0,10000),'matched':integer(0,10000),'coverage':num(0,1),'accuracy':nullable(num(0,100)),'errors':arr(obj({'kind':ref('LearningError'),'count':integer(1,10000)}),20),'bpm':integer(40,180),'support':enum('standard','reduced'),'demoHeard':{'type':'boolean'},'completedRange':{'type':'boolean'}})
D['StudyAdaptation'] = obj({'bpm':nullable(integer(40,180)),'support':enum('standard','reduced'),'purpose':enum('practice','check','delayedReview'),'errors':arr(ref('LearningError'),20),'basedOnIds':arr(ref('Id'),50)})
D['LongTermCheckpoint'] = obj({'id':ref('Id'),'at':ref('Timestamp'),'stage':integer(0,3),'state':enum('insufficient','practice','ready','advanced','chosen'),'summary':text(1500),'evidenceIds':arr(ref('Id'),100),'fingerprint':text(200)})
D['LongTermGoal'] = obj({'id':ref('Id'),'target':nullable(enum('chordAccompaniment','rhythm','melody','theory','segmentedRecording')),'title':text(150),'createdAt':ref('Timestamp'),'sessionsPerWeek':nullable(integer(1,7)),'sessionMinutes':nullable(integer(5,60)),'weeks':nullable(integer(1,52)),'status':enum('proposed','active','paused','completed'),'stage':integer(0,3),'stageStartedAt':ref('Timestamp'),'stageBaselineIds':arr(ref('Id'),2000),'pendingStage':enum('none','ready','choice'),'checkpoints':arr(ref('LongTermCheckpoint'),80)})
D['RecordingEvidence'] = obj({'action':enum('record','review','save','addSection','emptyRecording','missingReview','missingSection','unsaved'),'projectId':ref('Id'),'sectionId':ref('Id'),'sectionCount':integer(1,1000),'tracks':arr(ref('Track'),3),'scope':enum('section','song'),'outcome':enum('success','failed')})
D['LearningEvidence']['properties']['operation'] = ref('RecordingEvidence')
D['StudyItem']['properties']['workflowBaseline'] = obj({'projectId':ref('Id'),'sectionIds':arr(ref('Id'),1000)})
D['LearningEvidence']['properties']['diagnosis'] = ref('PracticeDiagnosis')
D['StudyItem']['properties']['adaptation'] = ref('StudyAdaptation')
D['StudyItem']['properties']['demoHeard'] = {'type':'boolean'}
D['LearningProfile'] = obj({'schemaVersion':{'const':1},'revision':integer(),'goal':enum('start','theory','chords','melody','rhythm','record'),'minutes':integer(5,60),'focus':nullable(ref('LearningConcept')),'piece':nullable(enum('mary','ode','twinkle')),'enabled':{'type':'boolean'},'plan':nullable(ref('StudyPlan')),'pastPlans':arr(ref('StudyPlan'),30),'reviews':arr(ref('LearningReview'),60),'updatedAt':ref('Timestamp')})

D['LearningProfile']['properties']['longTerm'] = nullable(ref('LongTermGoal'))
D['LearningProfile']['properties']['longTermHistory'] = arr(ref('LongTermGoal'),20)

def build():
    OUT.mkdir(exist_ok=True)
    domain = document('domain',{'oneOf':[variant(k,{'data':ref(k)}) for k in
        ['Project','ProjectArchive','Performance','LessonSession','RecordingPlan','PlaybackSelection','InputEvent','Utterance','PendingNavigation','RawCapture','LearningEvidence','LearningProfile']]})
    common = {'commandId':ref('Id'),'sessionId':ref('Id'),'generation':integer(),'expectedRevision':nullable(integer()),
        'origin':enum('assistant','text','ui','shortcut','hardware','keyboard','test','engine'),
        'projectId':nullable(ref('Id')),'leaseId':nullable(ref('Id'))}
    variants=[]
    for name, spec in COMMANDS.items():
        item=obj({**common,'name':{'const':name},'args':spec['args']})
        item['properties']['origin']=enum(*spec['origins'])
        item['x-guard']=spec['guard']; item['x-persistent']=spec['persistent']
        variants.append(item)
    commands=document('commands',{'oneOf':variants})
    errors=['NONE','INVALID_SCHEMA','INVALID_REFERENCE','INVALID_RANGE','INVALID_STATE','NEEDS_INPUT',
        'NEEDS_CONFIRMATION','STALE_GENERATION','REVISION_CONFLICT','LEASE_REQUIRED','SAVE_FAILED',
        'RESOURCE_MISSING','DEVICE_LOST','VOICE_UNAVAILABLE','LIMIT_EXCEEDED','NO_CONTENT','CANCELLED','NOT_SUPPORTED']
    result=document('result',obj({'commandId':ref('Id'),'ok':{'type':'boolean'},
        'status':enum('applied','prepared','pending','rejected','cancelled','failed'),
        'revision':nullable(integer()),'errorCode':enum(*errors),'message':text(2000),
        'changedIds':arr(ref('Id'),10000),'jobId':nullable(ref('Id')),'proposalId':nullable(ref('Id'))}))
    result['allOf']=[{'if':{'properties':{'ok':{'const':True}}},
        'then':{'properties':{'status':enum('applied','prepared','pending'),'errorCode':{'const':'NONE'}}},
        'else':{'properties':{'status':enum('rejected','cancelled','failed'),'errorCode':{'not':{'const':'NONE'}}}}}]
    catalog={'schemaVersion':1,'commands':[{'name':n,**{k:v for k,v in s.items() if k!='args'}} for n,s in COMMANDS.items()]}
    task_common={'id':ref('Id'),'mode':enum('onboarding','performanceLesson','theoryLesson'),
        'courseId':ref('Id'),'chapterId':ref('Id'),'courseVersion':text(80),'title':text(100),
        'instruction':arr(obj({'id':ref('Id'),'text':text(1000),'audio':nullable(ref('AssetRef'))}),100,1),
        'nextTaskIds':arr(ref('Id'),20),'requiresNavigationConfirmation':{'const':True}}
    tasks=document('lesson-task',{'oneOf':[
        obj({**task_common,'kind':{'const':'instruction'},'expectedInput':nullable(ref('InputValue'))}),
        obj({**task_common,'kind':{'const':'demonstration'},'selection':ref('PlaybackSelection')}),
        obj({**task_common,'kind':{'const':'performanceExercise'},'recordingPlan':ref('RecordingPlan'),
            'referenceEvents':arr(ref('MusicEvent'),10000),'detectors':arr(enum('pitchOrder','onset','duration','inputPosition'),4,1)}),
        obj({**task_common,'kind':{'const':'listeningComparison'},'examples':arr(ref('PlaybackSelection'),10,2),'prompt':text(1000)}),
        obj({**task_common,'kind':{'const':'reflection'},'prompt':text(1000)})
    ]})
    for name,content in [('domain.schema.json',domain),('commands.schema.json',commands),('result.schema.json',result),('lesson-task.schema.json',tasks),('command-catalog.json',catalog)]:
        (OUT/name).write_text(json.dumps(content,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    return len(D),len(COMMANDS)

if __name__=='__main__': print('Built definitions and commands:',build())
