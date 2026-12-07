@echo off
title CX Marketing AI Hub - Setup (run once)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0windows\setup.ps1"
if errorlevel 1 pause
