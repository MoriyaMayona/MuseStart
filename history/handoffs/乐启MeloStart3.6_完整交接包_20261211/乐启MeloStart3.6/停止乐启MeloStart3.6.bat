@echo off
cd /d "%~dp0"
if not exist runtime mkdir runtime
echo stop>runtime\STOP_SERVICE
