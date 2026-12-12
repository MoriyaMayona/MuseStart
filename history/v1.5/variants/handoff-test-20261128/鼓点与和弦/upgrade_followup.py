from pathlib import Path
R=Path(__file__).parent
p=R/'js/hardware.js';s=p.read_text(encoding='utf-8-sig');s=s.replace("if(msg.type==='inputs')", "if(['matrix','chord','record-toggle','panel'].includes(msg.type)){void window.ProjectStudio?.hardware(msg).catch(e=>status(e.message));return;}if(msg.type==='mcp-fault'){status('MCP读取异常，请检查接线；作品状态保留');return;}if(msg.type==='inputs')");s=s.replace("status('控制器已断开，请重新连接');", "window.ProjectStudio?.disconnect();status('控制器已断开，请重新连接');");p.write_text(s,encoding='utf-8')
p=R/'js/project-studio.js';s=p.read_text(encoding='utf-8');s=s.replace("const prior=aligned;aligned=", "const prior=physical!==null&&aligned;aligned=") # Replaced separately below: first snapshot must never overwrite.
s=s.replace("physical=msg.bits;const prior=physical!==null&&aligned;", "const prior=physical!==null&&aligned;physical=msg.bits;")
s=s.replace("if(!Number.isInteger(row)||", "if(![true,false].includes(down))throw Error('矩阵状态必须按下或弹起');if(!Number.isInteger(row)||")
s=s.replace("const [r,c,d]=v.split(',').map(Number);await cell", "const [r,c,d]=v.split(',').map(Number);if(![0,1].includes(d))throw Error('状态只能0或1');await cell")
s=s.replace("if(msg.type==='record-toggle')", "if(msg.type==='panel'){const ids={3:'conversation',4:'metroToggle',5:'songPlay',6:'courseNext',7:'courseCheck',8:'speak',9:'matrixUse',10:'matrixUndo',11:'stop',12:'firstPhrase',13:'confirmTake',14:'cancelTake',15:'courseStart'};const id=ids[msg.number];if(id)$(id).click();return true}if(msg.type==='record-toggle')")
s=s.replace("if(a==='record'){", "if(a==='record'){")
# Prevent switching settings while recording; keep recording target stable.
s=s.replace("async function action(a,v=''){v=String(v);", "async function action(a,v=''){v=String(v);if(take&&!['record','check'].includes(a))throw Error('录制中请先停止录制再更改作品');")
p.write_text(s,encoding='utf-8')
p=R/'firmware/McpStudio/McpStudio.ino';s=p.read_text();s=s.replace('if(b==3&&p<3)', 'if(b==3&&p>=3)Serial.printf("{\\\"type\\\":\\\"panel\\\",\\\"number\\\":%d}\\n",p);if(b==3&&p<3)');s=s.replace('uint8_t(stable[2]>>','uint8_t(raw[2]>>');p.write_text(s)
p=R/'static/voice-controls.mjs';s=p.read_text();s=s.replace('请选择一个和弦方案，听完整个进行。','请选择一个和弦键，听完一小节。');p.write_text(s)
p=R/'docs/豆包产品知识.md';p.write_text(p.read_text(encoding='utf-8-sig')+'''

## 2026-11-28 当前产品更新（优先于旧三方案描述）
现在和弦是1至8个独立和弦键，不再是三个预设进行。第8键自定义；query_state返回真实八和弦。
新增32键自锁矩阵，4行开镲、闭镲、拍手、底鼓；每行8格均分一个小节。所有8格在任意支持拍号中有效，但不是一律八分音符。机械键状态与作品分开；未对齐前不写入，切换内容后必须手动对齐。
新增studio_action工具，参数action和value都是字符串。先查询状态再执行，执行后报告真实结果。
action=setting，value例：meter=3/4、tonic=2、scale=自然小调、tone=soft、kit=jazz、extension=4、customRoot=7、customType=属七和弦、customBass=auto、customInversion=1、songMelody=false、songChords=true、matrixEnabled=true、metro=true。tonic为C=0到B=11，调号不是只改变一个任意音名；主音和调式共同决定音阶与调内和弦。
action=cell，value="行,格,状态"，行1至4、格1至8、状态1按下0弹起。例如"4,1,1"。真实硬件要用户亲手按，不能说软件让实体自动弹起。
action=song，value=小星星或欢乐颂；play_song播放当前设置三声部，preset载入基础鼓点，clear清空，undo撤销鼓点。course开始曲目教学，check检查，next在检查通过后推进。教学目标包括矩阵、拍号主音、跟弹、合奏、改编、保存；不能代用户按对目标格后宣称用户已学会。
action=record，value=melody或chords只选录制对象；toggle切换开始停止；confirm确认；cancel取消。音乐录制不是麦克风录音。录制按键和语音共用目标，未选择时用页面当前目标。操作必须询问用户想录什么，不猜。
action=save/load，value为用户给定作品名；list列出作品；export下载作品JSON。保存仅在本浏览器本机，不能声称云端保存。
示例基础版C大调4/4，第8和弦G7；三声部作品用当前矩阵鼓点、现有风格和弦奏法、现有旋律映射生成，不播放隐藏成品音频。3/4将每个原4/4小节按3/4比例压缩；6/8按两个附点大拍映射，属于明确的教学改编规则，不是声称原曲本来如此。先教原版，再每次只改拍号、主音、鼓点、和弦风格或音色中的一项并对比。
硬件分工：MEGA14旋律键；ESP32-S3经MCP23017读取所有数字开关/编码器，ADC电位器例外需ESP ADC或外置ADC。未连接硬件时不得声称已检测到实体按键。
''',encoding='utf-8')
