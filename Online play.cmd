@echo off
rem Double-click to let friends play online through this computer (online.mjs). Close the window to stop.
title Risky Business online play
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is not installed. Get it from https://nodejs.org, then double-click this again. & pause & exit /b 1)
echo Keep this window open, and the computer awake. Closing it stops online play through this computer.
node online.mjs
pause
