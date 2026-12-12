@echo off
chcp 65001 >nul
cd /d "%~dp0"
python launch.py --port 8793 --open
pause
