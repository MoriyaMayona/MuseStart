from pathlib import Path
p=Path('DianPai/docs/V2交付验证.md');s=p.read_text(encoding='utf-8').replace('开放式AI尚未接入。','DeepSeek文字/识别文本教学已接入。');s+='\nDeepSeek联调：官方chat/completions请求成功；Unity真实请求返回简短单步教程；未完成当前键时不推进，完成后可请求下一步；矩阵操作不触发反馈。16项核心与7项V2回归检查通过。模型输出受JSON格式及行/有效步范围校验，实际按压动作由程序统一措辞。AI教程内容仍需要教学验证。\n';p.write_text(s,encoding='utf-8')
p=Path('DianPai/DianPaiUnity/Assets/DianPai/Editor/DianPaiBuildRequest.cs');s=p.read_text(encoding='utf-8');s+='\n// DeepSeek teaching release.\n';p.write_text(s,encoding='utf-8')
