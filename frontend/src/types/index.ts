
export interface Comment {
  userId: string;
  text: string;
  createdAt: string;
}
export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

// Only export types that are actually used in the codebase
export interface User {
  _id: string;
  email: string;
  name: string;
  avatar_url?: string;
}

export interface OnlineUser {
  odId: string;
  odName: string;
  socketId: string;
  joinedAt: string;
}

export interface Workspace {
  _id: string;
  name: string;
  description: string;
  owner_id: User;
  member_ids: User[];
  created_at: string;
  updated_at: string;
}

export interface Project {
  _id: string;
  workspace_id: string | { _id: string; name: string };
  name: string;
  description: string;
  color: string;
  created_by: User;
  created_at: string;
  updated_at: string;
}

export interface Task {
  _id: string;
  project_id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigned_to?: User[];
  tags?: string[];
  due_date?: string;
  order?: number;
  created_by: User;
  created_at: string;
  updated_at: string;
}

export interface CreateTaskInput {
  project_id: string;
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigned_to?: string[];
  tags?: string[];
  due_date?: string;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigned_to?: string[];
  tags?: string[];
  due_date?: string;
  order?: number;
}
