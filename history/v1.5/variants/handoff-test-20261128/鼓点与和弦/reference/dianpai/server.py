"""Local DianPai workbench and authenticated Doubao voice service."""
from urllib.parse import urlsplit, parse_qs
import argparse
import json
from pathlib import Path
import secrets
import sys
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / '.deps'))
from hardware import BRIDGE
from doubao import VoiceBridge, TOKEN, public_status, save_configuration

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT / 'static'), **kwargs)
    def log_message(self, fmt, *args):
        pass
    def send_json(self, status, data):
        content = json.dumps(data, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(content)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(content)
    def valid_host(self):
        return self.headers.get('Host') in (f'127.0.0.1:{self.server.server_port}', f'localhost:{self.server.server_port}')
    def do_GET(self):
        if not self.valid_host():
            return self.send_json(403, {'error': '请通过本机地址打开点拍。'})
        if self.path == '/api/status':
            return self.send_json(200, {**public_status(), 'token': TOKEN, 'wsPort': self.server.voice.ws_port})
        if self.path == '/api/hardware/status':
            return self.send_json(200, {**BRIDGE.ports(), 'devices': BRIDGE.devices, 'revision': BRIDGE.revision, 'browser': BRIDGE.state, 'notes': {k:sorted(v) for k,v in BRIDGE.notes.items()}})
        if urlsplit(self.path).path == '/api/hardware/events':
            self.send_response(200)
            self.send_header('Content-Type', 'text/event-stream')
            self.send_header('Cache-Control', 'no-cache')
            self.end_headers()
            try:
                cursor = int(self.headers.get('Last-Event-ID') or parse_qs(urlsplit(self.path).query).get('since',[BRIDGE.revision])[0])
                if cursor > BRIDGE.revision: cursor = 0
                while True:
                    with BRIDGE.condition:
                        batch = [e for e in BRIDGE.events if e['revision'] > cursor]
                        if not batch:
                            BRIDGE.condition.wait(timeout=8)
                            batch = [e for e in BRIDGE.events if e['revision'] > cursor]
                    if not batch: self.wfile.write(b': heartbeat\n\n')
                    for event in batch:
                        cursor = event['revision']
                        self.wfile.write(('id: ' + str(cursor) + '\ndata: ' + json.dumps(event, ensure_ascii=False) + '\n\n').encode())
                    self.wfile.flush()
            except (ConnectionError, OSError, ValueError): return
        return super().do_GET()
    def do_POST(self):
        port, origin = self.server.server_port, self.headers.get('Origin')
        if not self.valid_host() or (origin and origin not in (f'http://127.0.0.1:{port}', f'http://localhost:{port}')):
            return self.send_json(403, {'error': '仅接受本机点拍页面请求。'})
        if self.path in ('/api/agent', '/api/chat'):
            return self.send_json(410, {'error': '已切换豆包实时语音，请使用“开始语音对话”。'})
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 50000: return self.send_json(413, {'error': '请求过长。'})
            body = json.loads(self.rfile.read(size))
            if not isinstance(body, dict): raise ValueError('请求格式不正确。')
            if self.path == '/api/voice/config':
                if not secrets.compare_digest(self.headers.get('X-Dianpai-Token', ''), TOKEN):
                    return self.send_json(403, {'error': '请刷新点拍页面后保存设置。'})
                return self.send_json(200, save_configuration(body))
            if self.path == '/api/hardware/connect':
                BRIDGE.connect(body.get('port'), 115200)
                return self.send_json(200, {'ok': True})
            if self.path == '/api/hardware/disconnect':
                BRIDGE.disconnect(body.get('port'))
                return self.send_json(200, {'ok': True})
            if self.path == '/api/hardware/inject': return self.send_json(200, BRIDGE.ingest(body, 'test'))
            if self.path == '/api/hardware/state':
                BRIDGE.state = body
                return self.send_json(200, {'ok': True})
            return self.send_json(404, {'error': '没有这个接口。'})
        except (ValueError, TypeError, KeyError):
            return self.send_json(400, {'error': '参数格式有误，请检查密钥、音色 ID 和语速范围。'})
        except OSError:
            return self.send_json(500, {'error': '无法写入本地配置或打开设备，请检查文件权限或设备占用。'})

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8766)
    parser.add_argument('--voice-port', type=int, default=8767)
    parser.add_argument('--open', action='store_true')
    args = parser.parse_args()
    if args.open:
        import urllib.request, webbrowser
        try:
            with urllib.request.urlopen(f'http://127.0.0.1:{args.port}/api/status', timeout=1) as response:
                running = json.load(response)
            if running.get('provider') == 'doubao':
                webbrowser.open(f'http://127.0.0.1:{args.port}/')
                return
        except (OSError, ValueError):
            pass
    server = ThreadingHTTPServer(('127.0.0.1', args.port), Handler)
    server.voice = VoiceBridge(args.port, args.voice_port)
    server.voice.start()
    print(f'点拍 · 豆包实时语音版 http://127.0.0.1:{args.port}/', flush=True)
    if args.open:
        import threading, webbrowser
        threading.Timer(.6, lambda: webbrowser.open(f'http://127.0.0.1:{args.port}/')).start()
    try: server.serve_forever()
    except KeyboardInterrupt: pass
    finally:
        server.voice.server.shutdown()
        server.server_close()
if __name__ == '__main__': main()
