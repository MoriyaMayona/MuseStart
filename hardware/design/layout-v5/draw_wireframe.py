from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
O=Path(__file__).parent; S=2
im=Image.new('RGB',(1400*S,2140*S),'#f9f9f7'); d=ImageDraw.Draw(im)
ink='#303634'; muted='#707873'; line='#a7aea8'
def rect(x,y,w,h,fill=None,outline=ink,r=8,width=2):
 d.rounded_rectangle(tuple(int(v*S) for v in (x,y,x+w,y+h)),int(r*S),fill=fill,outline=outline,width=width*S)
def txt(x,y,s,n=20,color=ink):
 d.text((x*S,y*S),s,font=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',n*S),fill=color)
def center(x,y,w,h,s,n=20):
 f=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',n*S); z=d.textbbox((0,0),s,font=f)
 d.text(((x+w/2)*S-(z[2]-z[0])/2,(y+h/2)*S-(z[3]-z[1])/2-z[1]),s,font=f,fill=ink)
def key(x,y,w=48,h=48,s='',r=8):
 rect(x,y,w,h,'#ffffff',ink,r); center(x,y,w,h,s)
def ln(points,c=ink,w=2): d.line([(int(x*S),int(y*S)) for x,y in points],fill=c,width=w*S)
def ellipse(x,y,w,h,fill='white',outline=ink,width=2):
 d.ellipse((x*S,y*S,(x+w)*S,(y+h)*S),fill=fill,outline=outline,width=width*S)
def arrow(x,y,up=True):
 key(x,y,48,40,r=9)
 ln([(x+17,y+23 if up else y+17),(x+24,y+16 if up else y+24),(x+31,y+23 if up else y+17)])
txt(100,50,'点拍',42);txt(100,110,'面板布局 / 对齐与比例优化',25)
txt(1080,75,'WIREFRAME 05',18,muted)
ln([(100,160),(1300,160)],line,1)
txt(100,192,'01  顶面',27);txt(1050,202,'俯视 · 前缘在下',18,muted)
rect(100,250,1200,830,'#e1e4e0','#a7aea8',22,1)
# Matching margins and aligned region headings.
txt(150,282,'自锁矩阵',21);txt(945,282,'旋律键组',21)
for row in range(16):
 y=340+row*39+(row//4)*13
 center(112,y,30,30,str(16-row),13)
 for c in range(4): key(150+c*49,y,30,30,r=5)
for k in range(8): key(1092,934-k*82,138,64,str(k+1),8)
for k in range(7): key(935,893-k*82,138,64,str(k+9),8)
txt(150,1035,'64键 / 每四排留组间距',17,muted)
txt(935,1035,'15键 / 同形、同色',17,muted)
txt(100,1120,'02  前面',27);txt(1050,1130,'正视 · 左右对应顶面',17,muted)
rect(100,1178,1200,830,'#e1e4e0','#a7aea8',22,1)
txt(150,1210,'试听与和弦',21);txt(1040,1210,'控制区',21)
for c in range(4): key(150+c*60,1260,46,46,chr(65+c),7)
for k in range(8): key(150,1360+k*66,94,50,str(k+1),8)
for y,num in [(1465,'01'),(1775,'02')]:
 arrow(359,y-106)
 ellipse(337,y-36,92,92)
 ln([(383,y-25),(383,y-7)],ink,3)
 arrow(359,y+86,False)
 txt(455,y-8,'旋钮 '+num,17,muted)
key(1170,1260,70,70,r=25)
# microphone pictogram
rect(1197,1274,16,27,None,ink,8)
ln([(1190,1290),(1190,1300),(1197,1308),(1213,1308),(1220,1300),(1220,1290)])
ln([(1205,1308),(1205,1318),(1196,1318),(1214,1318)])
txt(1078,1284,'语音',18,muted)
arrow(1181,1360)
for k in range(6): key(1181,1416+k*43,48,32,str(k+1),6)
arrow(1181,1670,False)
txt(1078,1525,'乐段',18,muted)
# Restore original staggered arrangement: save/export/record left; pause/play right.
# Left column starts 34px below section navigation; bottom equals chord key 8 (1872).
key(1058,1744,56,40,r=5)
rect(1075,1752,22,24,None,ink,2)
ln([(1079,1752),(1079,1761),(1093,1761),(1093,1752)])
rect(1080,1767,12,8,None,ink,1)
txt(991,1752,'保存',17,muted)
# Export retains its original hexagonal silhouette.
d.polygon([(1086*S,1800*S),(1114*S,1812*S),(1114*S,1830*S),(1086*S,1842*S),(1058*S,1830*S),(1058*S,1812*S)],fill='white',outline=ink,width=2*S)
ln([(1086,1831),(1086,1810),(1079,1817),(1086,1810),(1093,1817)])
txt(991,1810,'导出',17,muted)
# Record remains a horizontal capsule below export.
key(1058,1852,56,20,r=10)
ellipse(1082,1858,8,8,ink)
txt(991,1850,'录制',17,muted)
# Pause above play, in the right column under section keys.
key(1181,1775,48,40,r=12)
ln([(1199,1786),(1199,1805)],ink,3)
ln([(1211,1786),(1211,1805)],ink,3)
txt(1240,1784,'暂停',17,muted)
d.polygon([(1205*S,1830*S),(1181*S,1872*S),(1229*S,1872*S)],fill='white',outline=ink,width=2*S)
txt(1240,1846,'播放',17,muted)
txt(100,2040,'布局保留：左侧输入、右侧控制、中部留空。按键尺寸、圆角与间距按统一规则重绘。',19,muted)
txt(100,2080,'概念线框，非加工尺寸；触觉辨识与实际操作距离需实体小样验证。',19,muted)
im.resize((1400,2140),Image.Resampling.LANCZOS).save(O/'点拍_面板线框_V5.png')



