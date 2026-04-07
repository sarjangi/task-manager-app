import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { Workspace, Project } from '../types';
import { workspaceApi, projectApi } from '../lib/api';
import { useAuth } from './AuthContext';

interface WorkspaceContextType {
  workspaces: Workspace[];
  projects: Project[];
  currentWorkspace: Workspace | null;
  currentProject: Project | null;
  isLoading: boolean;
  error: string | null;
  setCurrentWorkspace: (workspace: Workspace | null) => void;
  setCurrentProject: (project: Project | null) => void;
  createWorkspace: (name: string, description?: string) => Promise<Workspace>;
  createProject: (name: string, description?: string, color?: string) => Promise<Project>;
  refreshWorkspaces: () => Promise<Workspace[] | undefined | void>;
  refreshProjects: () => Promise<Project[] | undefined | void>;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

const STORAGE_KEY_WORKSPACE = 'current_workspace_id';
const STORAGE_KEY_PROJECT = 'current_project_id';

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { user, token } = useAuth();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentWorkspace, setCurrentWorkspaceState] = useState<Workspace | null>(null);
  const [currentProject, setCurrentProjectState] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshWorkspaces = useCallback(async () => {
    if (!token) return;
    try {
      const data = await workspaceApi.getWorkspaces();
      setWorkspaces(data);
      return data;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: { message?: string } } } };
      console.error('Failed to load workspaces:', err);
      setError(error.response?.data?.error?.message || 'Failed to load workspaces');
      return [];
    }
  }, [token]);

  const refreshProjects = useCallback(async () => {
    if (!token || !currentWorkspace) return;
    try {
      const data = await projectApi.getProjects(currentWorkspace._id);
      setProjects(data);
      return data;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: { message?: string } } } };
      console.error('Failed to load projects:', err);
      setError(error.response?.data?.error?.message || 'Failed to load projects');
      return [];
    }
  }, [token, currentWorkspace]);

  // Load initial data when authenticated
  useEffect(() => {
    async function loadInitialData() {
      if (!token || !user) {
        setWorkspaces([]);
        setProjects([]);
        setCurrentWorkspaceState(null);
        setCurrentProjectState(null);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        // Load workspaces
        const workspacesData = await workspaceApi.getWorkspaces();
        setWorkspaces(workspacesData);

        // Try to restore last workspace from storage
        const savedWorkspaceId = localStorage.getItem(STORAGE_KEY_WORKSPACE);
        let workspace = workspacesData.find(w => w._id === savedWorkspaceId) || workspacesData[0];

        // If no workspaces exist, user needs to create one (no auto-creation)
        if (!workspace && workspacesData.length === 0) {
          // User will be prompted to create a workspace via WorkspaceSelector
          setIsLoading(false);
          return;
        }

        if (workspace) {
          setCurrentWorkspaceState(workspace);
          localStorage.setItem(STORAGE_KEY_WORKSPACE, workspace._id);

          // Load projects for this workspace
          const projectsData = await projectApi.getProjects(workspace._id);
          setProjects(projectsData);

          // Try to restore last project from storage
          const savedProjectId = localStorage.getItem(STORAGE_KEY_PROJECT);
          const project = projectsData.find(p => p._id === savedProjectId) || projectsData[0];

          if (project) {
            setCurrentProjectState(project);
            localStorage.setItem(STORAGE_KEY_PROJECT, project._id);
          }
        }
      } catch (err: unknown) {
        const error = err as { response?: { data?: { error?: { message?: string } } } };
        console.error('Failed to load workspace data:', err);
        setError(error.response?.data?.error?.message || 'Failed to load workspace data');
      } finally {
        setIsLoading(false);
      }
    }

    loadInitialData();
  }, [token, user]);

  // Load projects when workspace changes
  useEffect(() => {
    async function loadProjects() {
      if (!currentWorkspace || !token) return;
      
      try {
        const projectsData = await projectApi.getProjects(currentWorkspace._id);
        setProjects(projectsData);

        // Select first project if none selected or current doesn't belong to workspace
        const savedProjectId = localStorage.getItem(STORAGE_KEY_PROJECT);
        const project = projectsData.find(p => p._id === savedProjectId) || projectsData[0];

        if (project) {
          setCurrentProjectState(project);
          localStorage.setItem(STORAGE_KEY_PROJECT, project._id);
        } else {
          setCurrentProjectState(null);
          localStorage.removeItem(STORAGE_KEY_PROJECT);
        }
      } catch (err: unknown) {
        console.error('Failed to load projects:', err);
      }
    }

    loadProjects();
  }, [currentWorkspace, token]);

  const setCurrentWorkspace = useCallback((workspace: Workspace | null) => {
    setCurrentWorkspaceState(workspace);
    if (workspace) {
      localStorage.setItem(STORAGE_KEY_WORKSPACE, workspace._id);
    } else {
      localStorage.removeItem(STORAGE_KEY_WORKSPACE);
      // Clear projects when workspace is cleared
      setProjects([]);
      setCurrentProjectState(null);
      localStorage.removeItem(STORAGE_KEY_PROJECT);
    }
  }, []);

  const setCurrentProject = useCallback((project: Project | null) => {
    setCurrentProjectState(project);
    if (project) {
      localStorage.setItem(STORAGE_KEY_PROJECT, project._id);
    } else {
      localStorage.removeItem(STORAGE_KEY_PROJECT);
    }
  }, []);

  const createWorkspace = useCallback(async (name: string, description?: string) => {
    const workspace = await workspaceApi.createWorkspace(name, description);
    setWorkspaces(prev => [...prev, workspace]);
    setCurrentWorkspaceState(workspace);
    localStorage.setItem(STORAGE_KEY_WORKSPACE, workspace._id);
    
    // Clear projects - user needs to create their own
    setProjects([]);
    setCurrentProjectState(null);
    localStorage.removeItem(STORAGE_KEY_PROJECT);
    
    return workspace;
  }, []);

  const createProject = useCallback(async (name: string, description?: string, color?: string) => {
    if (!currentWorkspace) throw new Error('No workspace selected');
    
    const project = await projectApi.createProject(currentWorkspace._id, name, description, color);
    setProjects(prev => [...prev, project]);
    setCurrentProjectState(project);
    localStorage.setItem(STORAGE_KEY_PROJECT, project._id);
    
    return project;
  }, [currentWorkspace]);

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces,
        projects,
        currentWorkspace,
        currentProject,
        isLoading,
        error,
        setCurrentWorkspace,
        setCurrentProject,
        createWorkspace,
        createProject,
        refreshWorkspaces,
        refreshProjects,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (context === undefined) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return context;
}
