"""Test harness starts the same production launch entry with no cloud credentials."""
import os,sys,runpy
from pathlib import Path
os.environ.pop('DOUBAO_API_KEY',None)
os.environ.pop('ARK_API_KEY',None)
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
sys.argv=['launch.py','--port','0']
runpy.run_path(str(Path(__file__).resolve().parents[1]/'launch.py'),run_name='__main__')

