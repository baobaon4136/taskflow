export const STATUSES = ['To Do', 'In Progress', 'In Review', 'Done'] as const;
export const PRIORITIES = ['Low', 'Medium', 'High'] as const;
export type Status = (typeof STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type ProjectRole = 'Manager' | 'Member';

export interface User {
  id: number;
  fullName: string;
  email: string;
  systemRole: 'Admin' | 'User';
  isActive: boolean;
  mustChangePassword: boolean;
  avatarFile: string | null;
}

export interface Task {
  id: number;
  projectId: number;
  title: string;
  description: string | null;
  priority: Priority;
  status: Status;
  startDate: string | null; // YYYY-MM-DD
  dueDate: string | null;
  assigneeNames: string | null;
  assigneeIds: string | null; // "1,2,3"
  subtaskTotal: number;
  subtaskDone: number;
  blockedCount: number; // số task phải xong trước mà chưa xong
  labels: LabelRef[];
}

export interface LabelRef { id: number; name: string; color: string }
export interface Subtask { id: number; taskId: number; title: string; isDone: boolean }

export const LABEL_COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#0ea5e9', '#8b5cf6', '#ec4899'] as const;
