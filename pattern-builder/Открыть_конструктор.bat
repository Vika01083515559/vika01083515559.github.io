@echo off
chcp 65001 >nul
pushd "%~dp0"

set "PORT=8766"
set "URL=http://127.0.0.1:%PORT%/index.html"

where python >nul 2>nul
if %errorlevel%==0 (
  start "CraftyNook Pattern Builder Server" /min python -m http.server %PORT% --bind 127.0.0.1
  timeout /t 1 /nobreak >nul
  start "" "%URL%"
  popd
  exit /b 0
)

where py >nul 2>nul
if %errorlevel%==0 (
  start "CraftyNook Pattern Builder Server" /min py -m http.server %PORT% --bind 127.0.0.1
  timeout /t 1 /nobreak >nul
  start "" "%URL%"
  popd
  exit /b 0
)

start "" "index.html"
popd
