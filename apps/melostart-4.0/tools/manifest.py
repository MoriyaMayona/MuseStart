"""Build or verify the 4.0 static-file manifest, excluding runtime and dependencies."""
from pathlib import Path
import os, json, hashlib, sys
ROOT=Path(__file__).resolve().parents[1]
MANIFEST=ROOT/'文件清单_SHA256.json'
EXCLUDED_DIRS={'node_modules','runtime','.git','.codex','.agents','__pycache__','.pytest_cache','.npm-cache'}
EXCLUDED_FILES={'文件清单_SHA256.json','tests/evidence/version-4.0/manifest-verification.json'}
def current_files():
    for base, dirs, names in os.walk(ROOT, followlinks=False):
        here=Path(base)
        dirs[:]=sorted(d for d in dirs if d not in EXCLUDED_DIRS and (here/d).relative_to(ROOT).as_posix()!='tests/tmp')
        for name in sorted(names):
            path=here/name; rel=path.relative_to(ROOT).as_posix()
            if rel in EXCLUDED_FILES or path.suffix in {'.pyc','.pyo'}:continue
            yield path,rel

def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
if '--verify' not in sys.argv:
    entries=[{'path':rel,'bytes':path.stat().st_size,'sha256':digest(path)} for path,rel in current_files()]
    MANIFEST.write_text(json.dumps({'product':'乐启 MeloStart','version':'4.0.0','releaseDate':'2026-12-13','excludedDirectories':sorted(EXCLUDED_DIRS)+['tests/tmp'],'excludedFiles':sorted(EXCLUDED_FILES),'files':entries},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
data=json.loads(MANIFEST.read_text(encoding='utf-8'));errors=[]
listed=data['files'] if isinstance(data['files'],dict) else {entry['path']:entry for entry in data['files']}
actual={rel:path for path,rel in current_files()}
for rel,entry in listed.items():
    path=actual.get(rel)
    if path is None:errors.append('missing: '+rel)
    elif path.stat().st_size!=entry['bytes'] or digest(path)!=entry['sha256']:errors.append('changed: '+rel)
for rel in sorted(set(actual)-set(listed)):errors.append('unlisted: '+rel)
result={'version':data['version'],'fileCount':len(listed),'errors':errors,'passed':not errors}
print(json.dumps(result,ensure_ascii=False,indent=2));sys.exit(bool(errors))
