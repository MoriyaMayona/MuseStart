@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "STUDIO_PYTHON=python"
where python >nul 2>nul
if errorlevel 1 (
 where py >nul 2>nul
 if errorlevel 1 (
  echo 找不到 Python。请安装 Python 3.12 或更新版本并加入 PATH。
  pause
  exit /b 1
 )
 set "STUDIO_PYTHON=py -3"
)
%STUDIO_PYTHON% launch.py --open
if errorlevel 1 echo 启动失败，具体原因见上方。窗口将保留。
pause
