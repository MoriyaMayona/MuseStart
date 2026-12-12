from pathlib import Path
p=Path('DianPai/tools/build_design_report.py');s=p.read_text(encoding='utf-8');needle="core=doc.core_properties;";idx=s.index(needle);s=s[:idx]+'''# Explicit Simplified Chinese fonts and language; strip theme font substitutions.
for style in doc.styles:
 if style.type in (1,2):
  pr=style.element.get_or_add_rPr()
  rf=pr.find(qn('w:rFonts'))
  if rf is None:rf=OxmlElement('w:rFonts');pr.insert(0,rf)
  for key in list(rf.attrib):
   if 'theme' in key.lower():del rf.attrib[key]
  rf.set(qn('w:eastAsia'),'SimHei' if style.name in ['Title','Subtitle','Heading 1','Heading 2'] else 'SimSun')
  lang=pr.find(qn('w:lang'))
  if lang is None:lang=OxmlElement('w:lang');pr.append(lang)
  lang.set(qn('w:val'),'zh-CN');lang.set(qn('w:eastAsia'),'zh-CN')
for part_root in [doc.element,sec.header._element,sec.footer._element]:
 for run in part_root.iter(qn('w:r')):
  pr=run.find(qn('w:rPr'))
  if pr is None:pr=OxmlElement('w:rPr');run.insert(0,pr)
  lang=pr.find(qn('w:lang'))
  if lang is None:lang=OxmlElement('w:lang');pr.append(lang)
  lang.set(qn('w:val'),'zh-CN');lang.set(qn('w:eastAsia'),'zh-CN')
''' +s[idx:];p.write_text(s,encoding='utf-8')
