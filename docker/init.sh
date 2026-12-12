#!/bin/sh
# Chờ SQL Server sẵn sàng, rồi tạo database TaskFlowDB nếu chưa có (chạy lại nhiều lần vẫn an toàn)
SQLCMD="/opt/mssql-tools18/bin/sqlcmd -S db -U sa -P $SA_PASSWORD -C"
until $SQLCMD -Q "SELECT 1" >/dev/null 2>&1; do echo "Đợi SQL Server..."; sleep 3; done
EXISTS=$($SQLCMD -h -1 -W -Q "SET NOCOUNT ON; SELECT CASE WHEN DB_ID('TaskFlowDB') IS NULL THEN 0 ELSE 1 END" | tr -d '[:space:]')
if [ "$EXISTS" = "0" ]; then
  echo "Tạo database TaskFlowDB..."
  $SQLCMD -i /init/schema.sql
else
  echo "TaskFlowDB đã tồn tại, bỏ qua."
fi
