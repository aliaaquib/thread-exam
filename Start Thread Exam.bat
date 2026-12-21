@echo off
title Thread Exam server - keep this window open during the exam
cd /d "%~dp0"

rem First run only: let the student computers in. Windows blocks them by default, and clicking Cancel on its
rem firewall prompt adds rules that block Python outright. Needs one "Yes" on the admin prompt.
netsh advfirewall firewall show rule name=ThreadExam >nul 2>nul || (
  echo Letting student computers connect: click YES on the next window.
  powershell -NoProfile -Command "Start-Process powershell -Verb RunAs -Wait -ArgumentList '-NoProfile -Command New-NetFirewallRule -DisplayName ThreadExam -Direction Inbound -Protocol TCP -LocalPort 4321 -RemoteAddress LocalSubnet -Action Allow -Profile Any; Get-NetFirewallApplicationFilter | Where-Object Program -like ''*python*'' | Get-NetFirewallRule | Where-Object { $_.Direction -eq ''Inbound'' -and $_.Action -eq ''Block'' } | Remove-NetFirewallRule'"
  netsh advfirewall firewall show rule name=ThreadExam >nul 2>nul || echo Student computers may not be able to connect: the firewall was not changed. See WINDOWS-SETUP.md.
  echo.
)

rem "py" comes with the python.org installer; plain "python" may only be a Microsoft Store shortcut.
where py >nul 2>nul && (py server.py & goto done)
where python >nul 2>nul && (python server.py & goto done)
echo Python is not installed on this computer.
echo Install it from https://www.python.org/downloads/ and tick "Add python.exe to PATH".
:done
pause
