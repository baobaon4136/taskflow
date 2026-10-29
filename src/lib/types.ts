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
}
