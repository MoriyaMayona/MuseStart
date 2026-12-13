"""Explicit local-version migration. No credentials printed or written outside private runtime."""
from pathlib import Path
import argparse,sqlite3,shutil,json,sys,hashlib
p=argparse.ArgumentParser();p.add_argument('--source',required=True);args=p.parse_args()
root=Path(__file__).resolve().parents[1];source=Path(args.source).resolve();target=root/'runtime'
assert source.name=='runtime' and source.parent.name=='乐启MeloStart3.8'
assert root.name=='乐启MeloStart4.0' and source.parent.parent==root.parent
assert not (target/'db.sqlite').exists(),'Destination database already exists'
target.mkdir(exist_ok=True);backup=target/'backups/migration-3.8-to-4.0-20261213';backup.mkdir(parents=True,exist_ok=False)
with sqlite3.connect((source/'db.sqlite').as_uri()+'?mode=ro',uri=True) as src,sqlite3.connect(backup/'source-db.sqlite') as snap:src.backup(snap)
with sqlite3.connect(backup/'source-db.sqlite') as snap,sqlite3.connect(target/'db.sqlite') as dst:snap.backup(dst)
for relative in ['.local/doubao.json','.env']:
 f=source/relative
 if f.exists():
  for parent in [target,backup]:
   out=parent/relative;out.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(f,out)
def rows(db,table):return sorted(db.execute('SELECT * FROM "'+table+'"').fetchall(),key=repr)
with sqlite3.connect(backup/'source-db.sqlite') as old,sqlite3.connect(target/'db.sqlite') as new:
 tables=[r[0] for r in old.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")]
 before={t:len(rows(old,t)) for t in tables};identical=all(rows(old,t)==rows(new,t) for t in tables)
 assert identical
 leases=new.execute('SELECT COUNT(*) FROM leases').fetchone()[0];new.execute('DELETE FROM leases');new.commit()
 assert all(rows(old,t)==rows(new,t) for t in tables if t!='leases')
 assert new.execute('PRAGMA integrity_check').fetchone()[0]=='ok'
 projects=[json.loads(r[0]) for r in new.execute('SELECT doc FROM projects')]
sys.path.insert(0,str(root/'server'));from repository import Repository
from studio_config import ConfigStore
repo=Repository(target,root/'contracts')
for doc in projects:repo.validate('Project',doc)
assert ConfigStore(source).load()==ConfigStore(target).load()
result={'version':'4.0.0','date':'2026-12-13','source':'3.8/runtime','target':'4.0/runtime','counts':before,'personalProjects':sum(not d.get('lessonSource') for d in projects),'projectAndPersistentRowsIdentical':True,'projectsValidated':len(projects),'integrity':'ok','staleDestinationLeasesCleared':leases,'effectiveConfigurationIdentical':True,'privateBackup':'runtime/backups/migration-3.8-to-4.0-20261213','originalDatabaseRetained':True,'credentialsInEvidence':False}
(target/'migration-result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
(root/'tests/evidence/version-4.0/migration-verification.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(result,ensure_ascii=True))
