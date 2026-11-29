
@echo off
title Inicializacao Sunny Health

echo Iniciando Sunny Health...

REM Verifica se o Ollama ja esta funcionando
curl -s http://localhost:11434/api/tags >nul 2>&1

if errorlevel 1 (
    echo Iniciando Ollama...
    start "Ollama" /min "%LOCALAPPDATA%\Programs\Ollama\ollama.exe" serve
    timeout /t 10 /nobreak >nul
)

REM Entra na pasta do backend
cd /d "C:\Users\micae\SH\backend"

REM Verifica se o backend ja esta ativo
curl -s http://localhost:3000 >nul 2>&1

if errorlevel 1 (
    echo Iniciando backend...
    start "Sunny Health Backend" /min cmd /c "npm run dev"
) else (
    echo Backend ja esta funcionando!
)

exit
