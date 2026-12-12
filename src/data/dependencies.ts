import { query } from '@/lib/db';
import type { Status } from '@/lib/types';

export interface DepRow { id: number; title: string; status: Status; dueDate: string | null }

/** Các task phải xong trước task này. */
export async function listBlockedBy(taskId: number) {
  return query<DepRow>(
    `SELECT b.Id AS id, b.Title AS title, b.Status AS status, CONVERT(varchar(10), b.DueDate, 23) AS dueDate
     FROM TaskDependencies d JOIN Tasks b ON b.Id=d.DependsOnId WHERE d.TaskId=@taskId ORDER BY b.Title`, { taskId });
}

/** Các task đang chờ task này. */
export async function listBlocking(taskId: number) {
  return query<DepRow>(
    `SELECT b.Id AS id, b.Title AS title, b.Status AS status, CONVERT(varchar(10), b.DueDate, 23) AS dueDate
     FROM TaskDependencies d JOIN Tasks b ON b.Id=d.TaskId WHERE d.DependsOnId=@taskId ORDER BY b.Title`, { taskId });
}

/** Tiêu đề các task chặn chưa Done (dùng để từ chối khi kéo sang Done). */
export async function unfinishedBlockers(taskId: number): Promise<string[]> {
  const r = await query<{ title: string }>(
    `SELECT b.Title AS title FROM TaskDependencies d JOIN Tasks b ON b.Id=d.DependsOnId
     WHERE d.TaskId=@taskId AND b.Status<>N'Done' ORDER BY b.Title`, { taskId });
  return r.map((x) => x.title);
}

export type AddResult = 'ok' | 'self' | 'other_project' | 'exists' | 'cycle';

/** Thêm "taskId cần dependsOnId xong trước". Chặn: tự phụ thuộc, khác dự án, trùng, và vòng lặp (A→B→…→A). */
export async function addDependency(taskId: number, dependsOnId: number): Promise<AddResult> {
  if (taskId === dependsOnId) return 'self';
  const same = await query(`SELECT 1 AS x FROM Tasks a JOIN Tasks b ON b.ProjectId=a.ProjectId WHERE a.Id=@taskId AND b.Id=@dependsOnId`, { taskId, dependsOnId });
  if (!same.length) return 'other_project';
  const ex = await query(`SELECT 1 AS x FROM TaskDependencies WHERE TaskId=@taskId AND DependsOnId=@dependsOnId`, { taskId, dependsOnId });
  if (ex.length) return 'exists';
  // Phát hiện vòng: nếu dependsOnId (trực tiếp hoặc gián tiếp) đã phụ thuộc vào taskId thì thêm cạnh này sẽ tạo vòng
  const cyc = await query(
    `WITH chain AS (
       SELECT DependsOnId AS id FROM TaskDependencies WHERE TaskId=@dependsOnId
       UNION ALL
       SELECT d.DependsOnId FROM TaskDependencies d JOIN chain c ON d.TaskId=c.id)
     SELECT TOP 1 1 AS x FROM chain WHERE id=@taskId OPTION (MAXRECURSION 200)`, { taskId, dependsOnId });
  if (cyc.length) return 'cycle';
  await query(`INSERT INTO TaskDependencies(TaskId, DependsOnId) VALUES(@taskId, @dependsOnId)`, { taskId, dependsOnId });
  return 'ok';
}

export async function removeDependency(taskId: number, dependsOnId: number) {
  await query(`DELETE FROM TaskDependencies WHERE TaskId=@taskId AND DependsOnId=@dependsOnId`, { taskId, dependsOnId });
}
