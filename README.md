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
cd apps/melostart
python -m pip install -r requirements.txt
python launch.py --port 8793 --open
```

当前版保留dist，可直接由Python提供网页；开发时执行npm ci和npm run build。历史3.x仅保留源代码和必要资源，运行前需在对应版本内安装依赖并构建。不要同时启动多个版本占用8793端口。

公开仓库没有私人API配置或作品数据库。首次运行在网页AI设置中配置自己的豆包/DeepSeek账号；连接硬件时由用户选择实际串口。真实ASR、实板和无屏听检未因自动回归通过而视为全部验收。

## 后续4.0

计划在3.8稳定版之外独立实现第六模块“个人学习助手”：依据真实学习证据提供学习/复习路径，保留语音与实体按键操作。4.0尚未包含在本次历史导入提交中；具体完成状态以后续提交及版本说明为准。

## 素材与许可

保留现有第三方素材及依赖的来源/许可文件，见[素材说明](docs/THIRD_PARTY_NOTICES.md)。仓库公开不代表新增统一的开源授权；项目原创内容的正式许可证由作者决定。历史Windows系统字体、下载工具二进制、依赖缓存和私人运行数据不随源码公开。


4.0：159项单元测试通过；后端24项通过、1项条件测试跳过；原发布回归与20类新模块流程通过。云语音旅程使用桩，真实ASR、实板与人工听检待验。公共副本不携带本机作品及密钥，须配置自己的AI账号。
