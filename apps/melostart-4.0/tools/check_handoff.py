"""Validate a public handoff, then start its unpacked app with a fresh runtime."""
from pathlib import Path
import argparse,hashlib,json,re,socket,subprocess,sys,tempfile,time,urllib.request,zipfile

ROOT=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--archive',required=True);p.add_argument('--report');args=p.parse_args()
archive=Path(args.archive).resolve();temp_root=ROOT/'tests/tmp';temp_root.mkdir(parents=True,exist_ok=True)
result={'passed':False,'archive':archive.name,'sha256':hashlib.sha256(archive.read_bytes()).hexdigest()}
with tempfile.TemporaryDirectory(prefix='handoff-check-',dir=temp_root) as temp:
    target=Path(temp).resolve()
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None,'CRC mismatch'
        for name in z.namelist():
            dest=(target/name).resolve()
            assert dest.is_relative_to(target),'Unsafe archive path'
            parts=Path(name).parts
            assert not any(x in {'runtime','.local','node_modules','.git'} for x in parts),'Private/dependency path'
            assert Path(name).suffix not in {'.db','.sqlite','.sqlite3','.pem','.key'},'Private file'
        z.extractall(target)
    roots=list(target.iterdir());assert len(roots)==1 and roots[0].is_dir()
    app=roots[0]
    manifest=json.loads((app/'文件清单_SHA256.json').read_text(encoding='utf-8'))
    for rel,expected in manifest['files'].items():
        raw=(app/rel).read_bytes()
        assert len(raw)==expected['bytes'] and hashlib.sha256(raw).hexdigest()==expected['sha256'],rel
    subprocess.run([sys.executable,'tools/manifest.py','--verify'],cwd=app,check=True,capture_output=True)
    with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
    with (target/'coldstart.txt').open('w',encoding='utf-8') as log:
        proc=subprocess.Popen([sys.executable,'launch.py','--port',str(port),'--runtime',str(target/'fresh-runtime')],cwd=app,stdout=log,stderr=log,stdin=subprocess.DEVNULL,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        try:
            status=None
            for _ in range(80):
                try:
                    status=json.load(urllib.request.urlopen(f'http://127.0.0.1:{port}/api/status',timeout=1))
                    if status.get('ready'):break
                except Exception:pass
                if proc.poll() is not None:raise RuntimeError('Unpacked service exited during cold start')
                time.sleep(.25)
            assert status and status['apiRevision']=='4.0.0' and status['ready']
            assert not status['configured'] and not status['textConfigured'],'Fresh package must have no private AI configuration'
            with urllib.request.urlopen(f'http://127.0.0.1:{port}/') as res:html=res.read().decode()
            assert 'MeloStart 4.0' in html
            asset=re.search(r'src="([^"]+\.js)"',html).group(1)
            with urllib.request.urlopen(f'http://127.0.0.1:{port}'+asset) as res:assert res.status==200
            result.update(passed=True,files=len(manifest['files'])+1,crc=True,hashes=True,manifestTool=True,freshRuntime=True,ready=True,mainJsServed=True,privateConfigIncluded=False,microphoneUsed=False)
        finally:
            proc.terminate();proc.wait(timeout=10)
if args.report:Path(args.report).write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(result,ensure_ascii=False))
