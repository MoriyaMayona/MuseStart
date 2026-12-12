from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
P=Path(__file__).resolve().parent
im=Image.new('RGB',(1800,1160),'#f7f8fa');d=ImageDraw.Draw(im)
font='C:/Windows/Fonts/msyh.ttc'
def f(n):return ImageFont.truetype(font,n)
def text(x,y,s,size=24,fill='#243343',anchor='mm'):d.multiline_text((x,y),s,font=f(size),fill=fill,anchor=anchor,align='center',spacing=8)
def box(x,y,w,h,label='',new=False,size=24):
 d.rounded_rectangle((x,y,x+w,y+h),radius=12,fill='#ffffff',outline='#2563a6' if new else '#526171',width=4 if new else 2)
 if label:text(x+w/2,y+h/2,label,size)
 if new:text(x+w/2,y-18,'新增',18,'#2563a6')
text(60,48,'点拍｜面板线框 V2 · 待确认',38,anchor='lm')
text(60,100,'新增：保存、导出、操作播报开关。保留 4×16 矩阵与两只推拉旋钮。',24,anchor='lm')
d.rounded_rectangle((40,150,1760,920),radius=36,fill='#e9edf1',outline='#334455',width=3)
box(72,202,104,664,'按\n住\n说\n话',size=29)
text(124,890,'瞬时长键',18)
box(228,215,115,88,'操作播报',True,23)
text(285,337,'自锁开关',20)
text(285,369,'下沉＝开启',19)
box(390,215,105,88,'节拍器',size=24)
text(442,337,'保持开关',20)
for x,name,line1,line2 in [(635,'拍号','弹起旋转：分子','按下旋转：分母'),(843,'音量／速度','弹起旋转：音量','按下旋转：BPM')]:
 d.ellipse((x-53,205,x+53,311),fill='white',outline='#526171',width=3)
 d.line((x,214,x,241),fill='#334455',width=4)
 text(x,337,name,23);text(x,371,line1,18);text(x,398,line2,18)
text(1115,241,'点拍',47)
box(1483,215,105,88,'保存',True,26)
box(1620,215,105,88,'导出',True,26)
text(1605,337,'两枚瞬时回弹键',20)
box(1014,366,710,56,'盲文说明区 · 保留独立横向阅读路径 · 转写与尺寸待校核',size=20)
for i,label in enumerate(['播放','暂停','从头播放','循环／串联']):box(228+i*123,463,111,69,label,size=22)
d.line((751,451,751,544),fill='#7b8792',width=3)
box(790,463,70,69,'上一组',size=18)
for i in range(6):box(885+i*116,463,100,69,str(i+1),size=27)
box(1597,463,128,69,'下一组',size=21)
text(1260,559,'6 枚乐段键互锁；左右键按 6 个乐段翻组',19)
x0=420;pitch=76;keyw=62
for r,label in enumerate(['开镲','闭镲','拍手','底鼓']):
 y=609+r*66
 box(228,y,159,54,label+'试听',size=23)
 for s in range(16):
  x=x0+s*pitch+(s//4)*13
  box(x,y,keyw,54)
  if r==0:text(x+keyw/2,589,str(s+1),18)
text(1040,890,'64 枚同色自锁鼓点键：弹起＝无鼓点；下沉＝有鼓点；播放时不反复升降',22)
text(60,966,'85 枚独立按键 ＋ 2 只推拉旋钮（共 87 个可操作控件）',27,anchor='lm')
text(60,1015,'① 操作播报开启后：说明本次改变、改变后的数值或状态；关闭后仍确认“播报已关闭”。',23,anchor='lm')
text(60,1060,'② 每次启动首次按语音长键：先介绍布局与旋钮双档功能；介绍完再按住输入，避免边播边收音。',23,anchor='lm')
text(60,1105,'蓝色描边仅标注本轮新增位置，不代表最终配色。该图用于确认布局，不是最终产品效果图。',21,'#526171',anchor='lm')
im.save(P/'点拍_面板线框_V2.png')
