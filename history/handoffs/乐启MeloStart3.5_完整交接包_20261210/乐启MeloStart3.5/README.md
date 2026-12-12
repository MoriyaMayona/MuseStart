# 乐启 MeloStart 3.5

2026-12-10本机开发交接快照，以当前3.3修订为基础，未采用失败β版本。完整说明见交接说明.md，最新版实际映射见firmware/当前接线映射.md。

安装Python 3.12并运行 `python -m pip install -r requirements.txt`，双击启动乐启MeloStart3.5.bat。地址 http://127.0.0.1:8793/；请先关闭其他版本的8793服务。使用桌面Chrome或Edge连接Web Serial。已附dist和完整音源，直接运行不需要Node。

继续开发：npm ci、npm run build、npm run test:unit。密钥需自行配置；不附runtime、凭据、用户作品、node_modules或测试临时数据库。

本包包含六MCP整机R5固件及网页适配。Arduino打开firmware/AllMCP_Controller/AllMCP_Controller.ino，两个头文件必须保留。固件尚未完成Arduino编译和整机实板验收；详见测试与已知限制.md。
