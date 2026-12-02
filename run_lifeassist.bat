@echo off
rem ---------------------------------------------------------------
rem LifeAssist AI - start server and open browser automatically
rem ---------------------------------------------------------------

:: 1. Move to the backend folder (where run.py lives)
cd /d "%~dp0backend"

if not exist "venv\Scripts\python.exe" (
    echo Virtual environment not found at "%CD%\venv\Scripts\python.exe"
    pause
    exit /b 1
)

:: 2. Launch the FastAPI server in its own console window
echo Starting LifeAssist AI server...
start "LifeAssist Server" cmd /k "venv\Scripts\python.exe run.py"

:: 3. Wait until the server responds on port 8000 (up to 30 seconds)
echo Waiting for http://localhost:8000 to become ready...
powershell -NoProfile -Command "for ($i=0; $i -lt 30; $i++) { try { $r = Invoke-WebRequest -Uri 'http://127.0.0.1:8000/' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } } catch {}; Start-Sleep -Seconds 1 }; exit 1"

:: 4. Open the default web browser to the app
start "" "http://localhost:8000"
