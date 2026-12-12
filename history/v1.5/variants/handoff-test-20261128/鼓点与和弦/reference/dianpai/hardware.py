"""USB NDJSON -> browser SSE. Two or more independent serial devices."""
import json, threading, time, re
from serial_adapters import LegacyInput
from collections import deque

BUTTONS={'play','pause','restart','save','export','record','undo','query','demo','check','next',
         'param.previous','param.next','global.previous','global.next','write','take.keep','take.discard','talk.press','talk.release',
         'section.previous','section.next','track.melody','track.chords','bar.previous','bar.next','track.select','confirm','cancel'}

def validate(e):
    if not isinstance(e,dict) or e.get('v')!=1: raise ValueError('v must be 1')
    typ=e.get('type')
    def integer(k,lo,hi):
        x=e.get(k)
        if type(x) is not int or not lo<=x<=hi: raise ValueError(f'invalid {k}')
    if typ=='step.set': integer('row',0,3);integer('step',0,11);integer('value',0,1)
    elif typ in ('note.on','note.off'): integer('key',0,13)
    elif typ in ('chord.on','chord.off'): integer('key',0,7)
    elif typ=='audition': integer('row',0,3)
    elif typ=='section.select': integer('index',0,5)
    elif typ=='bar.select': integer('index',0,5)
    elif typ=='switch.set':
        integer('value',0,1)
        if e.get('control')not in ('metronome','narration'):raise ValueError('unknown switch')
    elif typ=='encoder':
        integer('index',0,1);integer('delta',-20,20)
        if not e['delta']:raise ValueError('delta is zero')
    elif typ=='button':
        if e.get('control') not in BUTTONS:raise ValueError('unknown control')
    elif typ=='snapshot':
        if not isinstance(e.get('cells'),str) or len(e['cells'])!=48 or set(e['cells'])-{'0','1'}:raise ValueError('cells must contain 48 bits')
    elif typ!='hello':raise ValueError('unknown type')
    return e

class Bridge:
    def __init__(self):
        self.condition=threading.Condition();self.events=deque(maxlen=1024);self.revision=time.time_ns()//1000
        self.devices={};self.notes={};self.seen={};self.seen_order=deque();self.workers={};self.stop_events={};self.state={}
    def ingest(self,e,source='test'):
        validate(e)
        device=e.get('device',source);seq=e.get('seq');session=e.get('session','')
        if not isinstance(device,str) or len(device)>60:raise ValueError('invalid device')
        if not isinstance(session,str) or len(session)>80:raise ValueError('invalid session')
        if seq is not None and (type(seq)is not int or seq<0):raise ValueError('invalid seq')
        with self.condition:
            dedup=(device,session,seq)
            if seq is not None and dedup in self.seen:return {'accepted':True,'duplicate':True,'revision':self.seen[dedup]}
            self.revision+=1;event={**e,'source':source,'device':device,'revision':self.revision,'received':time.time()}
            self.events.append(event)
            if re.fullmatch(r'COM[0-9]+',source,re.I):
                if e['type']=='note.on':self.notes.setdefault(device,set()).add(e['key'])
                elif e['type']=='note.off':self.notes.setdefault(device,set()).discard(e['key'])
                elif e['type']=='hello' and (e.get('syncing') or e.get('disconnected')):self.notes[device]=set()
            if seq is not None:
                self.seen[dedup]=self.revision;self.seen_order.append(dedup)
                while len(self.seen_order)>4096:self.seen.pop(self.seen_order.popleft(),None)
            self.condition.notify_all()
            return {'accepted':True,'revision':self.revision}
    def ports(self):
        try:
            from serial.tools import list_ports
            return {'available':True,'ports':[{'port':p.device,'description':p.description}for p in list_ports.comports()]}
        except ImportError:return {'available':False,'ports':[],'error':'Install requirements.txt first'}
    def connect(self,port,baud=115200):
        import serial
        if not isinstance(port,str) or not port.upper().startswith('COM') or not port[3:].isdigit():raise ValueError('Windows COM port required')
        with self.condition:
            if port in self.workers and self.workers[port].is_alive():return
            ser=serial.Serial(port,baudrate=baud,timeout=.2,write_timeout=.5)
            stop=threading.Event();self.stop_events[port]=stop;self.devices[port]={'connected':True,'error':'','events':0}
        def run():
            buf=b''
            adapter=LegacyInput()
            try:
                self.ingest({'v':1,'type':'hello','device':port,'syncing':True},port)
                ser.write(b's\n')
                while not stop.is_set():
                    buf+=ser.read(ser.in_waiting or 1)
                    if len(buf)>8192:buf=b'';self.devices[port]['error']='line too long';continue
                    while b'\n'in buf:
                        line,buf=buf.split(b'\n',1)
                        if not line.strip():continue
                        try:
                            decoded=line.decode('utf-8',errors='replace').strip()
                            self.devices[port]['lastLine']=decoded[:240]
                            recent=self.devices[port].setdefault('recentLines',[])
                            recent.append(decoded[:240])
                            del recent[:-40]
                            if not decoded.startswith('{'):
                                if 'UNAVAILABLE'in decoded or 'ERROR'in decoded:
                                    self.devices[port]['warning']=decoded[:200]
                                for event in adapter.parse(decoded):
                                    self.ingest(event,port);self.devices[port]['events']+=1
                                continue
                            event=json.loads(line);result=self.ingest(event,port)
                            self.devices[port]['events']+=1;self.devices[port]['error']=''
                            reply={'v':1,'type':'ack','seq':event.get('seq'),**result}
                        except (ValueError,TypeError) as ex:reply={'v':1,'type':'error','error':str(ex)};self.devices[port]['error']=str(ex)
                        ser.write((json.dumps(reply)+'\n').encode())
            except Exception as ex:self.devices[port]['error']=type(ex).__name__+': '+str(ex)[:200]
            finally:
                ser.close();self.devices[port]['connected']=False
                try:self.ingest({'v':1,'type':'hello','device':port,'disconnected':True},port)
                except Exception:pass
                if not stop.is_set():self.retry(port,baud,stop)
        t=threading.Thread(target=run,daemon=True);self.workers[port]=t;t.start()
    def retry(self,port,baud,stop):
        def attempt():
            if stop.is_set():return
            try:self.connect(port,baud)
            except Exception as ex:
                self.devices[port]['error']=type(ex).__name__+': '+str(ex)[:200]
                self.retry(port,baud,stop)
        timer=threading.Timer(2,attempt);timer.daemon=True;timer.start()
    def disconnect(self,port):
        if port in self.stop_events:self.stop_events[port].set()

BRIDGE=Bridge()
