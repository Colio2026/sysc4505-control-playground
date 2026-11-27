@echo off
rem Double-click to play. Starts the local server and opens the browser.
cd /d "%~dp0"
python main.py %*
if errorlevel 1 pause
