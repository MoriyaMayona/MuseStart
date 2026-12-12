import copy,json,sys,tempfile,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'server'))
from repository import Repository,RepositoryError

class RepositoryTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.repo=Repository(self.temp.name,ROOT/'contracts')
        self.p=json.loads((ROOT/'contracts/examples/project.json').read_text(encoding='utf-8'))['data']
        self.p=self.repo.save(self.p,None,'owner',None,'create',create=True)
        self.lease=self.repo.lease(self.p['id'],'owner')['leaseId']
    def tearDown(self):self.temp.cleanup()
    def save(self,p,rev,op):return self.repo.save(p,rev,'owner',self.lease,op)
    def test_archive_import_preserves_tracks_and_never_overwrites(self):
        resources=json.loads((ROOT/'public/resources.json').read_text(encoding='utf-8'));asset=resources['acoustic_grand_piano']
        def refs(value):
            if isinstance(value,dict):
                if set(value)=={'id','version','sha256'}:return copy.deepcopy(asset)
                return {k:refs(v) for k,v in value.items()}
            if isinstance(value,list):return [refs(v) for v in value]
            return value
        original=refs(self.p);archive={'format':'melostart-project','formatVersion':1,'project':original}
        imported=self.repo.import_project(archive,'owner','import-1');self.assertNotEqual(imported['id'],self.p['id']);self.assertEqual(imported['takes'],original['takes']);self.assertEqual(self.repo.get(self.p['id']),self.p)
        self.assertEqual(self.repo.get(imported['id'])['title'],imported['title'])
        with self.assertRaises(RepositoryError):self.repo.import_project({'format':'wrong','formatVersion':1,'project':original},'owner','bad-import')
        unavailable=copy.deepcopy(archive);unavailable['project']['assets'][0]['sha256']='f'*64
        with self.assertRaises(RepositoryError):self.repo.import_project(unavailable,'owner','missing-resource')
    def test_composition_task_is_atomic_and_validates_section(self):
        p=copy.deepcopy(self.p);p['compositionTask']={'id':'task-1','sectionId':next(iter(p['sections'])),'phase':'active','pendingTrack':'melody','waiting':'none'}
        saved=self.save(p,0,'task-start');self.assertEqual(self.repo.get(p['id'])['compositionTask'],p['compositionTask'])
        bad=copy.deepcopy(saved);bad['compositionTask']['sectionId']='missing'
        with self.assertRaises(RepositoryError):self.save(bad,1,'bad-task')
        self.assertEqual(self.repo.get(p['id'])['revision'],1)
    def test_revision_idempotency_and_reopen(self):
        p=copy.deepcopy(self.p);p['title']='one'
        result=self.save(p,0,'change');self.assertEqual(result['revision'],1)
        self.assertEqual(self.save(p,0,'change'),result)
        reopened=Repository(self.temp.name,ROOT/'contracts');self.assertEqual(reopened.get(p['id'])['title'],'one')
    def test_conflict_does_not_overwrite(self):
        p=copy.deepcopy(self.p);p['title']='one';self.save(p,0,'change')
        p['title']='bad'
        with self.assertRaises(RepositoryError):self.save(p,0,'conflict')
        self.assertEqual(self.repo.get(p['id'])['title'],'one')
    def test_unknown_take_is_rejected(self):
        p=copy.deepcopy(self.p);p['sections']['section-A']['tracks']['melody']['layers'][0]['activeTakeId']='missing'
        with self.assertRaises(RepositoryError):self.save(p,0,'invalid')
        self.assertEqual(self.repo.get(p['id']),self.p)
    def test_undo_twice_restores_two_versions(self):
        p=copy.deepcopy(self.p);p['title']='one';p=self.save(p,0,'one');p['title']='two';p=self.save(p,1,'two')
        p=self.repo.undo(p['id'],'owner',self.lease,2,'undo-one');self.assertEqual(p['title'],'one')
        self.assertEqual(self.repo.undo(p['id'],'owner',self.lease,2,'undo-one'),p)
        p=self.repo.undo(p['id'],'owner',self.lease,3,'undo-two');self.assertEqual(p['title'],self.p['title'])
    def test_lease_blocks_other_writer(self):
        with self.assertRaises(RepositoryError):self.repo.lease(self.p['id'],'other')
        self.repo.lease(self.p['id'],'other',True)
        with self.assertRaises(RepositoryError):self.save(self.p,0,'stale-lease')
    def test_checkpoint_keeps_early_note(self):
        c=self.p['captures']['capture-1'];self.repo.checkpoint(c,'owner',1)
        with self.repo.connect() as db:raw=json.loads(db.execute('SELECT doc FROM checkpoints').fetchone()[0])
        self.assertEqual(raw['events'][0]['relativeSeconds'],-.03)
    def test_invalid_json_numbers_rejected(self):
        p=copy.deepcopy(self.p);p['sections']['section-A']['settings']['bpm']=float('nan')
        with self.assertRaises(RepositoryError):self.save(p,0,'nan')
    def test_same_command_cannot_change_payload(self):
        p=copy.deepcopy(self.p);p['title']='one';self.save(p,0,'same');p['title']='two'
        with self.assertRaises(RepositoryError):self.save(p,0,'same')

if __name__=='__main__':unittest.main()
