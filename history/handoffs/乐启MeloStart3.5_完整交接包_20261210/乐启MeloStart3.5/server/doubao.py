"""Adapted from the supplied DianPai Seeduplex bridge. No hardware dependency."""
import base64, json, secrets, threading, time, re
from urllib.parse import urlsplit, parse_qs
from uuid import uuid4
from websockets.sync.client import connect
from websockets.sync.server import serve
from websockets.exceptions import ConnectionClosed, InvalidStatus, InvalidHandshake, InvalidProxy
from studio_config import ServiceFault, voice_headers
from studio_tools import valid_tool_arguments, tool_output
from voice_tools import VOICE_TOOLS, canonical_arguments, voice_instructions

UPSTREAM_URL='wss://openspeech.bytedance.com/api/v3/duplex/realtime/dialogue'
MODEL='1.2.6.1'

def session_event(context, config):
    return {'type':'session.create','event_id':str(uuid4()),'session':{'model':MODEL,'instructions':voice_instructions(context),'tools':VOICE_TOOLS,
        'audio':{'input':{'format':{'type':'pcm','rate':16000,'sample_rate':16000}},'output':{'format':{'type':'pcm_s16le','rate':24000,'sample_rate':24000},'voice':config['voice'],'speed':config['speed'],'loudness':0}}},
        'extension':{'dialog':{'extra':{'enable_music':False,'enable_volc_websearch':False}},'extra':{'enable_proactive_speak':False}}}

