from pathlib import Path
import json
R=Path(__file__).parent
catalog=json.loads((R/'static/sample-catalog.json').read_text(encoding='utf-8'));ids=list(catalog)
s=(R/'upgrade_samples.py').read_text(encoding='utf-8');exec(s[s.index("p=R/'static/tools.json'"):])
