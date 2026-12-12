from pathlib import Path
import runpy,sys
root=Path(__file__).resolve().parent
if '--stable' in sys.argv:
    sys.argv.remove('--stable')
    stable=root/'recovery/stable-20261128'
    sys.path.insert(0,str(stable))
    runpy.run_path(str(stable/'launch.py'),run_name='__main__')
    raise SystemExit(0)
if '--development' in sys.argv:sys.argv.remove('--development')
sys.path.insert(0,str(root/'server'))
runpy.run_path(str(root/'server/app.py'),run_name='__main__')
