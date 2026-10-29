# TaskFlow – Web App Quản lý Công việc & Dự án

Next.js 14 (App Router) + TypeScript + SQL Server + Tailwind CSS (Dark Mode).

## Yêu cầu
- Node.js >= 20
- SQL Server 2017+ (mức tương thích >= 130, cần `STRING_AGG`, `STRING_SPLIT`), bật TCP/IP cổng 1433, bật SQL Server Authentication

## Cài đặt
1. Mở `database/schema.sql` trong SSMS / Azure Data Studio và chạy (tạo database `TaskFlowDB` + bảng + chỉ mục).
2. `cp .env.example .env.local` rồi sửa `DB_USER`, `DB_PASSWORD`, `AUTH_SECRET`.
3. `npm install`
4. `npm run seed`   (tạo dữ liệu mẫu)
5. `npm run dev`  → http://localhost:3000

## Tài khoản mẫu
| Vai trò | Email | Mật khẩu |
|---|---|---|
| System Admin | admin@taskflow.local | Admin@123 |
| Project Manager | manager@taskflow.local | Manager@123 |
| Team Member | member1@taskflow.local | Member@123 |

## Cấu trúc mã nguồn
```
src/app/api/**   Route handlers (REST API)
src/app/**       Trang SSR (Server Components)
src/data/**      Data access (truy vấn SQL Server)
src/lib/**       DB pool, xác thực, tiện ích
src/components/  UI components (client: Kanban, form...)
database/        schema.sql
```
