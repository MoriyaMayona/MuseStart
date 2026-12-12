import sys, unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from hardware import Bridge, validate

class HardwareTests(unittest.TestCase):
    def test_two_devices_and_dedup(self):
        b=Bridge()
        e={'v':1,'device':'mega','session':'boot1','seq':1,'type':'step.set','row':3,'step':0,'value':1}
        self.assertFalse(b.ingest(e).get('duplicate',False))
        self.assertTrue(b.ingest(e)['duplicate'])
        b.ingest({**e,'device':'esp32'})
        self.assertEqual(len(b.events),2)
        b.ingest({**e,'session':'boot2'})
        self.assertEqual(len(b.events),3)
    def test_validation(self):
        for e in [{'v':1,'type':'step.set','row':4,'step':0,'value':1},{'v':1,'type':'note.on','key':15},{'v':1,'type':'encoder','index':0,'delta':100},{'v':1,'type':'snapshot','cells':'0'*63}]:
            with self.assertRaises(ValueError):validate(e)
        validate({'v':1,'type':'snapshot','cells':'0'*64})
        validate({'v':1,'type':'note.off','key':14})
        validate({'v':1,'type':'section.select','index':5})

if __name__=='__main__':unittest.main()
