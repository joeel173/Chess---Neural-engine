@echo off
setlocal
pushd "%~dp0release\Chess" || exit /b 1
if not exist Chess.exe (
  copy /b Chess.part00+Chess.part01+Chess.part02 Chess.tmp >nul || exit /b 1
  move /y Chess.tmp Chess.exe >nul || exit /b 1
)
start "Chess" "Chess.exe"
popd
