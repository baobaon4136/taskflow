import { query } from '@/lib/db';
import type { LabelRef } from '@/lib/types';

export async function listLabels(projectId: number) {
  return query<LabelRef>(`SELECT Id AS id, Name AS name, Color AS color FROM Labels WHERE ProjectId=@projectId ORDER BY Name`, { projectId });
}

export async function createLabel(projectId: number, name: string, color: string): Promise<'ok' | 'exists'> {
  const ex = await query(`SELECT 1 AS x FROM Labels WHERE ProjectId=@projectId AND Name=@name`, { projectId, name });
  if (ex.length) return 'exists';
  await query(`INSERT INTO Labels(ProjectId, Name, Color) VALUES(@projectId, @name, @color)`, { projectId, name, color });
  return 'ok';
}

/** Xoá nhãn: gỡ khỏi các task trước (TaskLabels.LabelId không cascade), rồi xoá nhãn. */
export async function deleteLabel(projectId: number, labelId: number) {
  await query(
    `SET XACT_ABORT ON; BEGIN TRAN;
       DELETE tl FROM TaskLabels tl JOIN Labels l ON l.Id=tl.LabelId WHERE l.Id=@labelId AND l.ProjectId=@projectId;
       DELETE FROM Labels WHERE Id=@labelId AND ProjectId=@projectId;
     COMMIT;`, { projectId, labelId });
}

/** Gán nhãn cho task; chỉ nhận các nhãn thuộc đúng dự án của task. */
export async function setTaskLabels(taskId: number, projectId: number, ids: number[]) {
  await query(
    `DELETE FROM TaskLabels WHERE TaskId=@taskId;
     INSERT INTO TaskLabels(TaskId, LabelId)
       SELECT @taskId, l.Id FROM Labels l
       WHERE l.ProjectId=@projectId AND l.Id IN (SELECT CAST(value AS INT) FROM STRING_SPLIT(@ids, ','))`,
    { taskId, projectId, ids: ids.join(',') });
}
