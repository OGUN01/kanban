export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'done';
export type TaskCategory = 'youtube' | 'engineering' | 'product' | 'admin';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
  description?: string;
  url?: string;
  urls?: string[];
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  category: TaskCategory;
  position: number;
  estimated_time?: number;
  due_date?: string;
  created_at?: string;
  subtasks?: Subtask[];
}

export const CATEGORIES: Record<TaskCategory, { label: string; color: string; icon: string }> = {
  youtube: { label: 'YouTube', color: 'bg-red-500/10 text-red-500 border-red-500/20', icon: 'Video' },
  engineering: { label: 'Engineering', color: 'bg-blue-500/10 text-blue-500 border-blue-500/20', icon: 'Code' },
  product: { label: 'Product', color: 'bg-purple-500/10 text-purple-500 border-purple-500/20', icon: 'Rocket' },
  admin: { label: 'Admin', color: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20', icon: 'ClipboardList' },
};

export const STATUSES: Record<TaskStatus, { label: string; color: string }> = {
  backlog: { label: 'Future Targets', color: 'border-zinc-800' },
  todo: { label: 'Today', color: 'border-blue-900/50' },
  in_progress: { label: 'In Progress', color: 'border-amber-900/50' },
  done: { label: 'Completed', color: 'border-emerald-900/50' },
};
