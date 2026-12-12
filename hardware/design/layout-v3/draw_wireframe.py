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
txt(1080,75,'WIREFRAME 03',18,muted)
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
arrow(1181,1370)
for k in range(6): key(1170,1430+k*55,70,43,str(k+1),7)
arrow(1181,1770,False)
txt(1078,1555,'乐段',18,muted)
# Two-column action cluster aligned to right-hand bank.
for x,y in [(1058,1850),(1170,1850),(1058,1930),(1170,1930)]:
 pass
key(1058,1850,62,56,r=5)
rect(1076,1864,26,27,None,ink,2);ln([(1081,1864),(1081,1874),(1096,1874),(1096,1864)]);rect(1082,1882,14,9,None,ink,1)
ellipse(1170,1850,62,56);ellipse(1194,1869,14,14,ink)
key(1058,1930,62,56,r=14)
ln([(1089,1969),(1089,1944),(1080,1953),(1089,1944),(1098,1953)]);ln([(1076,1967),(1076,1973),(1102,1973),(1102,1967)])
# Separate pause and triangle play silhouettes, arranged adjacent to control bank.
key(1170,1930,62,56,r=13)
ln([(1194,1946),(1194,1970)],ink,4);ln([(1208,1946),(1208,1970)],ink,4)
txt(976,1867,'保存',17,muted);txt(1239,1867,'录制',17,muted)
txt(976,1947,'导出',17,muted);txt(1239,1947,'暂停',17,muted)
# Play remains directly above transport group, distinct physical triangle.
d.polygon([(1058*S,1756*S),(1058*S,1810*S),(1116*S,1783*S)],fill='white',outline=ink,width=2*S)
txt(976,1770,'播放',17,muted)
txt(100,2040,'布局保留：左侧输入、右侧控制、中部留空。按键尺寸、圆角与间距按统一规则重绘。',19,muted)
txt(100,2080,'概念线框，非加工尺寸；触觉辨识与实际操作距离需实体小样验证。',19,muted)
im.resize((1400,2140),Image.Resampling.LANCZOS).save(O/'点拍_面板线框_V3.png')
