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
txt(1080,75,'WIREFRAME 06',18,muted)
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
# Reflow every component into the newly requested face aspect ratios.
# This second pass redraws primitives, rather than stretching a raster image.
im=Image.new('RGB',(1100*S,2260*S),'#f9f9f7');d=ImageDraw.Draw(im)
txt(100,40,'点拍 · 面板比例与布局',32)
txt(100,94,'V6 / 顶面宽深约 1 : 1.30 · 前面宽高约 1 : 0.78',18,muted)
txt(100,150,'01  顶面',24)
rect(100,195,900,1170,'#e1e4e0','#a7aea8',18,1)
txt(143,222,'自锁矩阵',19);txt(682,222,'旋律键组',19)
for row in range(16):
 y=290+row*60+(row//4)*16
 center(106,y,26,38,str(16-row),13)
 for c in range(4):key(143+c*51,y,38,38,r=5)
for k in range(8):key(834,1225-k*130,121,95,str(k+1),8)
for k in range(7):key(694,1160-k*130,121,95,str(k+9),8)
txt(143,1320,'64键 / 每四排分组',16,muted)
txt(694,1320,'15键 / 8＋7错位双列',16,muted)
txt(100,1400,'02  前面',24)
rect(100,1440,900,702,'#e1e4e0','#a7aea8',18,1)
for c in range(4):key(143+c*55,1485,42,38,chr(65+c),6)
for k in range(8):key(143,1575+k*62,72,46,str(k+1),7)
for y,num in [(1690,'01'),(1960,'02')]:
 arrow(294,y-104)
 ellipse(280,y-39,76,76)
 ln([(318,y-31),(318,y-15)],ink,3)
 arrow(294,y+60,False)
 txt(373,y-12,'旋钮 '+num,15,muted)
key(889,1485,62,62,r=22)
rect(913,1497,14,24,None,ink,7)
ln([(906,1511),(906,1521),(913,1528),(927,1528),(934,1521),(934,1511)])
ln([(920,1528),(920,1537),(912,1537),(928,1537)])
txt(825,1504,'语音',16,muted)
arrow(896,1575)
for k in range(6):key(896,1631+k*37,48,28,str(k+1),5)
arrow(896,1860,False)
txt(826,1722,'乐段',16,muted)
# Original two staggered columns, unchanged control ordering.
key(782,1931,52,34,r=4)
rect(798,1937,20,22,None,ink,2)
ln([(802,1937),(802,1945),(814,1945),(814,1937)])
rect(803,1950,10,7,None,ink,1)
txt(725,1936,'保存',16,muted)
d.polygon([(808*S,1980*S),(834*S,1992*S),(834*S,2006*S),(808*S,2018*S),(782*S,2006*S),(782*S,1992*S)],fill='white',outline=ink,width=2*S)
ln([(808,2009),(808,1988),(801,1995),(808,1988),(815,1995)])
txt(725,1987,'导出',16,muted)
key(782,2035,52,20,r=10);ellipse(804,2041,8,8,ink)
txt(725,2034,'录制',16,muted)
key(896,1963,48,36,r=10)
ln([(914,1972),(914,1990)],ink,3);ln([(926,1972),(926,1990)],ink,3)
txt(953,1970,'暂停',15,muted)
d.polygon([(920*S,2015*S),(896*S,2055*S),(944*S,2055*S)],fill='white',outline=ink,width=2*S)
txt(953,2027,'播放',15,muted)
txt(143,2098,'试听 / 和弦 / 双旋钮',16,muted)
txt(100,2180,'功能位置及五键顺序保留；适配新面板比例重排尺寸与间距。',17,muted)
txt(100,2215,'概念比例图，尚未标注实体加工尺寸。',17,muted)
im.resize((1100,2260),Image.Resampling.LANCZOS).save(O/'点拍_面板线框_V6.png')



