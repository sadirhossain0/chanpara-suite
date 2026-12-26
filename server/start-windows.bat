@echo off
title Chanpara office program
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is not installed. Get the LTS version from https://nodejs.org and run this again. & pause & exit /b)
:loop
node chanpara-server.js
echo The program stopped. Starting again in 10 seconds...
timeout /t 10 >nul
goto loop
