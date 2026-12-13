"""Transactional local project repository. Revisions and idempotency commit together."""
import copy
import hashlib
import json
import math
import sqlite3
import threading
import time
from pathlib import Path
from uuid import uuid4
from jsonschema import Draft202012Validator, FormatChecker

class RepositoryError(Exception):
    def __init__(self,code,message,status=400):
        super().__init__(message); self.code=code; self.status=status

class ClosingConnection(sqlite3.Connection):
    def __exit__(self,*args):
        try:return super().__exit__(*args)
        finally:self.close()

def finite(value):
    if isinstance(value,float) and not math.isfinite(value): raise RepositoryError('INVALID_SCHEMA','数值必须有限。')
    if isinstance(value,dict):
        for item in value.values(): finite(item)
    elif isinstance(value,list):
        for item in value: finite(item)

def validate_relations(p):
    task=p.get('compositionTask')
    if task and task['sectionId'] not in p['sections']:raise RepositoryError('INVALID_REFERENCE','三轨任务段落不存在。')
    if task and task['phase']=='ready' and (task['pendingTrack'] is not None or task['waiting']!='none'):raise RepositoryError('INVALID_REFERENCE','三轨任务就绪状态不一致。')
    for sid,s in p['sections'].items():
        if sid!=s['id']: raise RepositoryError('INVALID_REFERENCE','段落ID不一致。')
        for track,versions in s['tracks'].items():
            layers={l['id']:l for l in versions['layers']}
            if len(layers)!=len(versions['layers']) or versions['baseLayerId'] not in layers or versions['selectedLayerId'] not in layers:
                raise RepositoryError('INVALID_REFERENCE','录制层引用无效。')
            for lid,layer in layers.items():
                if layer['activeTakeId'] is not None and layer['activeTakeId'] not in layer['takeIds']: raise RepositoryError('INVALID_REFERENCE','采用版本无效。')
                for tid in layer['takeIds']:
                    t=p['takes'].get(tid)
                    if not t or (t['sectionId'],t['track'],t['layerId'])!=(sid,track,lid): raise RepositoryError('INVALID_REFERENCE','录制版本归属错误。')
    for tid,t in p['takes'].items():
        s=p['sections'].get(t['sectionId'])
        if tid!=t['id'] or not s or t['captureId'] not in p['captures']: raise RepositoryError('INVALID_REFERENCE','录制版本缺少原始数据。')
        if not 0<=t['range']['start']<t['range']['end']<=s['lengthBeats']+1e-7: raise RepositoryError('INVALID_RANGE','录制范围无效。')
        for key in ['parentTakeId','derivedFromTakeId']:
            if t[key] is not None and t[key] not in p['takes']: raise RepositoryError('INVALID_REFERENCE','历史版本引用不存在。')
        ids=set()
        for e in t['events']:
            if e['id'] in ids or not 0<=e['position']<s['lengthBeats']: raise RepositoryError('INVALID_RANGE','音乐事件位置或ID无效。')
            ids.add(e['id'])
            if e['value']['kind']=='note' and e['position']+e['value']['duration']>s['lengthBeats']+1e-7: raise RepositoryError('INVALID_RANGE','音符超过段落长度。')
    seen=set()
    for item in p['arrangement']:
        if item['instanceId'] in seen or item['sectionId'] not in p['sections']: raise RepositoryError('INVALID_REFERENCE','排列引用无效。')
        seen.add(item['instanceId'])
        for track,bindings in item['pinnedTakes'].items():
            lids=set()
            for b in bindings:
                t=p['takes'].get(b['takeId'])
                if b['layerId'] in lids or not t or (t['sectionId'],t['track'],t['layerId'])!=(item['sectionId'],track,b['layerId']): raise RepositoryError('INVALID_REFERENCE','固定录制层版本无效。')
                lids.add(b['layerId'])

