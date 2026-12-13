# 4.0六模块流程图与产品技术泳道图

2026-12-13。开场是公共接待层，不计入六模块。图示依据当前4.0实现，历史版本不适用。

提供Mermaid可编辑源码、GitHub可渲染Markdown、SVG及[离线图册](流程图册.html)。图册无需联网，文本说明和源文件可供读屏阅读。

P表示实体播放键，R表示实体录制键。不同状态的动作以当时语音提示为准；语音提案不等于已经执行。

## 三面板引导

以实体定位与真实操作认识设备；讲解可打断、反馈后接续，不以看菜单为前提。

[Mermaid源图](01_三面板引导.md) · [可编辑源码](01_三面板引导.mmd) · [SVG](01_三面板引导.svg)

![三面板引导](01_三面板引导.svg)

## 演奏教学

章节与组可语音定位；评分帮助改进，不能成为强制通过下一组的门槛。

[Mermaid源图](02_演奏教学.md) · [可编辑源码](02_演奏教学.mmd) · [SVG](02_演奏教学.svg)

![演奏教学](02_演奏教学.svg)

## 乐理教学

入口可直接语音从头开始；听辨与实操按实际小节配置，不强制所有章节采用完全相同模板。

[Mermaid源图](03_乐理教学.md) · [可编辑源码](03_乐理教学.mmd) · [SVG](03_乐理教学.svg)

![乐理教学](03_乐理教学.svg)

## 分轨录制

逐轨录制降低同步操作难度；回听不要求完整一遍，允许语音返回任何轨重录。

[Mermaid源图](04_分轨录制.md) · [可编辑源码](04_分轨录制.mmd) · [SVG](04_分轨录制.svg)

![分轨录制](04_分轨录制.svg)

## 自由演奏与录制

同步操作三声部；新增段落沿用当前参数，无需重复问答。

[Mermaid源图](05_自由演奏.md) · [可编辑源码](05_自由演奏.mmd) · [SVG](05_自由演奏.svg)

![自由演奏与录制](05_自由演奏.svg)

## 个人学习助手

短计划与五方向跨周路线共用现有教学引擎；记录实际证据，不以打开章节代替掌握。

[Mermaid源图](06_个人学习助手.md) · [可编辑源码](06_个人学习助手.mmd) · [SVG](06_个人学习助手.svg)

![个人学习助手](06_个人学习助手.svg)

## 整个产品技术泳道图

泳道表达当前运行边界与消息流。云端只提供识别、语音与受约束建议，录制及最终执行由本机状态机控制。

[Mermaid源图](07_产品技术泳道图.md) · [可编辑源码](07_产品技术泳道图.mmd) · [SVG](07_产品技术泳道图.svg)

![整个产品技术泳道图](07_产品技术泳道图.svg)

## 技术边界与代码索引

|图中职责|当前实现|
|---|---|
|硬件与按键|firmware、src/hardware.ts、src/play-gesture.ts|
|六模块协调|src/main.ts、onboarding.ts、performance-lesson.ts、theory-*、recording-*|
|学习计划与路线|src/learning-agent.ts、learning-coach.ts、long-term-routes.ts、long-term-learning.ts|
|音频与录制|src/audio.ts、stable-engine.ts、playback.ts、recording-flow.ts|
|本机持久化|src/storage.ts、server/app.py、server/repository.py|
|语音及工具建议|src/assistant.ts、guide-speech.ts、server/studio_tools.py、server/doubao.py|

个人作品与学习证据保存在本机不同表中。云端使用必要的上下文，不自动上传作品录音。真实实板、真人语音和无屏听检仍待验收；这些图说明设计与当前程序路径，不替代人工验收。

复现：python tools/build_flowcharts.py；SVG/HTML使用tools/render_flowcharts.mjs及Mermaid临时渲染依赖生成，不加入生产依赖。
