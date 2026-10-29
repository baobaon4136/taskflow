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

  const tasks = [
    ['Thiết kế giao diện trang chủ', 'High', 'In Progress', -10, -2, 'member1@taskflow.local'],
    ['Xây dựng API đăng nhập', 'High', 'In Review', -7, 3, 'member2@taskflow.local'],
    ['Thiết kế cơ sở dữ liệu', 'Medium', 'Done', -14, -5, 'member2@taskflow.local'],
    ['Viết tài liệu hướng dẫn', 'Low', 'To Do', 0, 14, 'member1@taskflow.local'],
    ['Kiểm thử chức năng giỏ hàng', 'Medium', 'To Do', 2, 9, 'member2@taskflow.local'],
  ];
  for (const [title, priority, status, s, d, who] of tasks) {
    const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
    const tid = (await q(`INSERT INTO Tasks(ProjectId,Title,Priority,Status,StartDate,DueDate,CreatedBy)
      OUTPUT INSERTED.Id AS Id VALUES(@pj,@title,@priority,@status,@s,@d,@mgr)`,
      { pj, title, priority, status, s: day(s), d: day(d), mgr }))[0].Id;
    await q('INSERT INTO TaskAssignees(TaskId,UserId) VALUES(@tid,@u)', { tid, u: ids[who] });
    await q(`INSERT INTO ActivityLogs(TaskId,UserId,Action,Detail) VALUES(@tid,@mgr,N'create',N'đã tạo công việc')`, { tid, mgr });
  }
}
console.log('Seed xong. Tài khoản: admin@taskflow.local / Admin@123, manager@taskflow.local / Manager@123, member1@taskflow.local / Member@123');
await pool.close();
