"""Adapters for the existing ESP48 scanner and MEGA K14 firmware."""
import re

class LegacyInput:
    def __init__(self):
        self.mega=None
        self.scanning=False
        self.seen=set()
        self.unavailable=set()
    def parse(self,line):
        if re.fullmatch(r'D32,[01]{32}',line):
            bits=line[4:]
            return [{'v':1,'type':'snapshot','cells':''.join(bits[r*8:r*8+8][::-1]+'0000' for r in range(4))}]

        if '48 KEY SNAPSHOT' in line:
            self.scanning=True; self.seen=set(); self.unavailable=set()
            return [{'v':1,'type':'hello','syncing':True,'matrix':True}]
        m=re.search(r'G([1-4]) UNAVAILABLE',line)
        if m:
            self.unavailable.add(int(m[1])-1)
            return self.finish([])
        m=re.search(r'G([1-4]).*?STEP=(\d+).*?DOWN=([01])',line)
        if m:
            c,s,v=map(int,m.groups())
            if 1<=s<=12:
                self.seen.add((c-1,s-1))
                return self.finish([{'v':1,'type':'step.set','row':c-1,'step':s-1,'value':v,'scan':self.scanning}])
        m=re.fullmatch(r'P14,([01]{14})',line)
        if m:
            bits=m.group(1);old=self.mega or '0'*14;self.mega=bits
            return [{'v':1,'type':'note.on' if v=='1' else 'note.off','key':(i+1)%14} for i,v in enumerate(bits) if v!=old[i]]
        return []
    def finish(self,events):
        if self.scanning and len(self.seen)+12*len(self.unavailable)==48:
            self.scanning=False
            events.append({'v':1,'type':'hello','scanComplete':True,'unavailable':sorted(self.unavailable)})
        return events
