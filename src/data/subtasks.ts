import { query } from '@/lib/db';
import type { Subtask } from '@/lib/types';

const COLS = `Id AS id, TaskId AS taskId, Title AS title, IsDone AS isDone`;

export async function listSubtasks(taskId: number) {
  return query<Subtask>(`SELECT ${COLS} FROM Subtasks WHERE TaskId=@taskId ORDER BY Position, Id`, { taskId });
}

export async function getSubtask(id: number): Promise<Subtask | null> {
  const r = await query<Subtask>(`SELECT ${COLS} FROM Subtasks WHERE Id=@id`, { id });
  return r[0] ?? null;
}

export async function addSubtask(taskId: number, title: string) {
  await query(
    `INSERT INTO Subtasks(TaskId, Title, Position)
     VALUES(@taskId, @title, ISNULL((SELECT MAX(Position) FROM Subtasks WHERE TaskId=@taskId), 0) + 1)`,
    { taskId, title });
}

export async function setSubtaskDone(id: number, isDone: boolean) {
  await query(`UPDATE Subtasks SET IsDone=@isDone WHERE Id=@id`, { id, isDone });
}

export async function deleteSubtask(id: number) {
  await query(`DELETE FROM Subtasks WHERE Id=@id`, { id });
}
