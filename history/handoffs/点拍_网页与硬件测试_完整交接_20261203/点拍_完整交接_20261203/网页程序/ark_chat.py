"""Optional Doubao Ark text Q&A, with stateful validated tool round trips.
Seeduplex 1.2.6.1's text commit is TTS, so it is NOT used as a text query.
"""
import json, secrets, socket, threading, time
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from studio_config import ServiceFault
from studio_tools import TOOLS, valid_tool_arguments, instructions

class ChatBridge:
    def __init__(self,store):self.store=store;self.turns={};self.lock=threading.RLock()
    def request(self,messages):
        c=self.store.load()
        if not c['arkKey'] or not c['arkModel']:raise ServiceFault('TEXT_CONFIG_MISSING','自然语言文字问答需配置 ARK_API_KEY 和 ARK_MODEL，或在项目 .local/doubao.json 中保存 arkApiKey、arkModel；语音会话不需要这些文字配置。',503)
        u=urlsplit(c['arkBase'])
        if u.username or u.password or u.query or u.fragment or u.scheme not in ('https','http') or u.scheme=='http' and u.hostname not in ('127.0.0.1','localhost'):raise ServiceFault('TEXT_CONFIG_INVALID','ARK_API_BASE 格式不正确。',500)
        payload={'model':c['arkModel'],'messages':messages,'tools':[{'type':'function','function':{k:v for k,v in tool.items() if k!='type'}} for tool in TOOLS],'max_tokens':1600,'stream':False}
        req=Request(c['arkBase'].rstrip('/')+'/chat/completions',data=json.dumps(payload).encode(),headers={'Authorization':'Bearer '+c['arkKey'],'Content-Type':'application/json'})
        try:
            with urlopen(req,timeout=30) as res:data=json.load(res)
        except HTTPError as e:
            status=e.code;raise ServiceFault('TEXT_AUTH' if status==401 else 'TEXT_PERMISSION' if status==403 else 'TEXT_ENDPOINT' if status==404 else 'TEXT_LIMIT' if status==429 else 'TEXT_HTTP',f'豆包方舟文字接口返回 HTTP {status}；'+('现有认证失败。' if status==401 else '请检查模型、权限、额度或接口配置。'))
        except (TimeoutError,socket.timeout):raise ServiceFault('TEXT_TIMEOUT','豆包方舟文字请求超时。',504)
        except URLError:raise ServiceFault('TEXT_NETWORK','豆包方舟文字接口网络连接失败。')
        except ValueError:raise ServiceFault('TEXT_FORMAT','豆包方舟文字接口没有返回JSON。')
        try:message=data['choices'][0]['message'];assert isinstance(message,dict)
        except (KeyError,IndexError,AssertionError,TypeError):raise ServiceFault('TEXT_FORMAT','文字接口未返回有效消息。')
        return message

    def start(self,body):
        if not isinstance(body.get('message'),str) or not 1<=len(body['message'].strip())<=2000 or not isinstance(body.get('context'),dict):raise ServiceFault('TEXT_INPUT','文字问题或状态快照格式不正确。',400)
        history=[{'role':m['role'],'content':m['content'][:2000]} for m in body.get('history',[])[-12:] if isinstance(m,dict) and m.get('role') in ('user','assistant') and isinstance(m.get('content'),str)]
        with self.lock:
            self.turns={k:t for k,t in self.turns.items() if time.monotonic()-t['at']<120}
            if len(self.turns)>=8:raise ServiceFault('TEXT_BUSY','待处理文字请求过多。',429)
            ident=secrets.token_urlsafe(18);turn={'at':time.monotonic(),'messages':[{'role':'system','content':instructions(body['context'])},*history,{'role':'user','content':body['message']}],'round':0,'seen':set(),'failed':False,'pending':None};self.turns[ident]=turn
            return self.advance(ident,turn)

    def advance(self,ident,turn):
        turn['round']+=1
        if turn['round']>6:self.turns.pop(ident,None);raise ServiceFault('TEXT_TOOL_LIMIT','文字工具轮次过多，已停止本次请求。',422)
        try:message=self.request(turn['messages'])
        except Exception:self.turns.pop(ident,None);raise
        calls=message.get('tool_calls')
        if calls:
            if not isinstance(calls,list) or len(calls)>12:raise ServiceFault('TEXT_TOOL_FORMAT','文字工具请求格式不正确。')
            batch=[];turn['messages'].append({'role':'assistant','content':message.get('content'),'tool_calls':calls})
            for call in calls:
                cid=call.get('id');fn=call.get('function') or {};name=fn.get('name')
                if not isinstance(cid,str) or not 1<=len(cid)<=200 or cid in turn['seen']:raise ServiceFault('TEXT_TOOL_FORMAT','文字工具标识无效或重复。')
                turn['seen'].add(cid)
                try:args=json.loads(fn.get('arguments','{}'))
                except (ValueError,TypeError):args=None
                if not valid_tool_arguments(name,args):
                    turn['failed']=True;turn['messages'].append({'role':'tool','tool_call_id':cid,'content':json.dumps({'ok':False,'error':'工具或参数无效，未执行。'},ensure_ascii=False)})
                else:batch.append({'call_id':cid,'name':name,'arguments':args})
            if not batch:return self.advance(ident,turn)
            turn['pending']={i['call_id'] for i in batch}
            return {'kind':'tools','turnId':ident,'batch_id':ident+':'+str(turn['round']),'items':batch}
        text=message.get('content')
        if not isinstance(text,str) or not text.strip():raise ServiceFault('TEXT_FORMAT','文字模型没有返回有效回答。')
        self.turns.pop(ident,None)
        if turn['failed'] and any(w in text for w in ('已完成','已调整','已切换','已开始')):text='部分请求未执行成功，请以页面的实际执行结果为准。'
        return {'kind':'answer','text':text[:4000]}

    def continue_turn(self,body):
        with self.lock:
            ident=body.get('turnId');turn=self.turns.get(ident)
            if not turn or not turn['pending']:raise ServiceFault('TEXT_EXPIRED','文字请求已结束或取消。',409)
            items=body.get('items');expected=turn['pending']
            if not isinstance(items,list) or len(items)!=len(expected) or any(not isinstance(i,dict) or not isinstance(i.get('result'),dict) or type(i['result'].get('ok')) is not bool for i in items) or {i.get('call_id') for i in items}!=expected:raise ServiceFault('TEXT_TOOL_RESULT','文字工具结果与调用不匹配。',400)
            turn['pending']=None
            for item in items:
                turn['failed'] |= not item['result']['ok'];turn['messages'].append({'role':'tool','tool_call_id':item['call_id'],'content':json.dumps(item['result'],ensure_ascii=False)[:60000]})
            if isinstance(body.get('context'),dict):turn['messages'].append({'role':'system','content':instructions(body['context'])})
            return self.advance(ident,turn)

    def cancel(self,ident):
        with self.lock:self.turns.pop(ident,None)
