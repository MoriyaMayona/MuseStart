from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
out=Path(__file__).parent
im=Image.new('RGB',(1200,2180),'#f5f5f5'); d=ImageDraw.Draw(im)
font='C:/Windows/Fonts/msyh.ttc'
def t(x,y,s,n=24): d.text((x,y),s,font=ImageFont.truetype(font,n),fill='#222222')
def b(x,y,w,h,s='',r=5):
 d.rounded_rectangle((x,y,x+w,y+h),r,fill='white',outline='#333333',width=3)
 if s:
  f=ImageFont.truetype(font,23); q=d.textbbox((0,0),s,font=f)
  d.text((x+(w-q[2])/2,y+(h-q[3])/2-3),s,font=f,fill='#222222')
t(100,30,'点拍 · 面板线框 V2',36)
t(100,85,'按最新位置参考图重排 / 非尺寸图',22)
t(100,135,'顶面 · 俯视',28)
d.rectangle((100,185,1100,1085),fill='#d9d9d9')
for row in range(16):
 y=245+row*47
 t(135,y+4,str(16-row),17)
 for c in range(4): b(175+c*61,y,43,32)
# 15 equal keys arranged as two vertical banks, increasing from front to rear.
for k in range(8): b(960,975-k*94,120,78,str(k+1))
for k in range(7): b(810,928-k*94,130,78,str(k+9))
t(140,1035,'4列 × 16排',20)
t(780,1035,'等形琴键 · 8＋7',20)
t(100,1120,'前面 · 正视',28)
d.rectangle((100,1170,1100,2070),fill='#d9d9d9')
for c in range(4): b(145+c*67,1210,52,48,chr(65+c))
t(145,1270,'四枚试听键',19)
for k in range(8): b(145,1325+k*70,92,55,str(k+1))
t(145,1900,'和弦键',20)
for y in [1420,1750]:
 b(350,y-115,40,40,'↑')
 d.ellipse((325,y-55,415,y+35),fill='white',outline='#333333',width=3)
 d.line((380,y-10,405,y-10),fill='#333333',width=4)
 b(350,y+65,40,40,'↓')
t(285,1935,'双旋钮＋上下切换键',19)
b(975,1210,90,90,'语音',30)
b(995,1380,52,48,'↑')
for k in range(6): b(985,1450+k*49,70,39,str(k+1))
b(995,1760,52,48,'↓')
t(840,1420,'乐段选择',19)
# Remaining controls stay in the lower right, with the same relative grouping as reference.
b(905,1830,48,48,'保存',3)
d.polygon([(929,1895),(955,1910),(955,1940),(929,1955),(903,1940),(903,1910)],fill='white',outline='#333333',width=3)
t(917,1910,'↑',22)
t(817,1913,'导出',18)
b(1000,1870,50,50,'Ⅱ',12)
d.polygon([(1003,1990),(1048,1990),(1025,1946)],fill='white',outline='#333333',width=3)
t(1060,1880,'暂停',16)
t(1060,1950,'播放',16)
b(905,1990,65,30,'●',12)
t(810,1990,'录制*',18)
t(100,2100,'* 录制键沿用上一版建议；其余按最新参考图位置重排。',21)
t(100,2135,'灰色分别表示顶面和前面；中间留空，旋钮切换键改为上下布置。',21)
im.save(out/'点拍_顶面与前面线框_V2.png')