class Repository:
    def __init__(self,root,contracts):
        self.root=Path(root); self.root.mkdir(parents=True,exist_ok=True)
        self.path=self.root/'db.sqlite'; self.lock=threading.RLock()
        self.validator=Draft202012Validator(json.loads((Path(contracts)/'domain.schema.json').read_text(encoding='utf-8')),format_checker=FormatChecker())
        with self.connect() as db:
            db.executescript('''
            CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY, revision INTEGER NOT NULL, doc TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS history(id INTEGER PRIMARY KEY, project_id TEXT, doc TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS operations(id TEXT PRIMARY KEY, hash TEXT NOT NULL, result TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS leases(project_id TEXT PRIMARY KEY, owner TEXT NOT NULL, id TEXT NOT NULL, expires REAL NOT NULL);
            CREATE TABLE IF NOT EXISTS checkpoints(id TEXT PRIMARY KEY, owner TEXT NOT NULL, batch INTEGER NOT NULL, doc TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS lessons(id TEXT PRIMARY KEY, revision INTEGER NOT NULL, doc TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS performances(id TEXT PRIMARY KEY, revision INTEGER NOT NULL, doc TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY, status TEXT NOT NULL, doc TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS learning_profiles(id TEXT PRIMARY KEY, revision INTEGER NOT NULL, doc TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS learning_evidence(id TEXT PRIMARY KEY, doc TEXT NOT NULL);
            PRAGMA user_version=1;
            ''')
    def connect(self):
        db=sqlite3.connect(self.path,timeout=5,factory=ClosingConnection)
        db.execute('PRAGMA journal_mode=WAL'); db.execute('PRAGMA synchronous=FULL'); db.execute('PRAGMA foreign_keys=ON')
        return db
    def validate(self,kind,data):
        finite(data)
        errors=list(self.validator.iter_errors({'kind':kind,'data':data}))
        if errors:
            schema={'$defs':self.validator.schema['$defs'],'$ref':'#/$defs/'+kind}
            detail=next(Draft202012Validator(schema,format_checker=FormatChecker()).iter_errors(data),errors[0])
            raise RepositoryError('INVALID_SCHEMA','数据不符合'+kind+'契约：'+'.'.join(map(str,detail.absolute_path))+' '+detail.message[:180])
        if kind=='Project': validate_relations(data)
    def list_projects(self):
        with self.connect() as db:
            return [{'id':i,'revision':r,'title':json.loads(d)['title'],'lessonSource':json.loads(d).get('lessonSource')} for i,r,d in db.execute('SELECT id,revision,doc FROM projects ORDER BY rowid DESC')]
    def get(self,pid):
        with self.connect() as db:
            row=db.execute('SELECT doc FROM projects WHERE id=?',(pid,)).fetchone()
        if not row: raise RepositoryError('INVALID_REFERENCE','作品不存在。',404)
        return json.loads(row[0])
    def lease(self,pid,owner,takeover=False):
        self.get(pid)
        with self.lock,self.connect() as db:
            db.execute('BEGIN IMMEDIATE')
            old=db.execute('SELECT owner,id,expires FROM leases WHERE project_id=?',(pid,)).fetchone()
            if old and old[0]!=owner and old[2]>time.time() and not takeover: raise RepositoryError('LEASE_REQUIRED','作品已在其他页面编辑。',409)
            lid=old[1] if old and old[0]==owner and old[2]>time.time() else str(uuid4())
            db.execute('INSERT OR REPLACE INTO leases VALUES(?,?,?,?)',(pid,owner,lid,time.time()+30))
            return {'leaseId':lid,'expiresIn':30}
    def save(self,p,expected,owner,lease_id,command_id,create=False,undo_id=None):
        self.validate('Project',p)
        signature=hashlib.sha256(json.dumps([p,expected,create],sort_keys=True,ensure_ascii=False,allow_nan=False).encode()).hexdigest()
        with self.lock,self.connect() as db:
            db.execute('BEGIN IMMEDIATE')
            cached=db.execute('SELECT hash,result FROM operations WHERE id=?',(command_id,)).fetchone()
            if cached:
                if cached[0]!=signature: raise RepositoryError('INVALID_SCHEMA','相同操作ID不能对应不同内容。',409)
                return json.loads(cached[1])
            row=db.execute('SELECT revision,doc FROM projects WHERE id=?',(p['id'],)).fetchone()
            if create:
                if row: raise RepositoryError('REVISION_CONFLICT','作品已存在。',409)
                revision=0
            else:
                if not row: raise RepositoryError('INVALID_REFERENCE','作品不存在。',404)
                lease=db.execute('SELECT owner,id,expires FROM leases WHERE project_id=?',(p['id'],)).fetchone()
                if not lease or lease[0]!=owner or lease[1]!=lease_id or lease[2]<=time.time(): raise RepositoryError('LEASE_REQUIRED','编辑租约已失效，请重新打开作品。',409)
                if row[0]!=expected: raise RepositoryError('REVISION_CONFLICT','作品版本变化，草稿保留，请另存或重新载入。',409)
                revision=row[0]+1
                if undo_id is None: db.execute('INSERT INTO history(project_id,doc) VALUES(?,?)',(p['id'],row[1]))
                else: db.execute('DELETE FROM history WHERE id=? AND project_id=?',(undo_id,p['id']))
            result=copy.deepcopy(p); result['revision']=revision
            raw=json.dumps(result,ensure_ascii=False,allow_nan=False)
            db.execute('INSERT OR REPLACE INTO projects VALUES(?,?,?)',(p['id'],revision,raw))
            db.execute('INSERT INTO operations VALUES(?,?,?)',(command_id,signature,raw))
            return result
    def import_project(self,archive,owner,command_id):
        self.validate('ProjectArchive',archive)
        original=archive['project'];validate_relations(original)
        if not original['arrangement'] or not original['sections']:raise RepositoryError('INVALID_REFERENCE','工程没有可播放的段落。')
        resource_file=Path(__file__).resolve().parents[1]/'public/resources.json'
        known={(v['version'],v['sha256']) for v in json.loads(resource_file.read_text(encoding='utf-8')).values()}
        def check_assets(value):
            if isinstance(value,dict):
                if set(value)=={'id','version','sha256'} and (value['version'],value['sha256']) not in known:raise RepositoryError('RESOURCE_MISSING','工程音源版本与当前安装版本不匹配，原作品未改变。')
                for child in value.values():check_assets(child)
            elif isinstance(value,list):
                for child in value:check_assets(child)
        check_assets(original)
        restored=copy.deepcopy(original);restored['id']=str(uuid4());restored['revision']=0;restored['lessonSource']=None
        from datetime import datetime,timezone
        titles={p['title'] for p in self.list_projects()}
        if restored['title'] in titles:
            base=restored['title'][:85];index=1
            while True:
                candidate=base+('（导入）' if index==1 else '（导入'+str(index)+'）')
                if candidate not in titles:restored['title']=candidate;break
                index+=1
        restored['createdAt']=restored['updatedAt']=datetime.now(timezone.utc).isoformat().replace('+00:00','Z')
        if restored.get('compositionTask'):restored['compositionTask']['id']=str(uuid4())
        return self.save(restored,None,owner,None,command_id,create=True)
    def undo(self,pid,owner,lid,expected,command_id):
        with self.lock:
            with self.connect() as db:
                cached=db.execute('SELECT result FROM operations WHERE id=?',(command_id,)).fetchone()
                if cached: return json.loads(cached[0])
                row=db.execute('SELECT id,doc FROM history WHERE project_id=? ORDER BY id DESC LIMIT 1',(pid,)).fetchone()
            if not row: raise RepositoryError('NO_CONTENT','没有可撤销的编辑。')
            previous=json.loads(row[1]); previous['revision']=expected
            return self.save(previous,expected,owner,lid,command_id,undo_id=row[0])
    def checkpoint(self,capture,owner,batch):
        self.validate('RawCapture',capture)
        with self.lock,self.connect() as db:
            row=db.execute('SELECT owner,batch FROM checkpoints WHERE id=?',(capture['id'],)).fetchone()
            if row and row[0]!=owner: raise RepositoryError('LEASE_REQUIRED','检查点归属不匹配。',409)
            if row and row[1]>batch: return {'saved':False,'batch':row[1]}
            db.execute('INSERT OR REPLACE INTO checkpoints VALUES(?,?,?,?)',(capture['id'],owner,batch,json.dumps(capture,ensure_ascii=False)))
        return {'saved':True,'batch':batch}
    def save_lesson(self,lesson,expected):
        self.validate('LessonSession',lesson)
        source=lesson['source']; key='/'.join(source[k] for k in ['mode','courseId','chapterId','taskId','courseVersion'])
        if source['mode']=='performanceLesson' and not source['chapterId'].startswith('P'): raise RepositoryError('INVALID_REFERENCE','演奏章节归属不符。')
        if source['mode']=='theoryLesson' and not source['chapterId'].startswith('T'): raise RepositoryError('INVALID_REFERENCE','乐理章节归属不符。')
        with self.lock,self.connect() as db:
            row=db.execute('SELECT revision FROM lessons WHERE id=?',(key,)).fetchone(); rev=row[0] if row else 0
            if expected!=rev: raise RepositoryError('REVISION_CONFLICT','学习进度版本冲突。',409)
            result={**lesson,'revision':rev+1}; db.execute('INSERT OR REPLACE INTO lessons VALUES(?,?,?)',(key,rev+1,json.dumps(result,ensure_ascii=False)))
            return result
    def lessons(self):
        with self.connect() as db: return [json.loads(r[0]) for r in db.execute('SELECT doc FROM lessons')]

    def learning_profile(self):
        from datetime import datetime,timezone
        with self.connect() as db:
            row=db.execute("SELECT doc FROM learning_profiles WHERE id='local'").fetchone()
        return json.loads(row[0]) if row else {'schemaVersion':1,'revision':0,'goal':'start','minutes':15,'focus':None,'piece':None,'enabled':True,'plan':None,'pastPlans':[],'reviews':[],'updatedAt':datetime.now(timezone.utc).isoformat().replace('+00:00','Z')}
    def save_learning_profile(self,profile,expected):
        self.validate('LearningProfile',profile)
        goal=profile.get('longTerm')
        if goal and goal['status']=='active' and (goal['target'] is None or goal['sessionsPerWeek'] is None or goal['sessionMinutes'] is None):raise RepositoryError('INVALID_REFERENCE','请补齐长期目标的练习频率和时长。')
        if goal and goal['status']!='active' and goal['pendingStage']!='none':raise RepositoryError('INVALID_REFERENCE','非活动长期目标不能有待确认阶段。')
        plan=profile['plan']
        if plan and (plan['cursor']>len(plan['items']) or (plan['status']=='completed')!=(plan['cursor']==len(plan['items']))):
            raise RepositoryError('INVALID_REFERENCE','学习计划位置与状态不一致。')
        if type(expected) is not int or expected!=profile['revision']:raise RepositoryError('REVISION_CONFLICT','学习档案版本不一致，请重新载入。',409)
        with self.lock,self.connect() as db:
            db.execute('BEGIN IMMEDIATE');row=db.execute("SELECT revision FROM learning_profiles WHERE id='local'").fetchone();rev=row[0] if row else 0
            if rev!=expected:raise RepositoryError('REVISION_CONFLICT','学习档案在另一页面更新，请重新载入后再安排。',409)
            saved={**profile,'revision':rev+1};db.execute("INSERT OR REPLACE INTO learning_profiles VALUES('local',?,?)",(rev+1,json.dumps(saved,ensure_ascii=False)))
        return saved
    def learning_evidence(self):
        with self.connect() as db:return [json.loads(r[0]) for r in db.execute('SELECT doc FROM learning_evidence ORDER BY rowid DESC LIMIT 2000')][::-1]
    def save_learning_evidence(self,event):
        self.validate('LearningEvidence',event)
        operation=event.get('operation')
        if operation and ((operation['outcome']=='failed' and (event['completed'] or event['inputCount']>0)) or (operation['outcome']=='success' and (not event['completed'] or event['inputCount']<1))):raise RepositoryError('INVALID_REFERENCE','操作证据状态与实际完成标记不一致。')
        diagnosis=event.get('diagnosis')
        if diagnosis and (diagnosis['matched']>diagnosis['expected'] or diagnosis['assessed'] and (diagnosis['accuracy'] is None or diagnosis['expected']==0)):raise RepositoryError('INVALID_REFERENCE','实操诊断的目标数和匹配数不一致。')
        with self.lock,self.connect() as db:
            db.execute('INSERT OR IGNORE INTO learning_evidence VALUES(?,?)',(event['id'],json.dumps(event,ensure_ascii=False)))
            existing=db.execute('SELECT doc FROM learning_evidence WHERE id=?',(event['id'],)).fetchone()
        return json.loads(existing[0])
