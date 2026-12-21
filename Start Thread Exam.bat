@echo off
title Thread Exam server - keep this window open during the exam
cd /d "%~dp0"
rem "py" comes with the python.org installer; plain "python" may only be a Microsoft Store shortcut.
where py >nul 2>nul && (py server.py & goto done)
where python >nul 2>nul && (python server.py & goto done)
echo Python is not installed on this computer.
echo Install it from https://www.python.org/downloads/ and tick "Add python.exe to PATH".
:done
pause
