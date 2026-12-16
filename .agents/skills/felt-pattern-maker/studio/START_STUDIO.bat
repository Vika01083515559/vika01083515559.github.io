@echo off
chcp 65001 >nul
setlocal EnableExtensions

cd /d "%~dp0"
set "SKILL_DIR=%~dp0.."

echo ============================================================
echo   CraftyNook Pattern Studio (felt-pattern-maker v1.0.2)
echo ============================================================
echo.

set "PY_CMD="
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 --version >nul 2>nul && set "PY_CMD=py -3"
)
if not defined PY_CMD (
  where python >nul 2>nul && set "PY_CMD=python"
)
if not defined PY_CMD (
  where python3 >nul 2>nul && set "PY_CMD=python3"
)

if not defined PY_CMD (
  echo [ОШИБКА] Python 3 не найден. Установите Python 3.10+ с python.org и поставьте галочку "Add Python to PATH".
  pause
  exit /b 1
)

echo Используется интерпретатор: %PY_CMD%
%PY_CMD% -c "import cv2, PIL, numpy, reportlab, svglib" >nul 2>nul
if not %errorlevel%==0 (
  echo.
  echo Устанавливаю лёгкие CPU-пакеты из requirements.txt...
  %PY_CMD% -m pip install -r "%SKILL_DIR%\requirements.txt"
  if not %errorlevel%==0 (
    echo [ОШИБКА] Не удалось установить зависимости Python.
    pause
    exit /b 1
  )
)

echo.
echo Запуск локального редактора на http://127.0.0.1:8765/ ...
echo Для остановки закройте это окно или нажмите Ctrl+C.
echo.
%PY_CMD% "%~dp0server.py" --port 8765 --open
if not %errorlevel%==0 (
  echo.
  echo [ОШИБКА] Сервер завершился с кодом %errorlevel%.
  pause
)
endlocal
