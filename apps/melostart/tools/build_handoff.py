"""Build a credential-free 3.8 handoff; CRC and SHA checks use standard library only."""
from pathlib import Path
import argparse,hashlib,json,re,zipfile
ROOT=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--output',required=True);args=p.parse_args();out=Path(args.output).resolve()
if out.exists():raise SystemExit('Output already exists; choose another filename')
excluded_dirs={'node_modules','runtime','__pycache__','.git','.pytest_cache','.local'}
def include(file):
    rel=file.relative_to(ROOT);parts=rel.parts
    if any(x in excluded_dirs for x in parts):return False
    if parts[:2]==('tests','tmp'):return False
    if parts[:2]==('tests','evidence') and (len(parts)<3 or parts[2]!='version-3.8'):return False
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
records={};secret_patterns=[re.compile(rb'\bsk-[A-Za-z0-9_-]{20,}'),re.compile(rb'"(?:apiKey|deepseekApiKey|accessToken|access_token)"\s*:\s*"[A-Za-z0-9_./+-]{20,}"')]
for file in files:
    data=file.read_bytes();rel=file.relative_to(ROOT).as_posix()
    if file.suffix.lower() in {'.json','.py','.ts','.mjs','.js','.md','.html','.txt','.vbs','.bat'}:
        if any(pattern.search(data) for pattern in secret_patterns):raise SystemExit('Possible credential in '+rel+'; not packaged')
    records[rel]={'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()}
manifest={'version':'3.8.0','date':'2026-12-13','scope':'handoff-zip','excluded':['runtime','node_modules','credentials','personal works','tests/tmp','historical raw test evidence','caches','manifest itself'],'files':records}
manifest_bytes=(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n').encode('utf-8');prefix=ROOT.name+'/'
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
