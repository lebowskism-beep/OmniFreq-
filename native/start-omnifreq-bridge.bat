@echo off
setlocal
where python >nul 2>nul
if errorlevel 1 (
  echo Python was not found. Install Radioconda and open its Prompt first.
  pause
  exit /b 1
)
python "%~dp0omnifreq_service.py"
if errorlevel 1 (
  echo OmniFreq SDR Bridge exited with an error.
  pause
)
