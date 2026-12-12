"""One speech handshake. Only whitelisted, credential-redacted provider errors."""
import json, re, sys
sys.path.insert(0,'vendor')
from websockets.sync.client import connect
from websockets.exceptions import InvalidStatus
from studio_config import ConfigStore, voice_headers
from doubao import UPSTREAM_URL

c=ConfigStore('.').load()
def safe(value):
    text=str(value)
    for name in ('apiKey','appId','accessToken','arkKey'):
        if c.get(name):text=text.replace(c[name],'[redacted]')
    text=re.sub(r'(?i)(bearer\s+|(?:token|secret|key)\s*[:=]\s*)[^\s,;]+',r'\1[redacted]',text)
    return text[:800]
print('Auth mode:',c['authMode'])
try:
    with connect(UPSTREAM_URL,additional_headers=voice_headers(c),open_timeout=12,close_timeout=1) as ws:
        print('PASS speech WebSocket handshake')
except InvalidStatus as e:
    print('HTTP:',e.response.status_code)
    for name in ('X-Api-Status-Code','X-Api-Message','X-Api-Status-Message','X-Tt-Logid'):
        if e.response.headers.get(name):print(name+':',safe(e.response.headers[name]))
    try:
        body=json.loads(bytes(e.response.body or b''))
        for name in ('code','message','error'):
            if name in body:print(name+':',safe(body[name]))
    except (ValueError,TypeError):pass
except Exception as e:print('Connection error type:',type(e).__name__)
