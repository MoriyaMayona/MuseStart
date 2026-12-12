"""Run with the browser open and sound enabled. Does not require serial hardware."""
import argparse,json,time,urllib.request
p=argparse.ArgumentParser();p.add_argument('--port',type=int,default=8765);p.add_argument('--step',action='store_true',help='also press and reset bottom drum 1');a=p.parse_args()
url=f'http://127.0.0.1:{a.port}/api/hardware/'
def send(event):
    req=urllib.request.Request(url+'inject',data=json.dumps({'v':1,'device':'simulator','session':str(time.time_ns()),'seq':1,**event}).encode(),headers={'Content-Type':'application/json'})
    print(json.load(urllib.request.urlopen(req)))
send({'type':'hello'})
send({'type':'audition','row':3})
send({'type':'note.on','key':0});time.sleep(.4);send({'type':'note.off','key':0})
if a.step:
    send({'type':'step.set','row':3,'step':0,'value':1});time.sleep(.2);send({'type':'step.set','row':3,'step':0,'value':0})
time.sleep(.3)
s=json.load(urllib.request.urlopen(url+'status'));print(json.dumps({'devices':s['devices'],'browser':s['browser']},ensure_ascii=True))
