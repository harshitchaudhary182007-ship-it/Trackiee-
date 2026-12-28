@echo off
cd /d "%~dp0"
echo Use on trusted Wi-Fi. Anyone on this network can open a fresh copy while this window is open.
echo Your saved entries are not shared.
node phone.js
pause
