"""Local-only MeloStart service: static release, SQLite, optional existing voice bridge."""
import argparse
import os
import json
import mimetypes
import secrets
import sys
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, unquote
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(Path(__file__).parent/'vendor'))
from repository import Repository, RepositoryError
from studio_config import ConfigStore, ServiceFault
from text_chat import ChatBridge
from guide_speech import GuideSpeech
from local_commands import LocalCommands
from studio_tools import TOOLS as ASSISTANT_TOOLS

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def respond(self,status,value):
        raw=json.dumps(value,ensure_ascii=False,allow_nan=False).encode()
        try:
            self.send_response(status);self.send_header('Content-Type','application/json; charset=utf-8');self.send_header('Cache-Control','no-store')
            self.send_header('Content-Length',str(len(raw)));self.end_headers();self.wfile.write(raw)
        except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError):pass
    def check(self,write=False):
        host=self.headers.get('Host','');origin=self.headers.get('Origin')
        if host not in (f'127.0.0.1:{self.server.server_port}',f'localhost:{self.server.server_port}'): raise RepositoryError('HOST','仅接受本机地址。',403)
        if origin and origin!=f'http://{host}':raise RepositoryError('ORIGIN','仅接受同源请求。',403)
        if write and not secrets.compare_digest(self.headers.get('X-Studio-Token',''),self.server.token):raise RepositoryError('TOKEN','请刷新页面重新获取本机令牌。',403)
    def do_GET(self):
        try:
            self.check();path=urlsplit(self.path).path;repo=self.server.repo
            if path in ('/api/status','/api/config'):
                return self.respond(200,{**self.server.store.status(),'service':'melostart','ready':True,'apiRevision':'4.0.0','servicePid':os.getpid(),'assistantTools':[t['name'] for t in ASSISTANT_TOOLS],'token':self.server.token,
                    'wsPort':self.server.voice.ws_port if self.server.voice else None,'storageRoot':str(repo.root),'url':f'http://127.0.0.1:{self.server.server_port}/'})
            if path=='/api/v3/projects':return self.respond(200,repo.list_projects())
            if path.startswith('/api/v3/projects/'):
                return self.respond(200,repo.get(path.rsplit('/',1)[-1]))
            if path=='/api/v3/learning/profile':return self.respond(200,repo.learning_profile())
            if path=='/api/v3/learning/evidence':return self.respond(200,repo.learning_evidence())
            if path=='/api/v3/lessons/progress':return self.respond(200,repo.lessons())
            if path=='/api/v3/recovery':
                with repo.connect() as db:result=[json.loads(r[0]) for r in db.execute('SELECT doc FROM checkpoints')]
                return self.respond(200,result)
            if path.startswith('/api/'):raise RepositoryError('NOT_SUPPORTED','接口不存在。',404)
            public=ROOT/'dist';rel='index.html' if path=='/' else unquote(path).lstrip('/')
            p=(public/rel).resolve()
            if not p.is_relative_to(public.resolve()) or not p.is_file():raise RepositoryError('NOT_FOUND','请先运行 npm run build。',404)
            raw=p.read_bytes();self.send_response(200);self.send_header('Content-Type',mimetypes.guess_type(p)[0] or 'application/octet-stream')
            self.send_header('Content-Length',str(len(raw)));self.send_header('X-Content-Type-Options','nosniff');self.send_header('Cache-Control','no-cache');self.end_headers();self.wfile.write(raw)
        except (RepositoryError,ServiceFault) as e:self.respond(e.status,{'error':{'code':e.code,'message':str(e)}})
    def do_POST(self):
        try:
            self.check(True);size=int(self.headers.get('Content-Length','0'))
            if not 0<size<=32*1024*1024:raise RepositoryError('LIMIT_EXCEEDED','请求超过限制。',413)
            body=json.loads(self.rfile.read(size),parse_constant=lambda _:(_ for _ in ()).throw(ValueError('Non finite')))
            if not isinstance(body,dict):raise ValueError('object required')
            path=urlsplit(self.path).path;repo=self.server.repo
            if path=='/api/v3/learning/profile':return self.respond(200,repo.save_learning_profile(body['profile'],body['expectedRevision']))
            if path=='/api/v3/learning/evidence':return self.respond(200,repo.save_learning_evidence(body['event']))
            if path=='/api/v3/projects/import':return self.respond(200,repo.import_project(body['archive'],body['owner'],body['commandId']))
            if path=='/api/v3/projects':return self.respond(200,repo.save(body['project'],None,body['owner'],None,body['commandId'],create=True))
            if path.endswith('/lease'):return self.respond(200,repo.lease(body['projectId'],body['owner'],body.get('takeover',False)))
            if path.endswith('/commit'):return self.respond(200,repo.save(body['project'],body['expectedRevision'],body['owner'],body['leaseId'],body['commandId']))
            if path.endswith('/undo'):return self.respond(200,repo.undo(body['projectId'],body['owner'],body['leaseId'],body['expectedRevision'],body['commandId']))
            if path=='/api/v3/checkpoints':return self.respond(200,repo.checkpoint(body['capture'],body['owner'],body['batch']))
            if path=='/api/v3/lessons/progress':return self.respond(200,repo.save_lesson(body['lesson'],body['expectedRevision']))
            if path=='/api/voice/config':return self.respond(200,self.server.store.save(body))
            if path=='/api/guide/speech':
                audio=self.server.guide.render(body);self.send_response(200);self.send_header('Content-Type','audio/wav');self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(audio)));self.end_headers()
                try:self.wfile.write(audio)
                except (BrokenPipeError,ConnectionResetError):pass
                return
            if path=='/api/voice/local-command':return self.respond(200,self.server.local_commands.recognize(body))
            if path=='/api/chat':return self.respond(200,self.server.chat.start(body))
            if path=='/api/chat/continue':return self.respond(200,self.server.chat.continue_turn(body))
            if path=='/api/chat/cancel':self.server.chat.cancel(body.get('turnId'));return self.respond(200,{'cancelled':True})
            raise RepositoryError('NOT_SUPPORTED','接口尚未实现。',404)
        except (RepositoryError,ServiceFault) as e:self.respond(e.status,{'error':{'code':e.code,'message':str(e)}})
        except (ValueError,TypeError,KeyError) as e:self.respond(400,{'error':{'code':'INVALID_SCHEMA','message':'请求参数无效：'+str(e)[:150]}})
        except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError):pass
        except OSError:self.respond(500,{'error':{'code':'SAVE_FAILED','message':'本机保存失败，原作品未替换。'}})

def create_server(port=8793,runtime=None):
    server=ThreadingHTTPServer(('127.0.0.1',port),Handler);server.daemon_threads=True;server.token=secrets.token_urlsafe(32)
    server.repo=Repository(runtime or ROOT/'runtime',ROOT/'contracts')
    fallback=None # Handoff never reads credentials from sibling projects.
    server.store=ConfigStore(server.repo.root,fallback=fallback)
    server.guide=GuideSpeech(server.repo.root)
    server.local_commands=LocalCommands()
    server.chat=ChatBridge(server.store);server.voice=None
    try:
        from doubao import VoiceBridge
        server.voice=VoiceBridge(server.server_port,0,server.store,server.token);server.voice.start()
    except ImportError:pass
    return server

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,default=8793);parser.add_argument('--runtime');parser.add_argument('--open',action='store_true');args=parser.parse_args()
    server=create_server(args.port,args.runtime);url=f'http://127.0.0.1:{server.server_port}/'
    print('乐启 MeloStart 4.0开发版 '+url,flush=True)
    if args.open:webbrowser.open(url)
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:
        if server.voice:server.voice.server.shutdown()
        server.server_close()
