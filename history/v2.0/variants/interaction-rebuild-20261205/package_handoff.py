from pathlib import Path
import shutil,zipfile,hashlib,json,datetime,re
root=Path.cwd();out=root.parent/'点拍_网页程序与教学交接_20261205';out.mkdir(exist_ok=True)
app=out/'程序';app.mkdir(exist_ok=True)
files=['index.html','server.py','launch.py','requirements.txt','studio_config.py','studio_tools.py','doubao.py','ark_chat.py','启动工作台.bat']
for name in files:shutil.copy2(root/name,app/name)
for name in ['css','js','static','vendor','firmware']:
 shutil.copytree(root/name,app/name,dirs_exist_ok=True,ignore=shutil.ignore_patterns('__pycache__','*.pyc','*.log','.DS_Store'))
(app/'docs').mkdir(exist_ok=True)
for name in ['豆包产品知识.md','鼓点独立音轨与三四拍教学_20261205.md','曲库与历史作品使用说明_20261205.md','入门乐理与三轨改编后续实施计划_20261205.md']:
 if (root/'docs'/name).exists():shutil.copy2(root/'docs'/name,app/'docs'/name)
for name in ['单ESP全部MCP说明.md','最新接线依据_20261203.md']:
 shutil.copy2(root/name,app/name)
