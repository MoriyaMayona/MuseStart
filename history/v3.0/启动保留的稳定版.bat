@echo off
chcp 65001 >nul
cd /d "%~dp0"
python launch.py --stable --port 8796 --open
pause
