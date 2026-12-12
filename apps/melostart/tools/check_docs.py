"""Check current documentation links and 3.8 version metadata; no app or hardware claims."""
from pathlib import Path
import json,re,sys
from urllib.parse import unquote
ROOT=Path(__file__).resolve().parents[1]
errors=[];files=list((ROOT/'docs').rglob('*.md'))+[ROOT/'README.md'];checked=0
for file in files:
    text=file.read_text(encoding='utf-8')
    for match in re.finditer(r'!?\[[^\]]*\]\(([^\n)]+)\)',text):
        target=match.group(1).strip().strip('<>')
        if re.match(r'^(https?:|mailto:|data:|#)',target):continue
        target=unquote(target.split('#',1)[0])
        if not target:continue
        checked+=1
        if not (file.parent/target).exists():errors.append(f'{file.relative_to(ROOT)} -> {target}')
    if not text.strip():errors.append(f'Empty document: {file.relative_to(ROOT)}')
package=json.loads((ROOT/'package.json').read_text(encoding='utf-8'))
lock=json.loads((ROOT/'package-lock.json').read_text(encoding='utf-8'))
if package['version']!='3.8.0' or lock['version']!='3.8.0' or lock['packages']['']['version']!='3.8.0':errors.append('Version metadata mismatch')
for action in ['启动','停止']:
    if not (ROOT/f'{action}乐启MeloStart3.8.bat').exists():errors.append('Missing 3.8 launcher')
if 'MeloStart 3.8' not in (ROOT/'index.html').read_text(encoding='utf-8'):errors.append('Wrong HTML title')
if "'apiRevision':'3.8.0'" not in (ROOT/'server/app.py').read_text(encoding='utf-8'):errors.append('Wrong API version')
cleanup=json.loads((ROOT/'tests/evidence/version-3.8/docs-cleanup.json').read_text(encoding='utf-8'))
for entry in cleanup['mergedAndRemoved']:
    if (ROOT/'docs'/entry['source']).exists():errors.append('Obsolete file remains: '+entry['source'])
for entry in cleanup['movedOrUpdated']:
    if not (ROOT/'docs'/entry['destination']).exists():errors.append('Retained file missing: '+entry['destination'])
print(json.dumps({'markdownFiles':len(files),'localLinksChecked':checked,'errors':errors},ensure_ascii=False,indent=2))
sys.exit(bool(errors))
