
import axios from 'axios';
import type { Task, CreateTaskInput, UpdateTaskInput, Comment, User, Workspace, Project } from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: `${API_URL}/api/v1`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to all requests from localStorage
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 errors - clear auth and redirect
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      window.location.reload();
    }
    return Promise.reject(error);
  }
);

export const userApi = {
  getUsers: async (): Promise<User[]> => {
    const { data } = await api.get<{ success: boolean; data: User[] }>('/auth/users');
    return data.data;
  },

  searchUsers: async (email: string): Promise<User[]> => {
    const { data } = await api.get<{ success: boolean; data: User[] }>(
      `/auth/users/search?email=${encodeURIComponent(email)}`
    );
    return data.data;
  },
};

export const taskApi = {
  getTasks: async (projectId: string): Promise<Task[]> => {
    const { data } = await api.get<{ success: boolean; data: Task[] }>(
      `/tasks?project_id=${projectId}`
    );
    return data.data;
  },

  getComments: async (taskId: string): Promise<Comment[]> => {
    const { data } = await api.get<{ success: boolean; data: Comment[] }>(
      `/tasks/${taskId}/comments`
    );
    return data.data;
  },

  addComment: async (taskId: string, text: string): Promise<Comment> => {
    const { data } = await api.post<{ success: boolean; data: Comment }>(
      `/tasks/${taskId}/comments`,
      { text }
    );
    return data.data;
  },

  getTask: async (taskId: string): Promise<Task> => {
    const { data } = await api.get<{ success: boolean; data: Task }>(
      `/tasks/${taskId}`
    );
    return data.data;
  },

  createTask: async (input: CreateTaskInput): Promise<Task> => {
    const { data } = await api.post<{ success: boolean; data: Task }>(
      '/tasks',
      input
    );
    return data.data;
  },

  updateTask: async (
    taskId: string,
    input: UpdateTaskInput
  ): Promise<Task> => {
    const { data } = await api.patch<{ success: boolean; data: Task }>(
      `/tasks/${taskId}`,
      input
    );
    return data.data;
  },

  deleteTask: async (taskId: string): Promise<void> => {
    await api.delete(`/tasks/${taskId}`);
  },

  reorderTasks: async (
    projectId: string,
    status: string,
    taskIds: string[]
  ): Promise<Task[]> => {
    const { data } = await api.post<{ success: boolean; data: Task[] }>(
      '/tasks/reorder',
      {
        project_id: projectId,
        status,
        task_ids: taskIds,
      }
    );
    return data.data;
  },
};

export const workspaceApi = {
  getWorkspaces: async (): Promise<Workspace[]> => {
    const { data } = await api.get<{ success: boolean; data: Workspace[] }>('/workspaces');
    return data.data;
  },

  createWorkspace: async (name: string, description?: string): Promise<Workspace> => {
    const { data } = await api.post<{ success: boolean; data: Workspace }>(
      '/workspaces',
      { name, description }
    );
    return data.data;
  },

  updateWorkspace: async (id: string, updates: { name?: string; description?: string }): Promise<Workspace> => {
    const { data } = await api.patch<{ success: boolean; data: Workspace }>(
      `/workspaces/${id}`,
      updates
    );
    return data.data;
  },

  deleteWorkspace: async (id: string): Promise<void> => {
    await api.delete(`/workspaces/${id}`);
  },

  addMember: async (workspaceId: string, userId: string): Promise<Workspace> => {
    const { data } = await api.post<{ success: boolean; data: Workspace }>(
      `/workspaces/${workspaceId}/members`,
      { userId }
    );
    return data.data;
  },

  removeMember: async (workspaceId: string, memberId: string): Promise<Workspace> => {
    const { data } = await api.delete<{ success: boolean; data: Workspace }>(
      `/workspaces/${workspaceId}/members/${memberId}`
    );
    return data.data;
  },
};

export const projectApi = {
  getProjects: async (workspaceId?: string): Promise<Project[]> => {
    const url = workspaceId ? `/projects?workspace_id=${workspaceId}` : '/projects';
    const { data } = await api.get<{ success: boolean; data: Project[] }>(url);
    return data.data;
  },

  createProject: async (workspaceId: string, name: string, description?: string, color?: string): Promise<Project> => {
    const { data } = await api.post<{ success: boolean; data: Project }>(
      '/projects',
      { workspace_id: workspaceId, name, description, color }
    );
    return data.data;
  },

  updateProject: async (id: string, updates: { name?: string; description?: string; color?: string }): Promise<Project> => {
    const { data } = await api.patch<{ success: boolean; data: Project }>(
      `/projects/${id}`,
      updates
    );
    return data.data;
  },

  deleteProject: async (id: string): Promise<void> => {
    await api.delete(`/projects/${id}`);
  },
};
