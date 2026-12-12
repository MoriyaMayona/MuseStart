"""Single startup for existing music UI, Doubao voice WS and optional Ark text API."""
import argparse, json, mimetypes, secrets, sys, threading, urllib.request, webbrowser, socket
from pathlib import Path
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlsplit, unquote
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT/'vendor'))
from studio_config import ConfigStore, ServiceFault
from studio_tools import TOOLS
from doubao import VoiceBridge
from ark_chat import ChatBridge
REVISION='doubao-realtime-2026-11-27'

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def valid_host(self):return self.headers.get('Host') in (f'127.0.0.1:{self.server.server_port}',f'localhost:{self.server.server_port}')
    def json(self,status,data):
        raw=json.dumps(data,ensure_ascii=False).encode();self.send_response(status);self.send_header('Content-Type','application/json; charset=utf-8');self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(raw)));self.end_headers()
        try:self.wfile.write(raw)
        except (BrokenPipeError,ConnectionResetError):pass
    def fault(self,e):self.json(e.status,{'error':{'code':e.code,'message':e.message}})
    def status(self):return {**self.server.store.status(),'service':'accompaniment-studio','apiRevision':REVISION,'token':self.server.token,'wsPort':self.server.voice.ws_port,'ready':True,'url':f'http://127.0.0.1:{self.server.server_port}/'}
    def do_OPTIONS(self):
        if urlsplit(self.path).path=='/api/connection' and self.valid_host() and self.headers.get('Origin')=='null' and self.headers.get('Access-Control-Request-Method')=='GET':
            self.send_response(204);self.send_header('Access-Control-Allow-Origin','null');self.send_header('Access-Control-Allow-Methods','GET');self.send_header('Access-Control-Allow-Private-Network','true');self.end_headers()
        else:self.json(403,{'error':{'code':'ORIGIN','message':'不接受跨站写请求。'}})
    def do_GET(self):
        if not self.valid_host():return self.fault(ServiceFault('HOST','仅接受本机工作台地址。',403))
        route=urlsplit(self.path).path;origin=self.headers.get('Origin')
        if route=='/api/connection':
            if origin and origin!='null' and origin!=f'http://{self.headers.get("Host")}':return self.fault(ServiceFault('ORIGIN','不接受其他网站的检测。',403))
            raw=json.dumps({k:v for k,v in self.status().items() if k!='token'}).encode();self.send_response(200)
            if origin=='null':self.send_header('Access-Control-Allow-Origin','null');self.send_header('Access-Control-Allow-Private-Network','true')
            self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(raw)));self.end_headers();self.wfile.write(raw);return
        if origin and origin!=f'http://{self.headers.get("Host")}':return self.fault(ServiceFault('ORIGIN','状态接口仅供本机同源页面使用。',403))
        if route in ('/api/status','/api/config'):return self.json(200,self.status())
        if route=='/api/tools':return self.json(200,TOOLS)
        rel='index.html' if route=='/' else unquote(route).lstrip('/')
        p=(ROOT/rel).resolve()
        if p!=ROOT/'index.html' and (not p.is_relative_to(ROOT) or len(Path(rel).parts)!=2 or Path(rel).parts[0] not in ('js','css','static') or p.suffix not in ('.js','.mjs','.css','.json')):return self.fault(ServiceFault('NOT_FOUND','文件不存在。',404))
        if not p.is_file():return self.fault(ServiceFault('NOT_FOUND','文件不存在。',404))
        raw=p.read_bytes();typ='application/javascript' if p.suffix in ('.js','.mjs') else mimetypes.guess_type(p)[0] or 'application/octet-stream'
        self.send_response(200);self.send_header('Content-Type',typ+'; charset=utf-8');self.send_header('Content-Length',str(len(raw)));self.send_header('Cache-Control','no-store');self.send_header('X-Content-Type-Options','nosniff');self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self' ws://127.0.0.1:* ws://localhost:*; media-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'");self.end_headers()
        try:self.wfile.write(raw)
        except (BrokenPipeError,ConnectionResetError):pass
    def do_POST(self):
        origin=self.headers.get('Origin')
        if not self.valid_host() or origin and origin!=f'http://{self.headers.get("Host")}':return self.fault(ServiceFault('ORIGIN','仅接受本机同源请求。',403))
        if not secrets.compare_digest(self.headers.get('X-Studio-Token',''),self.server.token):return self.fault(ServiceFault('TOKEN','本机令牌无效，请刷新工作台。',403))
        try:
            size=int(self.headers.get('Content-Length','0'))
            if not 0<size<=512000:raise ServiceFault('SIZE','请求大小不正确。',413)
            body=json.loads(self.rfile.read(size))
            if not isinstance(body,dict):raise ServiceFault('JSON','请求必须为JSON对象。',400)
            route=urlsplit(self.path).path
            if route=='/api/voice/config':return self.json(200,self.server.store.save(body))
            if route=='/api/chat':return self.json(200,self.server.chat.start(body))
            if route=='/api/chat/continue':return self.json(200,self.server.chat.continue_turn(body))
            if route=='/api/chat/cancel':self.server.chat.cancel(body.get('turnId'));return self.json(200,{'cancelled':True})
            raise ServiceFault('NOT_FOUND','接口不存在。',404)
        except ServiceFault as e:self.fault(e)
        except (ValueError,TypeError,KeyError):self.fault(ServiceFault('JSON','接口参数或JSON格式不正确。',400))
        except OSError:self.fault(ServiceFault('LOCAL_IO','本地读写失败，请检查目录权限。',500))

