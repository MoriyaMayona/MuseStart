from pathlib import Path
p=Path('DianPai/DianPaiUnity/Assets/DianPai/Scripts/DianPaiAI.cs');s=p.read_text(encoding='utf-8-sig').replace('先简短说明目标，然后给当前一步。','先用一句话说明目标，然后只给当前一步，不提前列出后续步骤或整套点位。不能使用点亮、亮灯来解释状态，必须说按下保持下沉或弹起。摇滚基础可用每小节1、3拍底鼓，2、4拍拍手，镲每拍，但每次仅指导一个位置。用户没完成当前步就问下一步时，先核查并提示完成当前步，不能直接推进。完成后检查物理与内存都一致才能认可。');p.write_text(s,encoding='utf-8')
p=Path('DianPai/DianPaiUnity/Assets/DianPai/Resources/DianPai.uxml');s=p.read_text(encoding='utf-8').replace('识别／文字指令','模拟语音／文字').replace('value="学习摇滚"','value="我想学摇滚，请一步一步教我"');p.write_text(s,encoding='utf-8')
p=Path('DianPai/DianPaiUnity/Assets/DianPai/Scripts/DianPaiDemo.cs');s=p.read_text(encoding='utf-8').replace('"执行文字指令"','"发送（模拟说话）"');p.write_text(s,encoding='utf-8')
