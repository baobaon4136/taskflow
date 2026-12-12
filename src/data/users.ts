import { query } from '@/lib/db';
import type { User } from '@/lib/types';

const COLS = `Id AS id, FullName AS fullName, Email AS email, SystemRole AS systemRole, IsActive AS isActive,
  MustChangePassword AS mustChangePassword, AvatarFile AS avatarFile`;

export async function findUserById(id: number): Promise<User | null> {
  const r = await query<User>(`SELECT ${COLS} FROM Users WHERE Id=@id`, { id });
  return r[0] ?? null;
}

export async function findAuthByEmail(email: string) {
  const r = await query<User & { passwordHash: string; lockMinutes: number }>(
    `SELECT ${COLS}, PasswordHash AS passwordHash,
       CASE WHEN LockedUntil > SYSDATETIME() THEN DATEDIFF(MINUTE, SYSDATETIME(), LockedUntil) + 1 ELSE 0 END AS lockMinutes
     FROM Users WHERE Email=@email`,
    { email },
  );
  return r[0] ?? null;
}

export async function createUser(fullName: string, email: string, passwordHash: string): Promise<number> {
  const r = await query<{ id: number }>(
    `INSERT INTO Users(FullName, Email, PasswordHash) OUTPUT INSERTED.Id AS id
     VALUES(@fullName, @email, @passwordHash)`,
    { fullName, email, passwordHash },
  );
  return r[0].id;
}

export async function listUsers() {
  return query<User & { projectCount: number; createdAt: string; lockMinutes: number }>(
    `SELECT ${COLS},
            (SELECT COUNT(*) FROM ProjectMembers pm WHERE pm.UserId = u.Id) AS projectCount,
            CONVERT(varchar(16), CreatedAt, 120) AS createdAt,
            CASE WHEN LockedUntil > SYSDATETIME() THEN DATEDIFF(MINUTE, SYSDATETIME(), LockedUntil) + 1 ELSE 0 END AS lockMinutes
     FROM Users u ORDER BY u.Id`,
  );
}

export async function updateUser(id: number, patch: { isActive?: boolean; systemRole?: 'Admin' | 'User' }) {
  await query(
    `UPDATE Users SET IsActive = COALESCE(@isActive, IsActive),
                      SystemRole = COALESCE(@systemRole, SystemRole),
                      FailedLogins = CASE WHEN @isActive = 1 THEN 0 ELSE FailedLogins END,
                      LockedUntil  = CASE WHEN @isActive = 1 THEN NULL ELSE LockedUntil END
     WHERE Id=@id`,
    { id, isActive: patch.isActive ?? null, systemRole: patch.systemRole ?? null },
  );
}

export async function systemStats() {
  const r = await query<Record<string, number>>(
    `SELECT (SELECT COUNT(*) FROM Users) AS users,
            (SELECT COUNT(*) FROM Projects) AS projects,
            (SELECT COUNT(*) FROM Tasks) AS tasks,
            (SELECT COUNT(*) FROM Tasks WHERE Status<>N'Done' AND DueDate < CAST(GETDATE() AS DATE)) AS overdue,
            (SELECT COUNT(*) FROM Comments) AS comments,
            (SELECT ISNULL(SUM(SizeBytes),0) FROM Attachments) AS storageBytes`,
  );
  return r[0];
}

/** Ghi nhận 1 lần đăng nhập sai; đủ 5 lần liên tiếp thì khoá tạm 15 phút. Trả về true nếu vừa bị khoá. */
export async function recordLoginFailure(id: number): Promise<boolean> {
  const r = await query<{ locked: number }>(
    `UPDATE Users SET
        LockedUntil  = CASE WHEN FailedLogins + 1 >= 5 THEN DATEADD(MINUTE, 15, SYSDATETIME()) ELSE LockedUntil END,
        FailedLogins = CASE WHEN FailedLogins + 1 >= 5 THEN 0 ELSE FailedLogins + 1 END
     OUTPUT CASE WHEN INSERTED.LockedUntil > SYSDATETIME() THEN 1 ELSE 0 END AS locked
     WHERE Id=@id`, { id });
  return r[0]?.locked === 1;
}

export async function resetLoginFailures(id: number) {
  await query(`UPDATE Users SET FailedLogins=0, LockedUntil=NULL WHERE Id=@id AND (FailedLogins<>0 OR LockedUntil IS NOT NULL)`, { id });
}

export async function getPasswordHash(id: number): Promise<string | null> {
  const r = await query<{ h: string }>(`SELECT PasswordHash AS h FROM Users WHERE Id=@id`, { id });
  return r[0]?.h ?? null;
}

export async function updateProfileName(id: number, fullName: string) {
  await query(`UPDATE Users SET FullName=@fullName WHERE Id=@id`, { id, fullName });
}

export async function setPassword(id: number, passwordHash: string, mustChange: boolean) {
  await query(`UPDATE Users SET PasswordHash=@passwordHash, MustChangePassword=@mustChange, FailedLogins=0, LockedUntil=NULL WHERE Id=@id`,
    { id, passwordHash, mustChange });
}

export async function setAvatarFile(id: number, file: string | null) {
  await query(`UPDATE Users SET AvatarFile=@file WHERE Id=@id`, { id, file });
}

export async function getAvatarFile(id: number): Promise<string | null> {
  const r = await query<{ f: string | null }>(`SELECT AvatarFile AS f FROM Users WHERE Id=@id`, { id });
  return r[0]?.f ?? null;
}
