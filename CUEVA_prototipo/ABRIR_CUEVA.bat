@echo off
rem CUEVA · prototipo para la finca · se abre solo en este ordenador (127.0.0.1)
chcp 65001 >nul
setlocal
set "PORT=8790"
set "URL=http://127.0.0.1:%PORT%/%~1"
if "%~1"=="" set "URL=http://127.0.0.1:%PORT%/index.html#sala"
netstat -ano | findstr /R /C:"127.0.0.1:%PORT% .*LISTENING" >nul
if %errorlevel%==0 goto abrir
set "PY="
where python >nul 2>nul && set "PY=python"
if not defined PY where py >nul 2>nul && set "PY=py -3"
if not defined PY (
  echo  No se ha encontrado Python. Instale Python 3 desde python.org y vuelva a abrir.
  pause
  goto fin
)
start "CUEVA (cierre esta ventana para apagar)" /min %PY% "%~dp0app\tools\servidor_local.py" %PORT% "%~dp0app"
timeout /t 2 /nobreak >nul
:abrir
start "" "%URL%"
:fin
endlocal