(root/'docs'/'教学与体验交互流程_交接版_20261205.md').write_text('''# 点拍：教学与体验交互流程交接
日期：2026-12-05。本说明对应本交接包的实际代码；不以早期设计稿代替当前实现。

## 1. 产品与用户
面向对音乐感兴趣、缺少系统乐理基础的视障初学者。通过听觉、实体键及旋钮探索旋律、节奏和和声，逐步制作自己的简单作品。网页可在不连接硬件时演示。低视力界面采用黑白主体，矩阵行保留对应颜色；信息同时用文字、控件标签和语音表达。
不把专业演奏、完整编曲或考级作为当前验收承诺。助手可解释、定位和建议，但教学保存与阶段切换由本地状态机负责。

## 2. 运行与交付边界
安装Python 3.12或更新版本。解压后双击程序/启动工作台.bat；保留命令行窗口。默认地址以命令行输出为准，通常为http://127.0.0.1:8765/；需要固定演示端口可在程序目录执行python launch.py --port 8791 --open。不要直接双击index.html，不要使用file协议。
服务仅监听本机。vendor带websockets依赖，缺失时启动器会尝试按requirements.txt安装。音色数据已随static目录打包，不需另外下载雅马哈音色。
本包不含.env、.local语音密钥、日志、浏览器学习数据和个人历史作品。换电脑后在网页“作品与设置”中自行配置豆包服务凭据。普通文字指令、网页演奏、音轨试听可独立验证；云端语音需要可用账号、权限和网络。
学习与作品保存在浏览器本地；换域名、端口或浏览器可能看不到原记录。移交个人作品请在原浏览器逐个导出JSON，再在新环境导入。本包不会自动复制浏览器数据。

## 3. 体验入口与空间说明
入口有继续学习、重新开始、自由演奏及阶段演示。重新开始归档原学习，不删除已命名作品。阶段演示不计入正式学习进度。
主界面按实体表面分组：左侧和弦与调性，上面鼓点与旋律，前面拍号、音量、速度、助手、录制和播放暂停。拍号旋钮已移到前面音量/速度左侧。最终实体定位以实物与接线说明为准，不能仅凭网页位置推断实体距离。
14琴键从用户左到右为两个七音组，初始C3到B4；主音/调式改变时实际音高改变。唱名、音名与键号需区分。普通自由弹奏不应每键长篇播报；教学/明确求助时启用简短反馈。
首次进入矩阵教学才说明4行8列：行区分鼓声，列是时间。自锁矩阵不能由网页自动抬起，实体与图案不一致时引导触摸高低并复位，不声称软件已改变实体状态。

## 4. 建议现场体验顺序
A. 自由探索1分钟：任选琴键、和弦、鼓点，确认声音；演示风格、音色、音量和速度。可以随时问“我在哪里”或重听提示。
B. 新建学习：先节拍跟弹，再旋律；完整教学耗时较长，演示可用阶段入口跳转，但必须说明示范占位与用户录音的区别。
C. 鼓点：预设比较、矩阵逐行编辑、三四拍比较、独立保存。
D. 和弦：理解组合音、稳定与张力，跟随旋律尝试和弦并分组记录。
E. 三轨合奏：保存当前作品，分别静音或变换风格，比较变化；导出JSON备份。
F. 扩展曲库：试听传统旋律入门编配，分别开启旋律/鼓点/和弦，感受组合关系。

## 5. 节拍入门
新学习先说明拍是均匀脉搏、时值是持续长度，四四拍每小节四拍。任选同一琴键跟节拍器按下。当前判定取最近8个连续拍点，至少6次起音在容差内；容差为200毫秒与0.35拍两者中的较小值。该数值是待人因测试参数，不是教学有效性研究结论。
判定稳定后肯定并停止练习，询问进入旋律，用户说“下一步”或按播放才进入。可说“跳过节拍练习”；进度恢复或退出不应重复启动多个计时器。当前只检测起音时机，不代表已学会音符保持时长。

## 6. 旋律教学
两首核心曲目：小星星12小节、欢乐颂16小节。先听当前小节示例，结束后报各音唱名与对应键号；再录制。录制保留节拍器，琴键简短反馈如“12，嗦”。
听示范→录制键→预备拍→演奏→结束自动/手动回听→播放键保存并继续；录制键重来。回听应是刚才实际演奏，不用预设代替。音高顺序有基础正误反馈，弹错可再试，也可保留自己的版本。
前4小节完整说明，第5小节询问是否简短提示。之后按1、2、4、8小节一组逐步连奏；2/4小节轮次询问是否保留报键和录制说明。
可说“回放所有已录片段”“修改第3小节”，只替换指定小节，不必从第一节重录。曲尾有不足整组的片段时按剩余小节处理。全曲回听结束询问是否进入鼓点，得到同意再切换。

## 7. 鼓点教学
先听鼓点单轨，提示“可以将鼓点与刚刚演奏的旋律一起播放看看，请说一起播放”。一起播放从第一小节同一音频时钟开始，循环整首；缺失旋律使用示范补位时必须说明，不能假称是用户演奏。
前三预设键选择已有节奏，第4进入手动矩阵；没有实体示范键，示范由语音或网页触发。
矩阵按底鼓→拍手/军鼓→闭镲累积练习，说“检查矩阵”通过后进入下一行；不匹配则指明位置。可自由尝试，不把模板当唯一允许答案。
四四拍模板：底鼓第1/5列，拍手第3/7列，闭镲1—8列。三四拍模板：底鼓第1列，拍手第3/5列，闭镲1—6列，7/8列不使用。每拍两个位置，先听强弱分组再讲拍号；三拍不是把四拍单纯加速。
录制键开始记录当前鼓点配置，允许选预设、转旋钮和矩阵编辑；再次按录制结束，播放键确认保存。保存的是配置及生成事件，不是麦克风录音，不覆盖旋律。重录新版在确认前保留旧版。
保存后回顾拍号，邀请切换与追问；说“下一步”进入和弦，不再强制卡在矩阵检查。

## 8. 和弦教学
先解释和弦是几个音组合，可以一起或依次弹。稳定、融合与紧张是听觉效果，张力不等于错误。再以“回家”比喻主音，引出调性关系；邀请转动主音/调式并在琴键与和弦键比较。
8键主要为当前调内和弦，第8键按当前自定义设置解释。建议是参考，不能把任意调式的第8键都叫G7。先比较第1、第5再回第1键，再尝试其他答案。
按全曲逐小节、2小节、4小节分组练习；每轮后留一小节只有节拍器的休止，再重复。录制时按顺序换和弦，保存只替换和弦轨。示范指令在此阶段不应跳回旋律教程。
目前参考建议来自已有编配，专业伴奏沿用既有风格规则；助手不得自由编造不存在的硬件键。休止间隔用于练习，不写进作品。

## 9. 乐理与改编
语音入口：“乐理课程”“学习时值”“学习拍号”“学习音程”“学习音级”“学习和弦构成”“学习和弦变化”“学习移调与转调”“改编工作坊”。支持下一课、重听本课、退出乐理。
当前是8节概念讲解及操作建议，不是完整听辨题库，也不代表达到乐理六级。每次先听或操作，再解释一个概念，邀请追问；后续开发应增加听辨、动手和迁移任务。
改编先保存原版，然后一次只改一种因素：音色→鼓点律动→和弦演奏方式→主音，分别对比。旋律、鼓点、和弦可各自重录；三轨候选确认前不能覆盖旧版。当前尚未实现预设逐音改编训练和完整自动评估。

## 10. 曲库、作品与交接数据
“曲库与历史作品”可在主界面或教学控制区打开。新增两只老虎、玛丽有只小羊、伦敦桥，每首8小节，为传统旋律入门编配，不是下载的商业录音，也不进入核心教学进度。分轨勾选试听，沿用当前风格/音色/速度，以C大调四四拍播放。
填写作品名保存；每次新快照。历史作品可试听、载入继续编辑、导出JSON。载入前归档草稿，存在待确认录制则先处理。导入只加入列表，不自动替换当前工程。格式校验失败不得改写已有列表。
语音：打开曲库、列出历史作品、试听两只老虎、载入第1个作品、试听第1个作品、导出第1个作品、关闭曲库。当前序号识别采用阿拉伯数字，ASR需转为数字；未成功时可用网页选择。
JSON包含音符、和弦事件、鼓点配置、音乐参数与教学快照；可恢复编辑，不等同WAV/MP3。当前未实现成品音频导出。不同拍号的三轨合成仍有限制，四拍旋律/和弦与三拍鼓点不应静默混合。

## 11. 助手及异常处理
麦克风权限由浏览器控制，外放建议测试回声消除；耳机优先。只显示连接不代表ASR收音正常。遇无回应先检查麦克风权限/输入设备、服务权限与余额，再重试连接。HTTP403是服务访问授权问题，不应通过重复换模型名掩盖。
用户沉默、追问、探索或退出后都允许返回；不能用重复台词当作阶段完成。录音回听无声应先确认是否有事件、音量和播放源，再决定重录，不能播放预设冒充录制成功。
串口占用需关闭串口监视器；若下载模式后无数据，松开BOOT并单独按RST后重连。MCP1历史故障已由更换烧毁模块解决，不应回滚到旧接线推断。此次打包不改固件和引脚；最终依据随包接线说明核对。

## 12. 验收与风险
已运行：历史JSON实际下载/导入/载入再保存、错误导入保护、三首曲库播放入口；鼓点独立保存/恢复/三四拍模板/实际合奏；和弦入口、节拍练习启动跳过/循环间隔、旋律报键等回归。
尚需现场验证：真实豆包语音端到端、实体全部按键旋钮、不同扬声器响度、视障初学者跟拍阈值与引导理解。自动测试通过不代表已完成无障碍用户测试或考级教学认证。
不要将待办写为现有功能：完整听辨考核、更多扩展曲目的分阶段教程、逐音改编脚本、成品WAV/MP3导出、完整任意拍号三轨录制。

## 13. 代码定位
js/song-course.js：教学状态机、录制/候选/保存、作品快照与载入。js/drum-course.js：矩阵与鼓点解析。js/app.js：音频调度、录制回放、共同节拍时钟及休止间隔。js/music-library.js：曲库与作品界面、导入导出和语音指令。static/exploration-library.json：扩展曲目音符与参考和弦。js/beginner-theory.js：乐理讲解入口。static/workstation-assistant.mjs及studio_tools.py：助手工具与上下文。server.py/launch.py：本机HTTP与WebSocket启动。固件在firmware，旧控制器目录仅供历史兼容，勿凭目录名判断当前板卡。
''',encoding='utf-8')
shutil.copy2(root/'docs'/'教学与体验交互流程_交接版_20261205.md',out/'教学与体验交互流程说明.md')
(out/'先读我.md').write_text('''# 点拍交接包
1. 先读《教学与体验交互流程说明.md》，其中包含教学顺序、体验建议、保存与恢复、已实现边界。
2. 安装Python 3.12或更新版本，进入“程序”双击“启动工作台.bat”。固定8791端口：python launch.py --port 8791 --open。
3. 本机API密钥、浏览器学习记录和历史作品不在包内；网页内重新配置语音，个人作品请从原浏览器导出JSON移交。
4. 原程序未被移动；此目录是交付副本。MANIFEST.json记录每个文件的SHA256。
5. 开发测试脚本在“验证脚本”，其中Playwright依赖路径来自开发电脑，换机需调整；普通运行不需要Node。
''',encoding='utf-8')
(out/'验证脚本').mkdir(exist_ok=True)
for name in ['test-library-history.cjs','test-drum-tracks-v2.cjs','test-course-flow-v5.cjs','test-melody-feedback.cjs','test-chord-placeholder.cjs','test_voice_context.py']:
 shutil.copy2(root/name,out/'验证脚本'/name)
