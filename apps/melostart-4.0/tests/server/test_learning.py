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
