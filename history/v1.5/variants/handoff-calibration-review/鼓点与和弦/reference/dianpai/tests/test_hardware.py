import sys, unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from hardware import Bridge
from serial_adapters import LegacyInput

class HardwareStateTests(unittest.TestCase):
    def test_final_pin_order_press_and_release_are_paired(self):
        for bit in range(14):
            adapter=LegacyInput();adapter.parse('P14,'+'0'*14)
            bits=['0']*14;bits[bit]='1'
            press=adapter.parse('P14,'+''.join(bits))
            release=adapter.parse('P14,'+'0'*14)
            self.assertEqual(press,[{'v':1,'type':'note.on','key':(bit+1)%14}])
            self.assertEqual(release,[{'v':1,'type':'note.off','key':(bit+1)%14}])
            self.assertEqual(adapter.parse('P14,'+'0'*14),[])
    def test_real_held_notes_survive_browser_refresh_and_clear_on_disconnect(self):
        bridge=Bridge()
        for key in [0,7]:bridge.ingest({'v':1,'type':'note.on','key':key},'COM8')
        self.assertEqual(bridge.notes['COM8'],{0,7})
        bridge.ingest({'v':1,'type':'note.off','key':0},'COM8')
        self.assertEqual(bridge.notes['COM8'],{7})
        bridge.ingest({'v':1,'type':'hello','disconnected':True},'COM8')
        self.assertEqual(bridge.notes['COM8'],set())
    def test_injected_device_names_cannot_become_physical_evidence(self):
        bridge=Bridge()
        bridge.ingest({'v':1,'type':'note.on','key':7,'device':'COM8'},'test')
        self.assertEqual(bridge.notes,{})
if __name__=='__main__':unittest.main()