# Compare actual local credential values without printing them.
secrets=[]
for f in (root/'.local').glob('*.json'):
 try:
  def walk(v):
   if isinstance(v,dict):
    for k,x in v.items():
     if re.search(r'api.?key|access.?token|secret|ark.?key',k,re.I) and isinstance(x,str) and len(x)>=12:secrets.append(x)
     else:walk(x)
   elif isinstance(v,list):
    for x in v:walk(x)
  walk(json.loads(f.read_text(encoding='utf-8-sig')))
 except (ValueError,UnicodeError):pass
for line in (root/'.env').read_text(encoding='utf-8-sig').splitlines() if (root/'.env').exists() else []:
 if '=' in line:
  k,v=line.split('=',1);v=v.strip().strip('"').strip("'")
  if re.search(r'API_KEY|ACCESS_TOKEN|SECRET',k,re.I) and len(v)>=12:secrets.append(v)
manifest=[]
for f in out.rglob('*'):
 if not f.is_file():continue
 data=f.read_bytes()
 if any(v.encode() in data for v in secrets):raise RuntimeError('Sensitive credential found in staged file: '+str(f.relative_to(out)))
 if f.name=='MANIFEST.json':continue
 manifest.append({'path':f.relative_to(out).as_posix(),'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()})
(out/'MANIFEST.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
zip_path=root.parent/'点拍_网页程序与教学交接_20261205.zip'
with zipfile.ZipFile(zip_path,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for f in out.rglob('*'):
  if f.is_file():z.write(f,str(Path(out.name)/f.relative_to(out)))
with zipfile.ZipFile(zip_path) as z:
 assert z.testzip() is None
 assert not any('/.local/' in n or n.endswith('/.env') for n in z.namelist())
 for item in manifest:
  data=z.read(out.name+'/'+item['path']);assert hashlib.sha256(data).hexdigest()==item['sha256']
print(json.dumps({'zip':str(zip_path),'files':len(manifest)+1,'bytes':zip_path.stat().st_size,'zip_integrity':'PASS','manifest_checksums':'PASS','local_credentials':'EXCLUDED_AND_SCANNED'},ensure_ascii=False))
