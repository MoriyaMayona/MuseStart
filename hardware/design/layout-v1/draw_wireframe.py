from PIL import Image, ImageDraw, ImageFont
from pathlib import Path

OUT=Path(__file__).parent
im=Image.new('RGB',(1800,1680),'white')
d=ImageDraw.Draw(im)
font='C:/Windows/Fonts/msyh.ttc'
def text(x,y,s,size=24,fill='#222222'):
    d.text((x,y),s,font=ImageFont.truetype(font,size),fill=fill)
def box(x,y,w,h,label='',radius=8):
    d.rounded_rectangle((x,y,x+w,y+h),radius=radius,outline='#222222',width=3)
    if label:
        f=ImageFont.truetype(font,22)
        b=d.textbbox((0,0),label,font=f)
        d.text((x+(w-b[2])/2,y+(h-b[3])/2-3),label,font=f,fill='#222222')
text(80,35,'点拍 / 顶面与前面展开线框 V1',40)
text(80,100,'依据草图整理 · 非尺寸图 · 上下两图的左、右分区保持对应',24)
text(80,165,'01  顶面 / 俯视',30)
box(80,220,1640,540,radius=20)
d.line((1100,240,1100,740),fill='#777777',width=2)
text(110,245,'左侧：16列 × 4行自锁矩阵',25)
for r in range(4):
    for c in range(16):
        x=125+c*56+(c//4)*14
        y=335+r*82
        box(x,y,43,57,radius=5)
for c in range(16):
    text(132+c*56+(c//4)*14,300,str(c+1),17)
text(130,695,'四列一组；共64键',21)
text(1130,245,'右侧：15个等形琴键 / 8＋7',25)
for r,n in [(0,7),(1,8)]:
    for c in range(n):
        x=1135+c*69+(34 if r==0 else 0)
        box(x,340+r*145,58,120,str(c+9 if r==0 else c+1),5)
text(1130,695,'同色、无黑白键区别；数字为位置编号',19)
text(80,815,'02  前面 / 正视',30)
box(80,875,1640,620,radius=20)
d.line((1100,895,1100,1475),fill='#777777',width=2)
text(110,900,'左侧：试听、和弦与双旋钮',25)
for c in range(4):
    box(125+c*105,955,78,62,chr(65+c))
text(125,1027,'4枚试听键，对应矩阵四行',20)
for r in range(8):
    box(130,1070+r*45,65,39,str(r+1),4)
text(215,1080,'和弦键',22)
text(215,1115,'8枚竖排',20)
for y,name,desc in [(1130,'旋钮 1','功能待定：和弦 / 调性等'),(1350,'旋钮 2','功能待定：音量 / 速度等')]:
    box(440,y-32,55,58,'<')
    d.ellipse((530,y-58,650,y+62),outline='#222222',width=4)
    d.line((590,y-48,590,y-20),fill='#222222',width=5)
    box(685,y-32,55,58,'>')
    text(785,y-30,name,25)
    text(445,y+78,'左右键切换该旋钮调节的功能',20)
    text(785,y+10,desc,17)
text(1130,900,'右侧：语音、乐段与作品操作',25)
# Differentiated physical outlines; symbols are schematic rather than accessibility claims.
box(1140,965,120,105,'语音',38)
d.line((1200,983,1200,1005),fill='#222222',width=4)
box(1300,965,160,68,'<  乐段')
box(1490,965,160,68,'乐段  >')
text(1300,1045,'前 / 后乐段',19)
d.polygon([(1150,1120),(1225,1165),(1150,1210)],outline='#222222',width=4)
text(1140,1220,'播放',20)
box(1280,1120,85,85,'Ⅱ',20)
text(1300,1220,'暂停',20)
box(1420,1120,85,85,'■',3)
text(1420,1220,'保存',20)
d.polygon([(1590,1117),(1645,1149),(1645,1200),(1590,1230),(1535,1200),(1535,1149)],outline='#222222',width=3)
text(1560,1155,'↑',30)
text(1570,1240,'导出',20)
for x,label,symbol in [(1140,'录制*','●'),(1310,'撤回*','撤回'),(1480,'查询*','?')]:
    box(x,1310,125,70,symbol,24)
    text(x+25,1390,label,20)
text(80,1540,'说明：前面右侧的录制 / 撤回 / 查询为建议占位（*），其余按你的描述配置。',23)
text(80,1580,'旋钮各配独立左、右切换键；8枚和弦键按本次草图保留，不额外增加自定义键。',23)
text(80,1620,'形状与图标仅表达布局意图；最终触感、尺寸、间距与功能分配另行确认。',23)
im.save(OUT/'点拍_顶面与前面线框_V1.png')

