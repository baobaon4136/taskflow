@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo === 1/2: Chay migration_06 (tao bang TaskDependencies) ===
sqlcmd -S DESKTOP-URAC6VG -E -C -i database\migration_06_dependencies.sql
if errorlevel 1 (echo [!] sqlcmd loi hoac chua cai. Hay chay file migration_06 bang SSMS.) 
echo.
echo === 2/2: Khoi dong TaskFlow tai http://localhost:3000 ===
start "" http://localhost:3000
call npm run dev
pause
