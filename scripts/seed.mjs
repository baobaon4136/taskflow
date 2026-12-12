// Chạy: npm run seed   (Node >= 20, đã tạo .env.local)
import sql from 'mssql';
import { scryptSync, randomBytes } from 'node:crypto';

const hash = (p) => {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(p, salt, 64).toString('hex')}`;
};

const pool = await new sql.ConnectionPool({
  server: process.env.DB_SERVER || 'localhost',
  port: Number(process.env.DB_PORT || 1433),
  database: process.env.DB_NAME || 'TaskFlowDB',
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  options: { encrypt: false, trustServerCertificate: true },
}).connect();

const q = async (text, params = {}) => {
  const r = pool.request();
  for (const [k, v] of Object.entries(params)) r.input(k, v);
  return (await r.query(text)).recordset;
};

const users = [
  ['Quản trị viên', 'admin@taskflow.local', 'Admin@123', 'Admin'],
  ['Nguyễn Văn Quản Lý', 'manager@taskflow.local', 'Manager@123', 'User'],
  ['Trần Thị Thành Viên', 'member1@taskflow.local', 'Member@123', 'User'],
  ['Lê Văn Lập Trình', 'member2@taskflow.local', 'Member@123', 'User'],
];
const ids = {};
for (const [name, email, pw, role] of users) {
  const ex = await q('SELECT Id FROM Users WHERE Email=@email', { email });
  ids[email] = ex[0]?.Id ?? (await q(
    `INSERT INTO Users(FullName,Email,PasswordHash,SystemRole) OUTPUT INSERTED.Id AS Id VALUES(@name,@email,@h,@role)`,
    { name, email, h: hash(pw), role }))[0].Id;
}

const mgr = ids['manager@taskflow.local'];
if (!(await q('SELECT 1 x FROM Workspaces WHERE OwnerId=@mgr', { mgr })).length) {
  const ws = (await q(`INSERT INTO Workspaces(Name,OwnerId) OUTPUT INSERTED.Id AS Id VALUES(N'Công ty Demo',@mgr)`, { mgr }))[0].Id;
  const pj = (await q(`INSERT INTO Projects(WorkspaceId,Name,Description,CreatedBy) OUTPUT INSERTED.Id AS Id
                       VALUES(@ws,N'Website bán hàng',N'Xây dựng website thương mại điện tử',@mgr)`, { ws, mgr }))[0].Id;
  await q(`INSERT INTO ProjectMembers(ProjectId,UserId,Role) VALUES(@pj,@mgr,N'Manager')`, { pj, mgr });
  for (const e of ['member1@taskflow.local', 'member2@taskflow.local'])
    await q(`INSERT INTO ProjectMembers(ProjectId,UserId,Role) VALUES(@pj,@u,N'Member')`, { pj, u: ids[e] });

  // [tiêu đề, ưu tiên, trạng thái, ngày tạo, bắt đầu, hạn, ngày hoàn thành, người làm]  (số = lệch so với hôm nay)
  const tasks = [
    ['Thiết kế cơ sở dữ liệu', 'Medium', 'Done', -14, -14, -5, -6, 'member2@taskflow.local'],
    ['Phân tích yêu cầu', 'High', 'Done', -14, -14, -9, -10, 'member1@taskflow.local'],
    ['Dựng khung dự án Next.js', 'Medium', 'Done', -12, -12, -7, -7, 'member2@taskflow.local'],
    ['Thiết kế giao diện trang chủ', 'High', 'In Progress', -10, -10, -2, null, 'member1@taskflow.local'],
    ['Xây dựng API đăng nhập', 'High', 'In Review', -7, -7, 3, null, 'member2@taskflow.local'],
    ['Viết tài liệu hướng dẫn', 'Low', 'To Do', -3, 0, 14, null, 'member1@taskflow.local'],
    ['Kiểm thử chức năng giỏ hàng', 'Medium', 'To Do', -2, 2, 9, null, 'member2@taskflow.local'],
    ['Tối ưu truy vấn SQL', 'Low', 'To Do', -1, 3, 6, null, 'member1@taskflow.local'],
  ];
  const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const pos = {};
  const taskIds = {};
  for (const [title, priority, status, c, s, d, done, who] of tasks) {
    pos[status] = (pos[status] ?? 0) + 1;
    const tid = (await q(`INSERT INTO Tasks(ProjectId,Title,Priority,Status,StartDate,DueDate,CreatedBy,CreatedAt,CompletedAt,Position)
      OUTPUT INSERTED.Id AS Id
      VALUES(@pj,@title,@priority,@status,@s,@d,@mgr,CAST(@c AS DATETIME2),CAST(@done AS DATETIME2),@pos)`,
      { pj, title, priority, status, s: day(s), d: day(d), mgr, c: day(c), done: done === null ? null : day(done), pos: pos[status] }))[0].Id;
    await q('INSERT INTO TaskAssignees(TaskId,UserId) VALUES(@tid,@u)', { tid, u: ids[who] });
    await q(`INSERT INTO ActivityLogs(TaskId,UserId,Action,Detail) VALUES(@tid,@mgr,N'create',N'đã tạo công việc')`, { tid, mgr });
    taskIds[title] = tid;
  }

  // Thời gian làm việc mẫu (phút) để trang thống kê có số liệu giờ công
  const times = [['Thiết kế giao diện trang chủ', 'member1@taskflow.local', 150], ['Xây dựng API đăng nhập', 'member2@taskflow.local', 95],
                 ['Thiết kế cơ sở dữ liệu', 'member2@taskflow.local', 180], ['Phân tích yêu cầu', 'member1@taskflow.local', 120]];
  for (const [title, who, minutes] of times)
    await q(`INSERT INTO TimeEntries(TaskId,UserId,StartedAt,EndedAt) VALUES(@t,@u,DATEADD(MINUTE,-@m-60,SYSDATETIME()),DATEADD(MINUTE,-60,SYSDATETIME()))`,
      { t: taskIds[title], u: ids[who], m: minutes });

  // Phụ thuộc mẫu: Kiểm thử giỏ hàng cần "Xây dựng API đăng nhập" xong trước
  await q('INSERT INTO TaskDependencies(TaskId,DependsOnId) VALUES(@a,@b)', { a: taskIds['Kiểm thử chức năng giỏ hàng'], b: taskIds['Xây dựng API đăng nhập'] });

  // Nhãn màu + việc con (checklist) mẫu
  const labelDefs = [['Frontend', '#0ea5e9'], ['Backend', '#8b5cf6'], ['Bug', '#ef4444'], ['Tài liệu', '#eab308'], ['Database', '#14b8a6']];
  const L = {};
  for (const [name, color] of labelDefs)
    L[name] = (await q(`INSERT INTO Labels(ProjectId,Name,Color) OUTPUT INSERTED.Id AS Id VALUES(@pj,@name,@color)`, { pj, name, color }))[0].Id;
  const tag = {
    'Thiết kế giao diện trang chủ': ['Frontend'], 'Xây dựng API đăng nhập': ['Backend'], 'Thiết kế cơ sở dữ liệu': ['Database'],
    'Viết tài liệu hướng dẫn': ['Tài liệu'], 'Kiểm thử chức năng giỏ hàng': ['Bug', 'Frontend'], 'Tối ưu truy vấn SQL': ['Database', 'Backend'],
  };
  for (const [title, names] of Object.entries(tag))
    for (const n of names) await q('INSERT INTO TaskLabels(TaskId,LabelId) VALUES(@t,@l)', { t: taskIds[title], l: L[n] });
  const subs = {
    'Thiết kế giao diện trang chủ': [['Vẽ wireframe', 1], ['Chọn bảng màu', 1], ['Làm responsive', 0], ['Thêm Dark Mode', 0]],
    'Xây dựng API đăng nhập': [['Băm mật khẩu scrypt', 1], ['Cấp JWT trong cookie', 1], ['Viết middleware', 0]],
    'Kiểm thử chức năng giỏ hàng': [['Thêm sản phẩm', 0], ['Xoá sản phẩm', 0], ['Tính tổng tiền', 0]],
  };
  for (const [title, items] of Object.entries(subs))
    for (const [i, [t, d]] of items.entries())
      await q('INSERT INTO Subtasks(TaskId,Title,IsDone,Position) VALUES(@tid,@t,@d,@p)', { tid: taskIds[title], t, d, p: i + 1 });
}
console.log('Seed xong. Tài khoản: admin@taskflow.local / Admin@123, manager@taskflow.local / Manager@123, member1@taskflow.local / Member@123');
await pool.close();
