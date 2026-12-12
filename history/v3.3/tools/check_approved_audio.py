"""Protect the audio files whose listening result the user approved."""
from pathlib import Path
import json,hashlib
root=Path(__file__).resolve().parents[1]
baseline=json.loads((root/'assets/approved-audio-baseline.json').read_text(encoding='utf-8'))
for entry in baseline['files']:
    path=root/entry['file']
    assert path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest()==entry['sha256'], 'Approved audio changed: '+entry['file']
print('PASS',len(baseline['files']),'approved audio source/sample hashes')
