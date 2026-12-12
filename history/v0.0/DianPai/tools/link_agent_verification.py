from pathlib import Path
p=Path('DianPai/docs/V2交付验证.md');s=p.read_text(encoding='utf-8');s='最新教学Agent版见《教学Agent实现与验证.md》，原单步AI机制已被固定课程与工具控制替代。\n\n'+s;p.write_text(s,encoding='utf-8')
