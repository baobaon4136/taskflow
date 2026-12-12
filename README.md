# TaskFlow – Web App Quản lý Công việc & Dự án

Next.js 14 (App Router) + TypeScript + SQL Server + Tailwind CSS (Dark Mode).

## Yêu cầu
- Node.js >= 20
- SQL Server 2017+ (mức tương thích >= 130, cần `STRING_AGG`, `STRING_SPLIT`), bật TCP/IP cổng 1433, bật SQL Server Authentication

## Cài đặt
1. Mở `database/schema.sql` trong SSMS / Azure Data Studio và chạy (tạo database `TaskFlowDB` + bảng + chỉ mục).
   - Nếu bạn ĐÃ chạy `schema.sql` bản cũ, chạy lần lượt các file `database/migration_02_nangcao.sql`, `migration_03_subtask_label.sql`, `migration_04_hoso_audit_time.sql`, `migration_05_comment_pin.sql`, `migration_06_dependencies.sql` (bỏ file nào đã chạy; chạy lại không lỗi). Chi tiết cũ: (chưa có cột `Position`, bảng `Notifications`): chạy thêm `database/migration_02_nangcao.sql` (chạy nhiều lần không lỗi). Nếu muốn làm lại từ đầu: `DROP DATABASE TaskFlowDB` rồi chạy lại `schema.sql`.
2. `npm install` (có thêm thư viện `exceljs` để xuất Excel)
2b. `cp .env.example .env.local` rồi sửa `DB_USER`, `DB_PASSWORD`, `AUTH_SECRET`.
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

## Tính năng nâng cao
- Cập nhật thời gian thực (Server-Sent Events) – mở dự án ở 2 trình duyệt để thử
- Kéo thả đổi thứ tự thẻ trong cột (cột `Position`)
- Chuông thông báo (giao việc, bình luận, đổi trạng thái, sắp đến hạn)
- Trang thống kê `/projects/{id}/stats` (burndown, khối lượng thành viên)

## Chạy bằng Docker (không cần cài Node.js và SQL Server)
```
docker compose up --build
```
Chờ khoảng 1–2 phút lần đầu, rồi mở http://localhost:3000. Mật khẩu `sa` mặc định `TaskFlow@12345`
(đổi bằng biến môi trường `SA_PASSWORD`). Dữ liệu SQL Server và tệp đính kèm nằm trong volume Docker nên không mất khi tắt.
Xoá sạch để làm lại: `docker compose down -v`.

## Tính năng hoàn thiện
- Việc của tôi (`/my-tasks`), xuất Excel/PDF, hồ sơ cá nhân (`/profile`), quên mật khẩu (Admin đặt lại), nhật ký hệ thống (`/admin/audit`), khoá tạm khi đăng nhập sai 5 lần, lưu trữ dự án, mẫu dự án, ghi nhận thời gian, Docker.

- Sửa/xoá bình luận của chính mình; ghim dự án yêu thích (nổi lên đầu trang Dự án).

- Phụ thuộc giữa các task (chặn kéo sang Done khi việc trước chưa xong, chống vòng lặp), nhân bản task, nhắc @tên trong bình luận, trang Lịch / Gantt (`/projects/{id}/timeline`).
