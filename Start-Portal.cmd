@echo off
cd /d "%~dp0"
set "PORT=4313"
echo Starting the Event Registration Portal at http://127.0.0.1:4313/

node server.js --demo --open
pause
