@echo off
chcp 65001 >nul
cd /d "%~dp0"
for %%F in (database\migration_03_subtask_label.sql database\migration_04_hoso_audit_time.sql database\migration_05_comment_pin.sql database\migration_06_dependencies.sql) do (
  echo Chay %%F
  sqlcmd -S DESKTOP-URAC6VG -E -C -b -i %%F
)
echo.
echo Xong. Neu khong co dong loi o tren thi migration da OK.
pause
