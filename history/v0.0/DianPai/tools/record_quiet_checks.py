from pathlib import Path
p=Path('DianPai/docs/V2交付验证.md');s=p.read_text(encoding='utf-8').replace('5项V2检查','7项V2检查').replace('教学下一步提示、','64枚矩阵键全量按下和复位静音、禁用尾步静音、跟练按键静音、教学下一步提示、');s+='\n断网恢复检查：Unity MCP重新连接，重新编译无错误，16项核心及7项V2检查全部通过。矩阵编辑和方向键焦点移动不触发语音；跟练仅在主动询问时检查。旋钮三次连续调整仅产生一次最终值播报；教程暂停保留音频位置并可继续（此前运行验证）。\n';p.write_text(s,encoding='utf-8')
p=Path('DianPai/DianPaiUnity/Assets/DianPai/Editor/DianPaiBuildRequest.cs');s=p.read_text(encoding='utf-8');s+='\n// Quiet matrix release: 2026-10-22.\n';p.write_text(s,encoding='utf-8')
