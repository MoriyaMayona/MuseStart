"""Build a credential-free 4.0 handoff; CRC and SHA checks use standard library only."""
from pathlib import Path
import argparse,hashlib,json,re,zipfile,shutil
ROOT=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--output');p.add_argument('--public-dir');args=p.parse_args()
if not args.output and not args.public_dir:p.error('Provide --output or --public-dir')
out=Path(args.output).resolve() if args.output else None
if out and out.exists():raise SystemExit('Output already exists; choose another filename')
excluded_dirs={'node_modules','runtime','__pycache__','.git','.pytest_cache','.local','.npm-cache'}
def include(file):
    rel=file.relative_to(ROOT);parts=rel.parts
    if any(x in excluded_dirs for x in parts):return False
    if parts[:2]==('tests','tmp'):return False
    if parts[:2]==('tests','evidence') and (len(parts)<3 or parts[2]!='version-4.0'):return False
    if file.name=='文件清单_SHA256.json':return False
    if file.name.startswith('.env') or file.suffix.lower() in {'.sqlite','.sqlite3','.db','.log','.pyc','.pyo','.pem','.key','.zip'}:return False
    if file.name.endswith(('-wal','-shm','.zip.sha256')):return False
    return True
files=[]
def visit(directory):
    for item in sorted(directory.iterdir()):
        if item.is_symlink() or item.name in excluded_dirs:continue
        if item.is_dir():
            if item.relative_to(ROOT).parts==('tests','tmp'):continue
            visit(item)
        elif include(item):files.append(item)
visit(ROOT)
records={};secret_patterns=[re.compile(rb'\bsk-[A-Za-z0-9_-]{20,}'),re.compile(rb'"(?:apiKey|deepseekApiKey|accessToken|access_token)"\s*:\s*"[A-Za-z0-9_./+-]{20,}"'),re.compile(rb'\b(?:gh[pousr]_|github_pat_)[A-Za-z0-9_]{25,}'),re.compile(rb'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----')]
# Compare against configured private values without logging or copying them.
known=set()
def values(data):
    if isinstance(data,dict):
        for key,value in data.items():
            if isinstance(value,str) and len(value)>=16 and re.search(r'key|token|secret|password',key,re.I):known.add(value.encode())
            else:values(value)
    elif isinstance(data,list):
        for value in data:values(value)
for config in (ROOT/'runtime/.local').glob('*.json'):
    try:values(json.loads(config.read_text(encoding='utf-8-sig')))
    except (ValueError,OSError):raise SystemExit('Cannot inspect local configuration for credential exclusion')
for file in files:
    data=file.read_bytes();rel=file.relative_to(ROOT).as_posix()
    if any(value in data for value in known):raise SystemExit('Configured private credential found in '+rel+'; not distributed')
    if file.suffix.lower() in {'.json','.py','.ts','.mjs','.js','.md','.html','.txt','.vbs','.bat'}:
        if any(pattern.search(data) for pattern in secret_patterns):raise SystemExit('Possible credential in '+rel+'; not packaged')
    records[rel]={'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()}
manifest={'version':'4.0.0','date':'2026-12-13','scope':'public-distribution','excluded':['runtime','node_modules','credentials','personal works','tests/tmp','historical raw test evidence','caches','manifest itself'],'files':records}
manifest_bytes=(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n').encode('utf-8');prefix=ROOT.name+'/'
if args.public_dir:
    dest=Path(args.public_dir).resolve()
    if dest.name!='melostart-4.0' or dest.parent.name!='apps' or not (dest.parent.parent/'.git').exists():raise SystemExit('Public destination must be apps/melostart-4.0 in a Git checkout')
    dest.mkdir(parents=True,exist_ok=True)
    if dest==ROOT or ROOT in dest.parents or dest in ROOT.parents:raise SystemExit('Destination overlaps private source')
    wanted=set(records)|{'文件清单_SHA256.json'}
    for old in sorted(dest.rglob('*'),reverse=True):
        if old.is_symlink():raise SystemExit('Refuse symlink in public destination')
        if not old.resolve().is_relative_to(dest):raise SystemExit('Destination escapes expected directory')
        if old.is_file() and old.relative_to(dest).as_posix() not in wanted:old.unlink()
        elif old.is_dir() and not any(old.iterdir()):old.rmdir()
    for file in files:
        target=dest/file.relative_to(ROOT);target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(file,target)
    (dest/'文件清单_SHA256.json').write_bytes(manifest_bytes)
    for rel,expected in records.items():
        data=(dest/rel).read_bytes()
        if hashlib.sha256(data).hexdigest()!=expected['sha256']:raise SystemExit('Public mirror mismatch: '+rel)
    print(json.dumps({'publicMirror':str(dest),'files':len(records)+1,'fileHashes':'passed','knownCredentialScan':'passed','runtimeIncluded':False},ensure_ascii=False))
if out is None:raise SystemExit(0)
out.parent.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(out,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as archive:
    for file in files:archive.write(file,prefix+file.relative_to(ROOT).as_posix())
    archive.writestr(prefix+'文件清单_SHA256.json',manifest_bytes)
with zipfile.ZipFile(out) as archive:
    bad=archive.testzip()
    if bad:raise SystemExit('CRC mismatch: '+bad)
    for name in archive.namelist():
        if not name.startswith(prefix) or '..' in Path(name).parts:raise SystemExit('Unsafe archive path')
    packed=json.loads(archive.read(prefix+'文件清单_SHA256.json'))
    for rel,expected in packed['files'].items():
        data=archive.read(prefix+rel)
        if len(data)!=expected['bytes'] or hashlib.sha256(data).hexdigest()!=expected['sha256']:raise SystemExit('Hash mismatch: '+rel)
    if len(archive.namelist())!=len(records)+1:raise SystemExit('Unexpected archive entry')
sha=hashlib.sha256(out.read_bytes()).hexdigest();Path(str(out)+'.sha256').write_text(sha+'  '+out.name+'\n',encoding='utf-8')
print(json.dumps({'file':out.name,'files':len(records)+1,'bytes':out.stat().st_size,'sha256':sha,'crc':'passed','fileHashes':'passed','credentialPatternScan':'passed','runtimeIncluded':False,'dependenciesIncluded':False},ensure_ascii=False,indent=2))
