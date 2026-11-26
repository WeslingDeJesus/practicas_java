@echo off
REM Doble clic para iniciar SIGE (equivale a iniciar.ps1)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0iniciar.ps1" %*
