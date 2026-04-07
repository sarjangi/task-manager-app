import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Plus, Settings, Building2 } from 'lucide-react';
import { useWorkspace } from '../contexts/WorkspaceContext';
import type { Workspace, Project } from '../types';
import './WorkspaceSelector.css';

interface WorkspaceSelectorProps {
  onSettingsClick?: () => void;
}

export default function WorkspaceSelector({ onSettingsClick }: WorkspaceSelectorProps) {
  const {
    workspaces,
    projects,
    currentWorkspace,
    currentProject,
    setCurrentWorkspace,
    setCurrentProject,
    createWorkspace,
    createProject,
  } = useWorkspace();

  const [showDropdown, setShowDropdown] = useState(false);
  const [showNewWorkspaceForm, setShowNewWorkspaceForm] = useState(false);
  const [showNewProjectForm, setShowNewProjectForm] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [newProjectName, setNewProjectName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
        setShowNewWorkspaceForm(false);
        setShowNewProjectForm(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleWorkspaceSelect = (workspace: Workspace) => {
    setCurrentWorkspace(workspace);
    setShowDropdown(false);
  };

  const handleProjectSelect = (project: Project) => {
    setCurrentProject(project);
    setShowDropdown(false);
  };

  const handleCreateWorkspace = async () => {
    if (!newWorkspaceName.trim() || isCreating) return;

    setIsCreating(true);
    try {
      await createWorkspace(newWorkspaceName.trim());
      setNewWorkspaceName('');
      setShowNewWorkspaceForm(false);
      setShowDropdown(false);
    } catch (error) {
      console.error('Failed to create workspace:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const handleCreateProject = async () => {
    if (!newProjectName.trim() || isCreating) return;

    setIsCreating(true);
    try {
      await createProject(newProjectName.trim());
      setNewProjectName('');
      setShowNewProjectForm(false);
      setShowDropdown(false);
    } catch (error) {
      console.error('Failed to create project:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const getProjectColor = (project: Project) => project.color || '#3B82F6';

  return (
    <div className="workspace-selector" ref={dropdownRef}>
      <button
        type="button"
        className="workspace-selector-trigger"
        onClick={() => setShowDropdown(!showDropdown)}
        aria-expanded={showDropdown}
        aria-haspopup="true"
      >
        <div className="workspace-info">
          <span className="workspace-name">
            <Building2 size={14} />
            {currentWorkspace?.name || 'Select Workspace'}
          </span>
          <span className="project-name">
            <span 
              className="project-color-dot" 
              style={{ backgroundColor: currentProject ? getProjectColor(currentProject) : '#6b7280' }}
            />
            {currentProject?.name || 'Select Project'}
          </span>
        </div>
        <ChevronDown size={16} className={`chevron ${showDropdown ? 'open' : ''}`} />
      </button>

      {showDropdown && (
        <div className="workspace-dropdown">
          {/* Workspaces Section */}
          <div className="dropdown-section">
            <div className="dropdown-section-header">
              <span>Workspaces</span>
              <button
                type="button"
                className="add-button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowNewWorkspaceForm(true);
                  setShowNewProjectForm(false);
                }}
                title="New Workspace"
              >
                <Plus size={14} />
              </button>
            </div>

            {showNewWorkspaceForm ? (
              <div className="new-item-form">
                <input
                  type="text"
                  value={newWorkspaceName}
                  onChange={(e) => setNewWorkspaceName(e.target.value)}
                  placeholder="Workspace name..."
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateWorkspace();
                    if (e.key === 'Escape') setShowNewWorkspaceForm(false);
                  }}
                />
                <div className="form-actions">
                  <button 
                    type="button" 
                    className="create-btn"
                    onClick={handleCreateWorkspace} 
                    disabled={isCreating || !newWorkspaceName.trim()}
                  >
                    {isCreating ? 'Creating...' : 'Create'}
                  </button>
                  <button type="button" onClick={() => setShowNewWorkspaceForm(false)} className="cancel">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <ul className="dropdown-list">
                {workspaces.map((workspace) => (
                  <li key={workspace._id}>
                    <button
                      type="button"
                      className={`dropdown-item ${currentWorkspace?._id === workspace._id ? 'active' : ''}`}
                      onClick={() => handleWorkspaceSelect(workspace)}
                    >
                      <Building2 size={14} />
                      <span>{workspace.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Projects Section */}
          {currentWorkspace && (
            <div className="dropdown-section">
              <div className="dropdown-section-header">
                <span>Projects</span>
                <button
                  type="button"
                  className="add-button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowNewProjectForm(true);
                    setShowNewWorkspaceForm(false);
                  }}
                  title="New Project"
                >
                  <Plus size={14} />
                </button>
              </div>

              {showNewProjectForm ? (
                <div className="new-item-form">
                  <input
                    type="text"
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    placeholder="Project name..."
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCreateProject();
                      if (e.key === 'Escape') setShowNewProjectForm(false);
                    }}
                  />
                  <div className="form-actions">
                    <button type="button" onClick={handleCreateProject} disabled={isCreating || !newProjectName.trim()}>
                      {isCreating ? 'Creating...' : 'Create'}
                    </button>
                    <button type="button" onClick={() => setShowNewProjectForm(false)} className="cancel">
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <ul className="dropdown-list">
                  {projects.map((project) => (
                    <li key={project._id}>
                      <button
                        type="button"
                        className={`dropdown-item ${currentProject?._id === project._id ? 'active' : ''}`}
                        onClick={() => handleProjectSelect(project)}
                      >
                        <span 
                          className="project-color-dot" 
                          style={{ backgroundColor: getProjectColor(project) }}
                        />
                        <span>{project.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Settings */}
          {currentWorkspace && onSettingsClick && (
            <div className="dropdown-footer">
              <button type="button" className="settings-button" onClick={onSettingsClick}>
                <Settings size={14} />
                <span>Workspace Settings</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