class VoiceBridge:
    def __init__(self, http_port, ws_port, store, token, upstream_url=None):
        self.http_port,self.ws_port,self.store,self.token=http_port,ws_port,store,token
        self.upstream_url=upstream_url or UPSTREAM_URL;self.active=threading.Lock();self.server=None

    def start(self):
        self.server=serve(self.handle,'127.0.0.1',self.ws_port,origins=[f'http://127.0.0.1:{self.http_port}',f'http://localhost:{self.http_port}'],compression=None,max_size=262144,close_timeout=1)
        self.ws_port=self.server.socket.getsockname()[1];threading.Thread(target=self.server.serve_forever,daemon=True).start()

    def handle(self, client):
        query=urlsplit(client.request.path);token=parse_qs(query.query).get('token',[''])[0]
        if query.path!='/voice' or not secrets.compare_digest(token,self.token):client.close(1008,'Local authorization required');return
        def error(code,message):
            try:client.send(json.dumps({'type':'bridge.error','code':code,'message':message},ensure_ascii=False))
            except ConnectionClosed:pass
        if not self.active.acquire(timeout=3):error('SESSION_BUSY','已有一个实时对话，请先结束旧会话。');client.close(1008);return
        upstream=None;stopped=threading.Event();closed_ack=threading.Event();pending={};completed=set();calls_lock=threading.RLock();send_lock=threading.Lock();up_lock=threading.Lock();fence={'blocked':False,'turn':0}
        def send(event):
            with send_lock:client.send(json.dumps(event,ensure_ascii=False))
        def up(event):
            event.setdefault('event_id',str(uuid4()))
            with up_lock:upstream.send(json.dumps(event,ensure_ascii=False))
        def cancel_pending(keep=None):
            with calls_lock:
                entries=[v for k,v in pending.items() if k!=keep];pending_copy={k:v for k,v in pending.items() if k==keep};pending.clear();pending.update(pending_copy);fence['blocked']=True
            for entry in entries:
                up({'type':'conversation.item.create','items':[tool_output(cid,{'ok':False,'status':'cancelled','error':'用户已停止，旧任务已取消。'}) for cid in entry['ids']]+entry['rejected']})
        try:
            first=json.loads(client.recv(timeout=12))
            if first.get('type')!='start' or not isinstance(first.get('context'),dict):raise ServiceFault('START_INVALID','会话初始化状态不完整。')
            config=self.store.load()
            upstream=connect(self.upstream_url,additional_headers=voice_headers(config),open_timeout=12,close_timeout=1,compression=None,max_size=2097152)
            last_request={'type':'session.create','text_chars':0,'text_bytes':0};up(session_event(first['context'],config))
            def receive():
                try:
                    for raw in upstream:
                        ev=json.loads(raw);typ=ev.get('type','')
                        if typ=='error':
                            code=ev.get('code') or ev.get('status_code') or (ev.get('error') or {}).get('code','UNKNOWN')
                            detail=str((ev.get('error') or {}).get('message') or ev.get('message') or '')
                            safe=re.sub(r'sk-[A-Za-z0-9_-]+','[redacted]',detail)[:600]
                            self.last_error={'code':str(code),'request':dict(last_request),'detail':safe}
                            stage='播报' if last_request['type']=='speech_text_buffer.commit' else '会话初始化' if last_request['type']=='session.create' else '语音输入'
                            message=('豆包语音会话初始化失败：工具参数格式不兼容。' if 'cannot unmarshal' in detail and 'JSONSchema' in detail else '豆包'+stage+'返回错误 '+str(code)[:60]+('（服务端内部错误，不能据此判为权限问题）' if str(code)=='55000000' else '')+'，本次未完成，当前进度保留。')
                            print('Doubao diagnostic '+json.dumps({'code':str(code),'request':last_request,'category':'upstream_error'},ensure_ascii=True),flush=True)
                            error('UPSTREAM_PROTOCOL',message);break
                        if typ=='conversation.item.input_audio_transcription.started':
                            with calls_lock:fence['blocked']=False;fence['turn']+=1
                        if typ=='response.function_call_arguments.done':
                            items=ev.get('items',[]);items=[items] if isinstance(items,dict) else items
                            if not isinstance(items,list) or not 1<=len(items)<=12:raise ServiceFault('TOOL_FORMAT','豆包工具批次格式不正确。')
                            batch,rejected=[],[]
                            for item in items:
                                if not isinstance(item,dict):raise ServiceFault('TOOL_FORMAT','豆包工具项不是对象。')
                                cid,name=item.get('call_id'),item.get('name');args=item.get('arguments') or '{}'
                                try:args=json.loads(args) if isinstance(args,str) else args
                                except ValueError:args=None
                                args=canonical_arguments(name,args)
                                with calls_lock:
                                    if not isinstance(cid,str) or not 1<=len(cid)<=200 or cid in completed:continue
                                    completed.add(cid)
                                    blocked=fence['blocked'] and name not in ('query_state','stop')
                                if blocked or not valid_tool_arguments(name,args):rejected.append(tool_output(cid,{'ok':False,'status':'cancelled' if blocked else 'invalid','error':'旧任务已取消。' if blocked else '工具或参数无效，未执行。'}))
                                else:batch.append({'call_id':cid,'name':name,'arguments':args})
                            if rejected and not batch:up({'type':'conversation.item.create','items':rejected})
                            if batch:
                                batch_id=str(uuid4())
                                with calls_lock:pending[batch_id]={'ids':{i['call_id'] for i in batch},'at':time.monotonic(),'rejected':rejected}
                                send({'type':'bridge.tools','batch_id':batch_id,'items':batch,'turn':fence['turn']})
                        elif typ=='session.closed':closed_ack.set();send(ev);break
                        elif typ in {'session.created','session.updated','response.done','response.canceled','conversation.item.input_audio_transcription.started','conversation.item.input_audio_transcription.delta','conversation.item.input_audio_transcription.completed','conversation.item.input_audio_transcription.failed','response.output_text.delta','response.output_text.done','response.output_audio.started','response.output_audio.delta','response.output_audio.done'}:send(ev)
                except ServiceFault as e:error(e.code,e.message)
                except (ConnectionClosed,OSError,ValueError,TypeError):
                    if not stopped.is_set():error('UPSTREAM_DISCONNECTED','豆包实时会话中断，可重新连接。')
                finally:stopped.set();client.close()
            threading.Thread(target=receive,daemon=True).start();last_context=0
            while not stopped.is_set():
                try:raw=client.recv(timeout=1)
                except TimeoutError:
                    with calls_lock:
                        expired=[k for k,v in pending.items() if time.monotonic()-v['at']>25]
                        for k in expired:
                            entry=pending.pop(k);up({'type':'conversation.item.create','items':[tool_output(cid,{'ok':False,'error':'本地工具超时，不能确认已完成。'}) for cid in entry['ids']]+entry['rejected']})
                    continue
                ev=json.loads(raw);typ=ev.get('type')
                if typ=='audio':
                    audio=ev.get('audio','')
                    if not isinstance(audio,str) or len(audio)>4096 or len(base64.b64decode(audio,validate=True))!=640:raise ServiceFault('AUDIO_FORMAT','语音帧必须为16kHz PCM16、20毫秒。')
                    last_request['type']='input_audio_buffer.append';up({'type':'input_audio_buffer.append','audio':audio})
                elif typ=='context':
                    if not isinstance(ev.get('context'),dict):raise ServiceFault('STATE_FORMAT','状态快照不是对象。')
                    up({'type':'session.update','session':{'instructions':voice_instructions(ev['context']),'tools':VOICE_TOOLS}})
                elif typ=='tool_results':
                    with calls_lock:entry=pending.pop(ev.get('batch_id'),None)
                    if not entry:continue # A stop/timeout already cancelled this batch; don't reconnect or execute it again.
                    items=ev.get('items',[])
                    if not isinstance(items,list) or len(items)!=len(entry['ids']) or any(not isinstance(i,dict) or not isinstance(i.get('result'),dict) or type(i['result'].get('ok')) is not bool for i in items) or {i.get('call_id') for i in items}!=entry['ids']:raise ServiceFault('TOOL_RESULT','工具结果与调用不匹配。')
                    up({'type':'conversation.item.create','items':[tool_output(i['call_id'],i['result']) for i in items]+entry['rejected']})
                elif typ=='stop_fence':cancel_pending(ev.get('keep_batch'));up({'type':'response.cancel'})
                elif typ=='interrupt':up({'type':'response.cancel'})
                elif typ=='mute':up({'type':'input_audio_mute.commit' if ev.get('value') else 'input_audio_unmute.commit'})
                elif typ=='speak':
                    text=ev.get('text')
                    if not isinstance(text,str) or not 0<len(text)<=1000:raise ServiceFault('SPEECH_TEXT','播报内容无效。')
                    last_request.update({'type':'speech_text_buffer.commit','text_chars':len(text),'text_bytes':len(text.encode('utf-8'))});up({'type':'speech_text_buffer.commit','text':text})
                elif typ=='end':up({'type':'session.close'});closed_ack.wait(1);break
                else:raise ServiceFault('EVENT_INVALID','未开放的实时语音事件。')
        except ServiceFault as e:error(e.code,e.message)
        except InvalidStatus as e:
            status=e.response.status_code;code='UPSTREAM_AUTH' if status==401 else 'UPSTREAM_PERMISSION' if status==403 else 'UPSTREAM_ENDPOINT' if status==404 else 'UPSTREAM_LIMIT' if status==429 else 'UPSTREAM_HTTP'
            error(code,f'豆包WebSocket握手失败（HTTP {status}），'+('现有凭据认证失败。' if status==401 else '当前账号无服务访问权限。' if status==403 else '请检查服务接口与额度。'))
        except (InvalidHandshake,InvalidProxy):error('UPSTREAM_HANDSHAKE','豆包WebSocket或网络代理握手失败，请检查当前网络与代理协议。')
        except TimeoutError:error('UPSTREAM_TIMEOUT','豆包连接或会话初始化超时。')
        except (ConnectionClosed,OSError):
            if not stopped.is_set():error('UPSTREAM_NETWORK','无法连接豆包实时语音服务，网络或TLS连接失败。')
        except (ValueError,TypeError):error('PROTOCOL_INVALID','实时语音消息格式不正确。')
        finally:
            stopped.set()
            if upstream:upstream.close()
            client.close();self.active.release()
