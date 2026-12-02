@echo off
rem -------------------------------------------------------------------
rem LifeAssist AI – start server and open browser automatically
rem -------------------------------------------------------------------

:: Change to the backend directory (where run.py lives)
cd /d "%~dp0backend"

:: Activate the virtual environment
call "%CD%\venv\Scripts\activate.bat"

:: Start the FastAPI server in a new console window
start "LifeAssist Server" cmd /c "venv\Scripts\python.exe run.py"

:: Give the server a few seconds to start up
timeout /t 5 /nobreak >nul

:: Open the default browser to the site
start "" "http://localhost:8000"
