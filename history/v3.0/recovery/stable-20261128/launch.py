"""Check Python/dependency, then run the actual combined HTTP/WS entry."""
from pathlib import Path
import sys, subprocess, runpy
ROOT=Path(__file__).resolve().parent
if sys.version_info<(3,12):
    print('需要 Python 3.12 或更新版本；当前版本过低。',flush=True);sys.exit(1)
sys.path.insert(0,str(ROOT/'vendor'))
try:
    import websockets
    if websockets.__version__!='16.0':raise ImportError()
except ImportError:
    print('缺少参考包要求的 websockets 16.0，正在安装到本项目 vendor。',flush=True)
    code=subprocess.call([sys.executable,'-m','pip','install','-r',str(ROOT/'requirements.txt'),'--target',str(ROOT/'vendor'),'--upgrade'])
    if code:print('依赖安装失败；请查看网络、Python/pip和目录权限错误。',flush=True);sys.exit(code)
# Run in the same process: closing the startup process cannot orphan a child
# HTTP/WS server, and server.main owns both listeners' shutdown lifecycle.
try:runpy.run_path(str(ROOT/'server.py'),run_name='__main__')
except KeyboardInterrupt:print('工作台服务已结束。',flush=True)
