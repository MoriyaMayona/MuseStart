import urllib.request,json,time
from pathlib import Path
root=Path(__file__).resolve().parent
start=json.loads((root/'mega-calibration-start.json').read_text())
req=urllib.request.Request('http://127.0.0.1:8766/api/hardware/events',headers={'Last-Event-ID':str(start['revision'])})
end=time.time()+240
with (root/'mega-calibration.jsonl').open('w',encoding='utf-8',buffering=1) as out:
 with urllib.request.urlopen(req,timeout=260) as r:
  for line in r:
   if line.startswith(b'data:'):
    e=json.loads(line[5:])
    if e.get('source')=='COM5':
     out.write(json.dumps(e)+'\n')
     print(e.get('type'),e.get('key'),flush=True)
   if time.time()>end:break
