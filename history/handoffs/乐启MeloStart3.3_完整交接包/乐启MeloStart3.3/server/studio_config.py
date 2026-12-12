"""Local configuration; environment wins. Never return credentials to clients."""
import json, os, re, threading
from pathlib import Path

class ServiceFault(Exception):
    def __init__(self, code, message, status=502):
        super().__init__(message); self.code, self.message, self.status = code, message, status

def voice_headers(config):
    """Keep speech credentials on the server; never use the account Secret Key."""
    from uuid import uuid4
    headers = {'X-Api-Connect-Id': str(uuid4())}
    if config.get('authMode') == 'legacy':
        if not config.get('appId') or not config.get('accessToken'):
            raise ServiceFault('CONFIG_MISSING', '豆包语音缺少 APP ID 或 Access Token。')
        headers.update({'X-Api-App-Id': config['appId'], 'X-Api-Access-Key': config['accessToken'],
                        'X-Api-App-Key': 'PlgvMymc7f3tQnJ6', 'X-Api-Resource-Id': 'volc.speech.dialog',
                        'X-Api-Request-Id': str(uuid4())})
    else:
        if not config.get('apiKey', '').strip():
            raise ServiceFault('CONFIG_MISSING', '豆包实时语音未配置 API Key。')
        headers['X-Api-Key'] = config['apiKey']
    return headers

