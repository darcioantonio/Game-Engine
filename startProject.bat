@echo off
title Game Engine Server
cd /d "%~dp0"
echo Iniciando Game Engine...
echo.
echo Acesse: http://localhost:8080
echo.
start http://localhost:8080
npx http-server -p 8080 --cors -o
pause
