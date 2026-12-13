import copy,json,sys,tempfile,unittest
from pathlib import Path
from uuid import uuid4
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'server'))
from repository import Repository,RepositoryError
class LearningRepositoryTests(unittest.TestCase):
 def setUp(self):self.tmp=tempfile.TemporaryDirectory();self.repo=Repository(self.tmp.name,ROOT/'contracts')
 def tearDown(self):self.tmp.cleanup()
 def test_profile_is_separate_revisioned_and_recoverable(self):
  p=self.repo.learning_profile();self.assertEqual(p['revision'],0);self.assertIsNone(p['plan']);p['goal']='chords';p['minutes']=10
  q=self.repo.save_learning_profile(p,0);self.assertEqual(q['revision'],1);self.assertEqual(self.repo.learning_profile(),q)
  with self.assertRaises(RepositoryError):self.repo.save_learning_profile(p,0)
  self.assertEqual(self.repo.list_projects(),[])
 def test_evidence_is_validated_and_duplicate_does_not_change_score(self):
  e={'id':str(uuid4()),'at':'2026-12-13T10:00:00Z','chapter':'T01','unit':0,'trial':0,'concept':'tempo','taskVersion':'theory-rhythm-1','source':'theoryPractice','quality':'measured','score':20,'correct':False,'inputCount':4,'completed':True,'reason':'actual input'}
  self.assertEqual(self.repo.save_learning_evidence(e),e);changed={**e,'score':100};self.assertEqual(self.repo.save_learning_evidence(changed)['score'],20);self.assertEqual(len(self.repo.learning_evidence()),1)
  with self.assertRaises(RepositoryError):self.repo.save_learning_evidence({**e,'score':101})
 def test_invalid_plan_cursor_is_rejected(self):
  p=self.repo.learning_profile();p['plan']={'id':str(uuid4()),'createdAt':'2026-12-13T10:00:00Z','goal':'start','minutes':10,'status':'completed','cursor':0,'items':[{'id':str(uuid4()),'chapter':'T01','unit':0,'concept':'tempo','title':'tempo','reason':'actual','estimatedMinutes':3,'role':'learn','status':'pending','baselineIds':[],'outcomeIds':[]}]}
  with self.assertRaises(RepositoryError):self.repo.save_learning_profile(p,0)

 def test_optional_long_term_migrates_old_profile_and_survives_reload(self):
  p=self.repo.learning_profile();self.repo.save_learning_profile(p,0);p=self.repo.learning_profile();at='2026-12-14T10:00:00Z';p['longTerm']={'id':str(uuid4()),'target':'chordAccompaniment','title':'chord goal','createdAt':at,'sessionsPerWeek':3,'sessionMinutes':20,'weeks':4,'status':'active','stage':0,'stageStartedAt':at,'stageBaselineIds':[],'pendingStage':'none','checkpoints':[]}
  saved=self.repo.save_learning_profile(p,1);self.assertEqual(saved['longTerm'],self.repo.learning_profile()['longTerm']);p=copy.deepcopy(saved);p['longTerm']['sessionMinutes']=None
  with self.assertRaises(RepositoryError):self.repo.save_learning_profile(p,2)
  self.assertEqual(self.repo.list_projects(),[])
 def test_diagnostic_evidence_is_immutable_and_validated(self):
  e={'id':str(uuid4()),'at':'2026-12-14T10:00:00Z','chapter':'P16','unit':0,'trial':0,'concept':'chordPlaying','taskVersion':'actual','source':'performance','quality':'measured','score':None,'correct':None,'inputCount':4,'completed':True,'reason':'raw only','diagnosis':{'version':1,'assessed':True,'expected':4,'matched':2,'coverage':1,'accuracy':50,'errors':[{'kind':'late','count':2}],'bpm':72,'support':'standard','demoHeard':False,'completedRange':True}}
  self.repo.save_learning_evidence(e);changed=copy.deepcopy(e);changed['diagnosis']['matched']=4;self.assertEqual(self.repo.save_learning_evidence(changed)['diagnosis']['matched'],2)
  changed['id']=str(uuid4());changed['diagnosis']['matched']=5
  with self.assertRaises(RepositoryError):self.repo.save_learning_evidence(changed)

 def test_all_routes_and_history_reload_without_rewriting_old_goal(self):
  at='2026-12-14T10:00:00Z';p=self.repo.learning_profile();history=[]
  for target in ['chordAccompaniment','rhythm','melody','theory','segmentedRecording']:
   if p.get('longTerm'):history.append(p['longTerm'])
   p['longTerm']={'id':str(uuid4()),'target':target,'title':target,'createdAt':at,'sessionsPerWeek':3,'sessionMinutes':20,'weeks':4,'status':'active','stage':0,'stageStartedAt':at,'stageBaselineIds':[],'pendingStage':'none','checkpoints':[]};p['longTermHistory']=list(history);p=self.repo.save_learning_profile(p,p['revision']);self.assertEqual(self.repo.learning_profile()['longTerm']['target'],target)
  self.assertEqual(len(p['longTermHistory']),4);self.assertEqual(p['longTermHistory'][0]['target'],'chordAccompaniment');invalid=copy.deepcopy(p);invalid['longTerm']['target']=None
  with self.assertRaises(RepositoryError):self.repo.save_learning_profile(invalid,p['revision'])
 def test_workflow_facts_cannot_mark_failed_action_as_completed(self):
  e={'id':str(uuid4()),'at':'2026-12-14T10:00:00Z','chapter':'P19','unit':8,'trial':0,'concept':'segments','taskVersion':'actual','source':'recordingAction','quality':'measured','score':None,'correct':None,'inputCount':1,'completed':True,'reason':'saved new section','operation':{'action':'addSection','projectId':'p','sectionId':'B','sectionCount':2,'tracks':[],'scope':'section','outcome':'success'}}
  self.repo.save_learning_evidence(e);invalid=copy.deepcopy(e);invalid['id']=str(uuid4());invalid['operation']['outcome']='failed'
  with self.assertRaises(RepositoryError):self.repo.save_learning_evidence(invalid)