class ConfigStore:
    def __init__(self, root, env=None, fallback=None):
        self.root = Path(root); self.file = self.root / '.local/doubao.json'
        self.fallback = Path(fallback) if fallback else None
        self.env = dict(os.environ if env is None else env); self.lock = threading.RLock()
        envfile = self.root / '.env'
        if envfile.exists():
            for line in envfile.read_text(encoding='utf-8-sig').splitlines():
                match = re.match(r'^\s*(PORT)\s*=\s*(.*?)\s*$',line)
                if match and not self.env.get(match[1]): self.env[match[1]] = match[2].strip().strip('\"\'')
        self.migrated = None

    def migrate_legacy(self):
        if self.file.exists() or self.env.get('DOUBAO_API_KEY'): return
        candidates = [self.root.parent / '.local/doubao.json', self.root.parent / '点拍_语音模式与音量控制版/.local/doubao.json']
        if self.env.get('DIANPAI_CONFIG_DIR'): candidates.insert(0,Path(self.env['DIANPAI_CONFIG_DIR'])/'doubao.json')
        for candidate in candidates:
            if not candidate.exists(): continue
            try:
                data = json.loads(candidate.read_text(encoding='utf-8-sig'))
                if isinstance(data,dict) and isinstance(data.get('apiKey'),str) and data['apiKey'].strip():
                    self.save({k:data[k] for k in ('apiKey','voice','speed') if k in data}); self.migrated=str(candidate); return
            except (OSError,ValueError,ServiceFault): continue

    def load(self):
        try:
            with self.lock: data = json.loads(self.file.read_text(encoding='utf-8-sig')) if self.file.exists() else {}
        except (OSError,ValueError): raise ServiceFault('CONFIG_READ','豆包配置读取失败，请检查项目 .local/doubao.json 的格式和读取权限。',500)
        if not isinstance(data,dict): raise ServiceFault('CONFIG_READ','豆包配置必须为JSON对象。',500)
        if self.fallback and self.fallback.exists():
            try:
                inherited=json.loads(self.fallback.read_text(encoding='utf-8-sig'))
                if isinstance(inherited,dict):data={**{k:v for k,v in inherited.items() if k in ('apiKey','authMode','appId','accessToken','voice','speed')},**data}
            except (OSError,ValueError):pass
        result = {'apiKey':self.env.get('DOUBAO_API_KEY') or data.get('apiKey',''), 'voice':data.get('voice') or 'zh_female_vv_jupiter_bigtts', 'speed':data.get('speed',-10),
                  'deepseekKey':self.env.get('DEEPSEEK_API_KEY') or data.get('deepseekApiKey',''), 'deepseekModel':self.env.get('DEEPSEEK_MODEL') or data.get('deepseekModel','deepseek-flash'),
                  'authMode':data.get('authMode','api_key'), 'appId':data.get('appId',''), 'accessToken':data.get('accessToken','')}
        if result['authMode'] not in ('api_key','legacy') or not all(isinstance(result[k],str) for k in ('appId','accessToken')):
            raise ServiceFault('CONFIG_READ','豆包鉴权配置格式不正确。',500)
        if not all(isinstance(result[k],str) for k in ('apiKey','voice','deepseekKey','deepseekModel')) or type(result['speed']) is not int or not -50<=result['speed']<=100:
            raise ServiceFault('CONFIG_READ','豆包配置字段类型或语速范围不正确。',500)
        return result

    def status(self):
        common={'provider':'doubao','model':'1.2.6.1','configFile':'.local/doubao.json','environmentKey':bool(self.env.get('DOUBAO_API_KEY')),'migrated':bool(self.migrated)}
        try:
            c=self.load();return {**common,'authMode':c['authMode'],'configured':bool(c['appId'].strip() and c['accessToken'].strip()) if c['authMode']=='legacy' else bool(c['apiKey'].strip()),'textConfigured':bool(c['deepseekKey'].strip()),'textProvider':'deepseek','textModel':c['deepseekModel'],'voice':c['voice'],'speed':c['speed']}
        except ServiceFault as e:return {**common,'configured':False,'textConfigured':False,'error':{'code':e.code,'message':e.message}}

    def save(self, body):
        if not isinstance(body,dict) or set(body)-{'apiKey','voice','speed','deepseekApiKey','deepseekModel','authMode','appId','accessToken'}: raise ServiceFault('CONFIG_INVALID','设置字段不正确。',400)
        for key in ('apiKey','deepseekApiKey','accessToken'):
            value=body.get(key,'')
            if not isinstance(value,str) or len(value)>4096 or any(ord(c)<32 for c in value): raise ServiceFault('CONFIG_INVALID','凭据格式不正确。',400)
        if 'authMode' in body and body['authMode'] not in ('api_key','legacy'): raise ServiceFault('CONFIG_INVALID','鉴权方式不正确。',400)
        if 'appId' in body and (not isinstance(body['appId'],str) or not re.fullmatch(r'\d{6,20}',body['appId'])): raise ServiceFault('CONFIG_INVALID','APP ID格式不正确。',400)
        if 'voice' in body and (not isinstance(body['voice'],str) or not re.fullmatch(r'[\w-]{1,150}',body['voice'])): raise ServiceFault('CONFIG_INVALID','音色ID格式不正确。',400)
        if 'speed' in body and (type(body['speed']) is not int or not -50<=body['speed']<=100): raise ServiceFault('CONFIG_INVALID','语速范围为-50至100。',400)
        if 'deepseekModel' in body and (not isinstance(body['deepseekModel'],str) or not re.fullmatch(r'[\w.:-]{1,200}',body['deepseekModel'])): raise ServiceFault('CONFIG_INVALID','DeepSeek模型ID格式不正确。',400)
        with self.lock:
            try: old=json.loads(self.file.read_text(encoding='utf-8-sig')) if self.file.exists() else {}
            except (OSError,ValueError): old={}
            if not isinstance(old,dict): old={}
            for legacy in ('arkApiKey','arkModel','arkBase'):old.pop(legacy,None)
            for k,v in body.items():
                if k in ('apiKey','deepseekApiKey','accessToken') and not v.strip(): continue
                old[k]=v.strip() if isinstance(v,str) else v
            if body.get('apiKey','').strip() and 'authMode' not in body: old['authMode']='api_key'
            try:
                self.file.parent.mkdir(parents=True,exist_ok=True);temp=self.file.with_suffix('.tmp');temp.write_text(json.dumps(old,ensure_ascii=False,indent=2),encoding='utf-8');temp.replace(self.file)
            except OSError:raise ServiceFault('CONFIG_WRITE','配置保存失败，请检查项目 .local 目录的写入权限。',500)
        return self.status()
