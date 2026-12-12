from pathlib import Path
from html import escape
O=Path(__file__).parent
parts=['<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="1440" viewBox="0 0 1100 1440"><rect width="1100" height="1440" fill="#f8fafb"/>']
def text(x,y,s,size=18):parts.append(f'<text x="{x}" y="{y}" font-size="{size}" fill="#243b4a" font-family="Microsoft YaHei,sans-serif">{escape(s)}</text>')
def rect(x,y,w,h,fill='#fff',stroke='#6a808c',r=8):parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{stroke}" stroke-width="2"/>')
digits={'1':[1],'2':[1,2],'3':[1,4],'4':[1,4,5],'5':[1,5],'6':[1,2,4],'7':[1,2,4,5],'8':[1,2,5],'9':[2,4],'0':[2,4,5]}
def braille(n,x,y,angle):
 cells=[[3,4,5,6]]+[digits[c]for c in str(n)]
 # Draw standard reading-face cells first, rotate complete string; never mirror.
 width=(len(cells)-1)*22+8
 parts.append(f'<g transform="translate({x} {y}) rotate({angle}) translate({-width/2} -8)">')
 for i,points in enumerate(cells):
  for dot in points:
   col=0 if dot<=3 else 1;row=(dot-1)%3
   parts.append(f'<circle cx="{i*22+col*8}" cy="{row*8}" r="2.5" fill="#243b4a"/>')
 parts.append('</g>')
text(80,46,'点拍 · 顶面盲文位置校核图',30)
text(80,82,'12×4矩阵 / 14琴键 / 第8键中央C；所有数字均包含数号',18)
rect(80,120,900,1170,'#dce4e8','#8a9da8',18)
for i in range(12):
 y=200+i*66
 braille(i+1,110,y+18,90)
 for c in range(4):rect(151+c*46,y,34,36)
 text(342,y+24,str(i+1),14)
for i in range(14):
 y=200+i*56;degree=i%7+1
 rect(670,y,270,47,'#f7f4eb','#147d7b' if i==7 else '#6a808c',8)
 braille(degree,708,y+23,-90)
 text(748,y+29,str(degree),22)
 text(790,y+29,('CDEFGAB'[i%7]+('3'if i<7 else '4'))+('  中央C'if i==7 else ''),16)
text(140,1170,'矩阵编号：从上到下1—12',18)
text(140,1205,'左侧标记：整串顺时针90°，面向产品左侧',17)
text(540,1245,'琴键标记：整串逆时针90°，面向产品右侧',17)
text(80,1340,'这是数字盲文，不是盲文乐谱；音区另以音名与触觉主音标记区分。',17)
text(80,1375,'点位与方向为校核依据；实物点径、点高、间距需按最终尺寸校核。',17)
parts.append('</svg>');(O/'顶面盲文精确点位校核.svg').write_text(''.join(parts),encoding='utf-8')
rows=['# 点拍数字盲文校核','数字数号：3456。每个独立编号前置数号。','标准读取面：左列1/2/3，右列4/5/6。','左侧整串顺时针90度，琴键整串逆时针90度；不镜像。','来源：https://brailleauthority.org/signage/index.html','', '|数字|点位（前置3456）|','|---|---|']
for n in range(1,13):rows.append(f'|{n}|'+ ' / '.join(''.join(map(str,digits[c]))for c in str(n))+'|')
rows+=['','琴键从上至下C3 D3 E3 F3 G3 A3 B3 C4 D4 E4 F4 G4 A4 B4，第8键中央C。','生成产品图的盲文存在失真，仅为外观示意；以SVG点位为准。SVG不是已完成实体尺寸规范验证。']
(O/'盲文校核说明.md').write_text('\n'.join(rows),encoding='utf-8')
