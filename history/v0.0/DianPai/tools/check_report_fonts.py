from pathlib import Path
from pypdf import PdfReader
from docx import Document
from fontTools.ttLib import TTCollection
p=Path('DianPai/交付/设计报告/点拍鼓点模块设计报告.pdf')
r=PdfReader(p)
print(r.pages[6].extract_text()[:100].encode('unicode_escape').decode())
d=Document(p.with_suffix('.docx'))
print(d.styles['Heading 1'].element.xml)
for fname in ['msyh.ttc','simhei.ttf']:
 f=Path('C:/Windows/Fonts')/fname
 if fname.endswith('ttc'): font=TTCollection(str(f)).fonts[0]
 else:
  from fontTools.ttLib import TTFont
  font=TTFont(str(f))
 print(fname,[(x.nameID,x.toUnicode()) for x in font['name'].names if x.nameID in [1,2] and x.langID==1033][:4])
