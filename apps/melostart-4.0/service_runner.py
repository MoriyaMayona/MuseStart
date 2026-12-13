"""Local service supervisor; logs exits and recovers unexpected termination."""
from pathlib import Path
import subprocess,sys,time,json,urllib.request,webbrowser,os,argparse
ROOT=Path(__file__).resolve().parent
parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,default=8793);parser.add_argument('--runtime');parser.add_argument('--no-open',action='store_true');args=parser.parse_args();port=args.port
runtime=Path(args.runtime).resolve() if args.runtime else ROOT/'runtime';runtime.mkdir(parents=True,exist_ok=True)
def status():
 try:
  with urllib.request.urlopen(f'http://127.0.0.1:{port}/api/status',timeout=2) as r:return json.load(r)
 except Exception:return None
existing=status()
if existing:
 if existing.get('apiRevision')!='4.0.0':
  message='端口 '+str(port)+' 已由其他版本占用。请先停止旧版本，再启动乐启 MeloStart 4.0。当前不会自动打开旧版页面。'
  if not args.no_open:
   import ctypes
   ctypes.windll.user32.MessageBoxW(None,message,'乐启 MeloStart 4.0',0x30)
  print(message,flush=True)
  sys.exit(2)
 if not args.no_open:webbrowser.open(f'http://127.0.0.1:{port}/')
 sys.exit(0)
# Atomic guard prevents duplicate supervisors racing to restart the same service.
import msvcrt
with (runtime/'service-runner.lock').open('a+b') as lock:
 lock.seek(0);lock.write(b'0');lock.flush();lock.seek(0)
 try:msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
 except OSError:sys.exit(0)
 with (runtime/'service-supervisor.log').open('a',encoding='utf-8',buffering=1) as log:
  failures=[];first=True
  while True:
   if (runtime/'STOP_SERVICE').exists():break
   if status():break
   log.write(time.strftime('%Y-%m-%d %H:%M:%S')+' starting service\n')
   command=[sys.executable,'-u','launch.py','--port',str(port),'--runtime',str(runtime)]
   if first and not args.no_open:command.append('--open')
   process=subprocess.Popen(command,cwd=ROOT,stdin=subprocess.DEVNULL,stdout=log,stderr=log,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0));first=False
   (runtime/'service-process.json').write_text(json.dumps({'supervisor':os.getpid(),'service':process.pid}),encoding='utf-8')
   while process.poll() is None:
    if (runtime/'STOP_SERVICE').exists():process.terminate();process.wait();break
    time.sleep(1)
   log.write(time.strftime('%Y-%m-%d %H:%M:%S')+' service exit='+str(process.returncode)+'\n')
   if (runtime/'STOP_SERVICE').exists():break
   failures=[t for t in failures if time.monotonic()-t<60]+[time.monotonic()]
   if len(failures)>=5:log.write('Stopped: five exits within one minute. Check the error above.\n');break
   time.sleep(2)
