from pathlib import Path
import tempfile,subprocess,sys,socket,time,json,urllib.request,os,signal
root=Path(__file__).resolve().parents[1]
with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
with tempfile.TemporaryDirectory(prefix='melo-supervisor-') as tmp:
 r=Path(tmp);p=subprocess.Popen([sys.executable,str(root/'service_runner.py'),'--port',str(port),'--runtime',tmp,'--no-open'],cwd=root,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 def wait_ready(old=None):
  end=time.monotonic()+12
  while time.monotonic()<end:
   try:
    ids=json.loads((r/'service-process.json').read_text())
    with urllib.request.urlopen(f'http://127.0.0.1:{port}/api/status',timeout=1) as res:status=json.load(res)
    if old is None or ids['service']!=old:return ids,status
   except Exception:pass
   time.sleep(.2)
  raise AssertionError('Supervisor did not start/restart service')
 try:
  first,a=wait_ready();os.kill(first['service'],signal.SIGTERM);second,b=wait_ready(first['service']);assert a['token']!=b['token'];assert second['supervisor']==first['supervisor'];print('PASS isolated unexpected-exit restart and token rotation')
 finally:
  (r/'STOP_SERVICE').write_text('stop')
  try:p.wait(timeout=6)
  except subprocess.TimeoutExpired:p.terminate();p.wait()
