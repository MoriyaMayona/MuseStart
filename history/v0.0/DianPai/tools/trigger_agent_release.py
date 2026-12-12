from pathlib import Path
p=Path('DianPai/DianPaiUnity/Assets/DianPai/Editor/DianPaiBuildRequest.cs');s=p.read_text(encoding='utf-8');s+='\n// Persisted teaching agent release.\n';p.write_text(s,encoding='utf-8')
