"""Verify the publishable worktree without printing any credential value."""
from pathlib import Path
import hashlib,json,re,subprocess,sys,zipfile,os
ROOT=Path(__file__).resolve().parents[1]
SKIP={'.git','node_modules','.venv','__pycache__'}
DENY={'runtime','.local','.env','library','temp','obj','logs','usersettings','video_deps','recognition','savedworks'}
PATTERNS=[re.compile(rb'\bsk-[A-Za-z0-9_-]{20,}'),re.compile(rb'\bgh[pousr]_[A-Za-z0-9_]{25,}'),re.compile(rb'\bgithub_pat_[A-Za-z0-9_]{25,}'),re.compile(rb'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----')]
errors=[];files=[]
def candidates():
 for base,dirs,names in os.walk(ROOT,followlinks=False):
  dirs[:]=sorted(d for d in dirs if d not in SKIP)
  for name in sorted(names):yield Path(base)/name
for p in candidates():
 if p.is_symlink():errors.append(str(p.relative_to(ROOT))+': symlink is not a distribution file');continue
 if not p.is_file():continue
 rel=p.relative_to(ROOT);low=[x.lower() for x in rel.parts]
 if any(x in DENY for x in low[:-1]) or p.name=='.env' or p.suffix.lower() in {'.sqlite','.db','.key','.pem','.pyc','.log','.pid'} or ('tests' in low and 'tmp' in low):errors.append(str(rel)+': private/generated path')
 if p.name in {'public-files.sha256.json'}:continue
 size=p.stat().st_size
 if size>100*1024*1024:
  attr=subprocess.check_output(['git','check-attr','filter','--',str(rel)],cwd=ROOT,text=True)
  if 'lfs' not in attr:errors.append(str(rel)+': large file missing LFS')
  with p.open('rb') as f:sha=hashlib.file_digest(f,'sha256').hexdigest()
 else:
  raw=p.read_bytes();sha=hashlib.sha256(raw).hexdigest()
  if any(pat.search(raw) for pat in PATTERNS):errors.append(str(rel)+': token/private-key pattern')
  if p.suffix.lower() in {'.docx','.pptx','.xlsx'}:
   with zipfile.ZipFile(p) as z:
    for n in z.namelist():
     if n.endswith('.xml') and any(pat.search(z.read(n)) for pat in PATTERNS):errors.append(str(rel)+': token pattern in office XML')
 files.append({'path':rel.as_posix(),'bytes':size,'sha256':sha})
if '--write-manifest' in sys.argv:
 (ROOT/'public-files.sha256.json').write_text(json.dumps({'repository':'MoriyaMayona/MuseStart','date':'2026-12-13','scope':'public source snapshots, hardware, documentation and LFS working file','files':files},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
else:
 expected=json.loads((ROOT/'public-files.sha256.json').read_text(encoding='utf-8'))['files'];by={f['path']:f for f in files}
 for f in expected:
  if by.get(f['path'])!=f:errors.append(f['path']+': manifest mismatch')
 if len(expected)!=len(files):errors.append('manifest file count mismatch')
print(json.dumps({'passed':not errors,'files':len(files),'errors':errors[:30],'credentialValuesPrinted':False},ensure_ascii=False))
sys.exit(bool(errors))
