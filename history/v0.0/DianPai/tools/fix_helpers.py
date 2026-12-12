from pathlib import Path
for p in Path('DianPai/DianPaiUnity/Assets/StreamingAssets/DianPai').glob('*.ps1'):
 s=p.read_text(encoding='utf-8-sig');p.write_text(s,encoding='utf-8-sig')
