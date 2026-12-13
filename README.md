# MuseStart / 乐启（原点拍）

面向视障音乐初学者，以实体琴键、和弦键、鼓点矩阵和按住说话的语音交互，支持音乐入门、演奏、乐理与分段创作。本仓库整理原始Unity仿真、历史网页版本、硬件与模型；3.8稳定基线完整保留，新增 **4.0个人学习助手**。

## 从哪里开始

- [4.0程序与说明](apps/melostart-4.0/README.md)：第六模块个人学习助手，结合目标、时间、实操证据安排学习和复习；语音与原实体按键完成主要流程。
- [4.0交互设计与技术架构](apps/melostart-4.0/docs/个人学习助手/01_交互设计与技术架构.md)

- [当前3.8程序](apps/melostart/README.md)：五种模式；演奏9章75组，乐理8章32组39遍实体实操；分轨及自由演奏支持分段录制。
- [完整产品与操作手册](apps/melostart/docs/交互交付手册/README.md)
- [版本演进与来源](docs/VERSION_HISTORY.md)
- [硬件、CAD与模型](hardware/README.md)
- [演示视频](media/README.md)：Git LFS保存，原视频未压缩改写。
- [公开归档说明](docs/PUBLIC_ARCHIVE.md)：哪些上传、哪些仅本地保留。

## 版本目录

|版本|位置|说明|
|---|---|---|
|0.0|[Unity原型](history/v0.0/DianPai/README.md)|Unity/C#实体仿真，工程在DianPaiUnity；包含同期原型资料|
|1.0|[和弦工作台](history/v1.0/chord-workbench/index.html)|仅和弦的单页原型|
|1.5|[绿屏长页交接变体](history/v1.5/variants)|双ESP、MEGA、双MCP、校准等变体按日期全部保留|
|2.0|[12月6日版本](history/v2.0/release-20261206)|与3.x布局相近的旧HTML/JavaScript架构；同时保留12月5日变体|
|3.0|[3.0快照](history/v3.0)|进入当前TypeScript/Vite与Python架构|
|3.3|[3.3快照](history/v3.3)|阶段快照与资料|
|3.5|[3.5快照](history/v3.5)|阶段快照与资料|
|3.6|[3.6快照](history/v3.6)|教学、录制与交付资料迭代|
|3.7|[3.7快照](history/v3.7)|演奏去重和乐理八章实体实操重构|
|3.8|[稳定基线](apps/melostart)|独立保存、文档资产同步与运行环境整理|
|4.0|[个人学习助手](apps/melostart-4.0)|新增第六模块，独立保存；学习证据与作品分表|

历史版本是按用户确认关系导入的真实文件快照，未伪造过去的Git提交日期；未找到独立3.1、3.2、3.4目录，不虚构快照。旧交接ZIP解压后存入history/handoffs，原始ZIP仍在本机保留。失败β版、聊天、个人作品与密钥不公开。

## 克隆和运行

```sh
git clone https://github.com/MoriyaMayona/MuseStart.git
cd MuseStart
git lfs install
git lfs pull
cd apps/melostart-4.0
python -m pip install -r requirements.txt
python launch.py --port 8793 --open
```

当前版保留dist，可直接由Python提供网页；开发时执行npm ci和npm run build。历史3.x仅保留源代码和必要资源，运行前需在对应版本内安装依赖并构建。不要同时启动多个版本占用8793端口。

公开仓库没有私人API配置或作品数据库。首次运行在网页AI设置中配置自己的豆包/DeepSeek账号；连接硬件时由用户选择实际串口。真实ASR、实板和无屏听检未因自动回归通过而视为全部验收。

## 当前4.0交付

4.0现已实现六模块，个人助手支持短计划及节奏、旋律、乐理、和弦、分段录制五方向跨周路线；真实实操证据用于阶段诊断、错误调整与复习。方向或参数缺失先追问，阶段晋级需明确确认。

- [4.0发布与交接说明](apps/melostart-4.0/docs/交互交付手册/11_4.0发布与交接说明.md)
- [五条长期路线与验收](apps/melostart-4.0/docs/个人学习助手/03_五条长期路线与验收.md)
- [六模块流程图与产品技术泳道图](apps/melostart-4.0/docs/流程图/README.md)，含Mermaid、SVG及离线HTML。
- [本轮发布记录](docs/RELEASE_4.0_20261213.md)

克隆后运行4.0请进入apps/melostart-4.0，使用对应4.0启动器。3.8作为独立稳定基线保留。

## 素材与许可

保留现有第三方素材及依赖的来源/许可文件，见[素材说明](docs/THIRD_PARTY_NOTICES.md)。仓库公开不代表新增统一的开源授权；项目原创内容的正式许可证由作者决定。历史Windows系统字体、下载工具二进制、依赖缓存和私人运行数据不随源码公开。


4.0 I93：201项单元通过；后端28通过、1条件跳过；新增四条长期路线分别完整四阶段通过，原和弦路线及发布回归通过。合成中文经真实豆包转写、实际网页语义处理与按键协议确认链路通过。真人口音/噪声、实板和完整无屏听检待验，不作为本轮自动验收结论。