def create_server(port=0,voice_port=0,root=ROOT,env=None,upstream_url=None):
    store=ConfigStore(root,env);store.migrate_legacy();server=ThreadingHTTPServer(('127.0.0.1',port),Handler);server.daemon_threads=True;server.store=store;server.token=secrets.token_urlsafe(32);server.chat=ChatBridge(store)
    try:server.voice=VoiceBridge(server.server_port,voice_port,store,server.token,upstream_url);server.voice.start()
    except Exception:server.server_close();raise
    return server

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--port',type=int);parser.add_argument('--voice-port',type=int,default=0);parser.add_argument('--open',action='store_true');args=parser.parse_args()
    store=ConfigStore(ROOT);port=args.port if args.port is not None else int(store.env.get('PORT','8765'))
    for _ in range(10):
        try:server=create_server(port,args.voice_port);break
        except OSError as e:
            code=getattr(e,'winerror',None) or getattr(e,'errno',None)
            # Windows can report WSAEACCES (10013), rather than EADDRINUSE,
            # when another server owns an exclusive socket (including Node).
            if code not in (48,98,10048,10013) or port==0:raise
            occupied=False
            try:
                with socket.create_connection(('127.0.0.1',port),timeout=.4):occupied=True
            except OSError:pass
            try:
                with urllib.request.urlopen(f'http://127.0.0.1:{port}/api/status',timeout=1) as r:status=json.load(r)
                if status.get('service')=='accompaniment-studio' and status.get('apiRevision')==REVISION and status.get('ready'):
                    if args.open:webbrowser.open(status['url'])
                    print('已运行当前工作台：'+status['url'],flush=True);return
            except (OSError,ValueError):pass
            reason='已有服务占用，保留原进程' if occupied else f'操作系统拒绝监听（错误码 {code}）'
            print(f'端口 {port} {reason}，尝试下一端口。',flush=True);port+=1
    else:raise ServiceFault('PORT_BUSY','连续十个HTTP端口均不可用。')
    url=f'http://127.0.0.1:{server.server_port}/';thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    try:
        with urllib.request.urlopen(url+'api/status',timeout=3) as r:ready=json.load(r)
        if not ready.get('ready'):raise ServiceFault('LOCAL_START','HTTP与语音WebSocket未共同就绪。')
        print('鼓点与和弦伴奏工作台：'+url,flush=True);print('实时语音WebSocket已就绪；配置：项目 .local/doubao.json 或 DOUBAO_API_KEY。',flush=True)
        if args.open:webbrowser.open(url)
        while thread.is_alive():thread.join(.5)
    except KeyboardInterrupt:pass
    finally:server.voice.server.shutdown();server.shutdown();server.server_close()

if __name__=='__main__':
    try:main()
    except ServiceFault as e:print(e.code+'：'+e.message,flush=True);sys.exit(1)
    except OSError as e:print('LOCAL_START：本地监听或就绪检查失败（'+type(e).__name__+' / '+str(getattr(e,'winerror',None) or getattr(e,'errno',None) or 'NETWORK')+'），请检查端口、网络访问与目录权限。',flush=True);sys.exit(1)
    except ValueError:print('CONFIG_INVALID：端口或启动参数格式无效。',flush=True);sys.exit(1)
