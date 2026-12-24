@echo off
chcp 65001 >nul
cd /d "%~dp0"
title CAT Launcher - сборка установщика

echo ========================================
echo       CAT Launcher - Windows Setup
echo ========================================
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo ОШИБКА: Node.js не найден. Установите Node.js LTS и запустите файл снова.
  pause
  exit /b 1
)

echo [1/3] Устанавливаю зависимости и Electron...
call npm.cmd install
if errorlevel 1 (
  echo.
  echo Не удалось установить зависимости. Проверьте интернет и сообщения выше.
  pause
  exit /b 1
)

echo.
echo [2/3] Собираю интерфейс и Windows установщик...
call npm.cmd run dist
if errorlevel 1 (
  echo.
  echo Сборка завершилась с ошибкой. Проверьте сообщения выше.
  pause
  exit /b 1
)

echo.
echo [3/3] Готово! Ищите CAT-Launcher-Setup-0.1.0.exe в папке release.
echo.
explorer "%~dp0release"
pause
