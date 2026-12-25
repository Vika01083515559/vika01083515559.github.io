@echo off
chcp 65001 >nul
pushd "%~dp0"

set "TARGET_IMG=%~1"
if not defined TARGET_IMG (
  for /f "usebackq delims=" %%I in (`powershell -NoProfile -Command "$f = Get-ChildItem -LiteralPath 'input' -File -ErrorAction SilentlyContinue | Where-Object { $_.Extension -match '^\.(png|jpg|jpeg|webp)$' } | Sort-Object LastWriteTime -Descending | Select-Object -First 1; if ($f) { $f.FullName }"`) do set "TARGET_IMG=%%I"
)

if not defined TARGET_IMG (
  echo [!] В папке "input" не найдено ни одной картинки ^(.png, .jpg, .webp^).
  echo Положите туда плоский Ч/Б чертёж или фото с листком выкройки и запустите снова.
  pause
  popd
  exit /b 1
)

for %%F in ("%TARGET_IMG%") do set "DEF_NAME=%%~nF"
set "PROJ_NAME="
set /p "PROJ_NAME=Название выкройки (Enter = %DEF_NAME%): "
if not defined PROJ_NAME set "PROJ_NAME=%DEF_NAME%"

set "HEIGHT_MM="
set /p "HEIGHT_MM=Целевая высота в мм (Enter = 130): "
if not defined HEIGHT_MM set "HEIGHT_MM=130"

echo.
echo Обрабатываю: "%TARGET_IMG%"
echo Проект: %PROJ_NAME% | Высота: %HEIGHT_MM% мм
echo.

where python >nul 2>nul
if %errorlevel%==0 (
  python scripts\auto_pattern.py "%TARGET_IMG%" --name "%PROJ_NAME%" --height-mm %HEIGHT_MM%
) else (
  where py >nul 2>nul
  if %errorlevel%==0 (
    py scripts\auto_pattern.py "%TARGET_IMG%" --name "%PROJ_NAME%" --height-mm %HEIGHT_MM%
  ) else (
    echo [!] Python не найден в PATH.
    pause
    popd
    exit /b 1
  )
)

echo.
echo Готово! Результаты лежат в папке "output", а свежая выкройка загружена в "latest_pattern.svg".
pause
popd
