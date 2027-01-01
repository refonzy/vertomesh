@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 22 or newer from https://nodejs.org & pause & exit /b 1)
echo Open http://127.0.0.1:5177 in your browser. Ctrl+C stops VertoMesh.
node server\local.js
pause
