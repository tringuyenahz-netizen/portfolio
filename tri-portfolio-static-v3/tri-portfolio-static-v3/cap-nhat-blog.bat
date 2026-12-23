@echo off
chcp 65001 >nul
set PYTHONUTF8=1
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"

if not exist "build_blog.py" (
  echo [LOI] Khong tim thay file build_blog.py cung thu muc voi cap-nhat-blog.bat.
  goto :done
)

py -3 --version >nul 2>nul
if not errorlevel 1 (
  py -3 build_blog.py %*
  goto :done
)

python --version >nul 2>nul
if not errorlevel 1 (
  python build_blog.py %*
  goto :done
)

python3 --version >nul 2>nul
if not errorlevel 1 (
  python3 build_blog.py %*
  goto :done
)

echo [LOI] May chua cai Python 3 (hoac chua tick "Add Python to PATH").
echo       Tai Python 3 tai: https://www.python.org/downloads/

:done
echo.
pause
