import { query } from '@/lib/db';
import type { User } from '@/lib/types';

const COLS = `Id AS id, FullName AS fullName, Email AS email, SystemRole AS systemRole, IsActive AS isActive`;

export async function findUserById(id: number): Promise<User | null> {
  const r = await query<User>(`SELECT ${COLS} FROM Users WHERE Id=@id`, { id });
  return r[0] ?? null;
}

export async function findAuthByEmail(email: string) {
  const r = await query<User & { passwordHash: string }>(
    `SELECT ${COLS}, PasswordHash AS passwordHash FROM Users WHERE Email=@email`,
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
  return query<User & { projectCount: number; createdAt: string }>(
    `SELECT ${COLS},
            (SELECT COUNT(*) FROM ProjectMembers pm WHERE pm.UserId = u.Id) AS projectCount,
            CONVERT(varchar(16), CreatedAt, 120) AS createdAt
     FROM Users u ORDER BY u.Id`,
  );
}

export async function updateUser(id: number, patch: { isActive?: boolean; systemRole?: 'Admin' | 'User' }) {
  await query(
    `UPDATE Users SET IsActive = COALESCE(@isActive, IsActive),
                      SystemRole = COALESCE(@systemRole, SystemRole)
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
