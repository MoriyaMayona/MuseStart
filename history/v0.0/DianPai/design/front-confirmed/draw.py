from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
im=Image.new('RGB',(1400,1050),'#f7f8f8');d=ImageDraw.Draw(im)
F='C:/Windows/Fonts/msyh.ttc'
def text(x,y,s,n=22):d.text((x,y),s,font=ImageFont.truetype(F,n),fill='#263c48')
def key(x,y,w,h,s,r=9):
 d.rounded_rectangle((x,y,x+w,y+h),r,fill='#fffaf0',outline='#657d89',width=2)
 f=ImageFont.truetype(F,22);b=d.textbbox((0,0),s,font=f)
 d.text((x+(w-b[2])/2,y+(h-b[3])/2-b[1]),s,font=f,fill='#263c48')
text(70,32,'点拍 · 前面板按键确认图',34)
text(70,86,'33枚按键／开关 ＋ 2只旋钮   ·   非尺寸图',22)
d.rounded_rectangle((70,140,1330,925),25,fill='#dce5e9',outline='#9bafb9',width=2)
for i in range(4):key(125+i*72,185,54,48,chr(65+i))
text(125,245,'四枚试听键 / 进阶录鼓',18)
for i in range(8):key(125,290+i*76,95,51,str(i+1))
text(125,860,'和弦 1—7 ＋ 自定义 8',18)
for y,n in [(395,'01'),(690,'02')]:
 key(337,y-108,46,36,'↑')
 d.ellipse((315,y-45,405,y+45),fill='#fffaf0',outline='#657d89',width=3)
 d.line((360,y-36,360,y-15),fill='#263c48',width=4)
 key(337,y+72,46,36,'↓')
 text(425,y-13,'旋钮 '+n,21)
text(300,883,'上下键切换参数类型',18)
key(1180,180,80,80,'语音',27)
key(1197,292,46,36,'↑')
for i in range(6):key(1187,348+i*49,66,36,str(i+1))
key(1197,658,46,36,'↓')
text(1130,711,'六键机械互锁',17)
for y,label,symbol in [(320,'节拍器','拍'),(452,'操作播报','声'),(584,'撤销','撤')]:
 key(1015,y,65,57,symbol,9 if label!='撤销' else 22)
 text(995,y+65,label,17)
text(985,258,'新增三键',18)
# Five functions with bottom aligned to chord key 8.
key(1015,759,65,51,'保存',5)
key(1180,759,65,51,'暂停',14)
key(1015,824,65,51,'导出',10)
key(1097,824,65,51,'录制',24)
d.polygon([(1212,822),(1178,875),(1246,875)],fill='#fffaf0',outline='#657d89',width=2)
text(1188,884,'播放',17)
text(70,961,'试听4 ＋ 和弦8 ＋ 参数切换4 ＋ 互锁选择6 ＋ 翻组2 ＋ 语音1 ＋ 功能5 ＋ 新增3 ＝ 33键',21)
text(70,1002,'六键入门选小节、进阶选乐段；选轨为语音引导的临时模式。翻组范围与旋钮分工待最终确认。',19)
im.save(Path(__file__).parent/'点拍_前面板按键确认.png')

