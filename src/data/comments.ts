import { query } from '@/lib/db';

export async function listComments(taskId: number) {
  return query<{ id: number; fullName: string; content: string; createdAt: string }>(
    `SELECT c.Id AS id, u.FullName AS fullName, c.Content AS content,
            CONVERT(varchar(16), c.CreatedAt, 120) AS createdAt
     FROM Comments c JOIN Users u ON u.Id=c.UserId WHERE c.TaskId=@taskId ORDER BY c.CreatedAt`, { taskId });
}

export async function addComment(taskId: number, userId: number, content: string) {
  await query(`INSERT INTO Comments(TaskId, UserId, Content) VALUES(@taskId, @userId, @content)`,
    { taskId, userId, content });
}

export interface AttachmentRow { id: number; taskId: number; fileName: string; storedName: string; sizeBytes: number; uploader?: string }

export async function listAttachments(taskId: number) {
  return query<AttachmentRow>(
    `SELECT a.Id AS id, a.TaskId AS taskId, a.FileName AS fileName, a.StoredName AS storedName,
            a.SizeBytes AS sizeBytes, u.FullName AS uploader
     FROM Attachments a JOIN Users u ON u.Id=a.UserId WHERE a.TaskId=@taskId ORDER BY a.UploadedAt`, { taskId });
}

export async function addAttachment(taskId: number, userId: number, fileName: string, storedName: string, sizeBytes: number) {
  await query(`INSERT INTO Attachments(TaskId, UserId, FileName, StoredName, SizeBytes)
               VALUES(@taskId, @userId, @fileName, @storedName, @sizeBytes)`,
    { taskId, userId, fileName, storedName, sizeBytes });
}

export async function getAttachment(id: number) {
  const r = await query<AttachmentRow>(
    `SELECT Id AS id, TaskId AS taskId, FileName AS fileName, StoredName AS storedName, SizeBytes AS sizeBytes
     FROM Attachments WHERE Id=@id`, { id });
  return r[0] ?? null;
}
