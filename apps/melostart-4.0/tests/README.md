# 4.0测试入口

- npm run test:unit：当前单元回归。
- npm run test:release 或 npm run test:e2e：隔离HTTP、端口版本保护、和弦交互/示范、声部配合、两门录制跟做及新段实操。
- python -m unittest discover -s tests/server -v：后端；条件跳过必须如实报告。
- python tools/check_contracts.py：契约；python tools/check_docs.py：本地链接与版本。

release脚本使用隔离tests/tmp和真实Chrome，不操作用户runtime或现有串口；云语音完成回调模拟。Windows Chrome路径与Playwright依赖按当前开发环境配置，换环境需调整或安装对应依赖。

本轮实际输出见evidence/version-4.0。其他早期脚本和evidence保留历史，部分对应已经删除的旧课ID或旧界面，不作为当前默认测试入口，不因脚本存在宣称通过。新回归优先验证实际调度、真实保存和确认语义，不只看字段。

真人听检、麦克风、豆包完整对话、实板和无屏体验必须另测，不能由模拟通过替代。测试完成后可清理本目录tmp，不清理用户runtime。
