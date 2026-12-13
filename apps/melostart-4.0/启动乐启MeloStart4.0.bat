@echo off
chcp 65001 >nul
cd /d "%~dp0"
if exist runtime\STOP_SERVICE del runtime\STOP_SERVICE
start "" wscript.exe "%~dp0start_service.vbs"
