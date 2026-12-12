from pathlib import Path
import json
secret=json.loads(Path('DianPai/.local/deepseek.json').read_text(encoding='utf-8-sig'))['apiKey'].encode()
bad=[]
for p in Path('DianPai/Build').rglob('*'):
 if p.is_file():
  try:
   if secret in p.read_bytes():bad.append(str(p))
  except OSError:pass
print('packaged credential scan:', 'PASS' if not bad else bad)
