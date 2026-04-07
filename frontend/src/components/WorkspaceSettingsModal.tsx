import { useState, useEffect, useCallback } from 'react';
import { X, Search, UserPlus, Trash2, Crown, Users, AlertTriangle } from 'lucide-react';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { userApi, workspaceApi } from '../lib/api';
import type { User, Workspace } from '../types';
import './WorkspaceSettingsModal.css';

interface WorkspaceSettingsModalProps {
  workspace: Workspace;
  onClose: () => void;
}

export function WorkspaceSettingsModal({ workspace, onClose }: WorkspaceSettingsModalProps) {
  const { refreshWorkspaces, setCurrentWorkspace } = useWorkspace();
  const [activeTab, setActiveTab] = useState<'general' | 'members'>('members');
  const [name, setName] = useState(workspace.name);
  const [description, setDescription] = useState(workspace.description || '');
  const [searchEmail, setSearchEmail] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [members, setMembers] = useState<User[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Get current user ID
  const currentUserId = (() => {
    try {
      const userStr = localStorage.getItem('auth_user');
      return userStr ? JSON.parse(userStr)._id : null;
    } catch {
      return null;
    }
  })();

  // owner_id is User type when populated
  const ownerId = (workspace.owner_id as User)?._id || workspace.owner_id;
  const isOwner = ownerId === currentUserId;

  // Load members
  useEffect(() => {
    if (workspace.member_ids) {
      // member_ids might be populated objects or just IDs
      const memberList = workspace.member_ids.map((m: string | User) => {
        if (typeof m === 'object' && m !== null) {
          return m as User;
        }
        return null;
      }).filter((m): m is User => m !== null);
      setMembers(memberList);
    }
  }, [workspace.member_ids]);

  // Search users
  const handleSearch = useCallback(async () => {
    if (!searchEmail.trim() || searchEmail.length < 2) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const results = await userApi.searchUsers(searchEmail);
      // Filter out users who are already members
      const memberIds = members.map(m => m._id);
      setSearchResults(results.filter(u => !memberIds.includes(u._id)));
    } catch (error) {
      console.error('Search failed:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, [searchEmail, members]);

  // Debounced search
  useEffect(() => {
    const timeout = setTimeout(handleSearch, 300);
    return () => clearTimeout(timeout);
  }, [handleSearch]);

  // Add member
  const handleAddMember = async (user: User) => {
    try {
      await workspaceApi.addMember(workspace._id, user._id);
      setMembers(prev => [...prev, user]);
      setSearchResults(prev => prev.filter(u => u._id !== user._id));
      setSearchEmail('');
      refreshWorkspaces();
    } catch (error) {
      console.error('Failed to add member:', error);
    }
  };

  // Remove member
  const handleRemoveMember = async (userId: string) => {
    if (!isOwner) return;
    
    try {
      await workspaceApi.removeMember(workspace._id, userId);
      setMembers(prev => prev.filter(m => m._id !== userId));
      refreshWorkspaces();
    } catch (error) {
      console.error('Failed to remove member:', error);
    }
  };

  // Update workspace
  const handleUpdateWorkspace = async () => {
    if (!isOwner) return;
    
    setIsUpdating(true);
    try {
      await workspaceApi.updateWorkspace(workspace._id, { name, description });
      refreshWorkspaces();
    } catch (error) {
      console.error('Failed to update workspace:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  // Delete workspace
  const handleDeleteWorkspace = async () => {
    if (!isOwner) return;
    
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await workspaceApi.deleteWorkspace(workspace._id);
      await refreshWorkspaces();
      setCurrentWorkspace(null); // Reset to trigger workspace selection
      onClose();
    } catch (error: unknown) {
      console.error('Failed to delete workspace:', error);
      // Extract error message from API response
      const axiosError = error as { response?: { data?: { error?: { message?: string; code?: string } } } };
      const errorMessage = axiosError.response?.data?.error?.message || 'Failed to delete workspace';
      setDeleteError(errorMessage);
      setShowDeleteConfirm(false);
    } finally {
      setIsDeleting(false);
    }
  };

  // Get user initials
  const getInitials = (user: User) => {
    if (user.name) {
      return user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    }
    return user.email[0].toUpperCase();
  };

  // Get owner info
  const getOwnerInfo = (): User | null => {
    if (typeof workspace.owner_id === 'object' && workspace.owner_id !== null) {
      return workspace.owner_id as User;
    }
    // owner_id is User type, so access _id
    const ownerId = (workspace.owner_id as User)?._id;
    return members.find(m => m._id === ownerId) || null;
  };

  const owner = getOwnerInfo();

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="workspace-settings-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            <Users size={20} />
            Workspace Settings
          </h2>
          <button type="button" className="close-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="modal-tabs">
          <button
            type="button"
            className={`tab ${activeTab === 'members' ? 'active' : ''}`}
            onClick={() => setActiveTab('members')}
          >
            Members ({members.length})
          </button>
          <button
            type="button"
            className={`tab ${activeTab === 'general' ? 'active' : ''}`}
            onClick={() => setActiveTab('general')}
          >
            Edit Details
          </button>
        </div>

        <div className="modal-content">
          {activeTab === 'members' ? (
            <div className="members-tab">
              {/* Search to add members */}
              {isOwner && (
                <div className="search-section">
                  <label>Invite members by email</label>
                  <div className="search-input-wrapper">
                    <Search size={16} className="search-icon" />
                    <input
                      type="text"
                      placeholder="Search by email..."
                      value={searchEmail}
                      onChange={e => setSearchEmail(e.target.value)}
                    />
                  </div>
                  
                  {isSearching && <div className="search-status">Searching...</div>}
                  
                  {searchResults.length > 0 && (
                    <ul className="search-results">
                      {searchResults.map(user => (
                        <li key={user._id}>
                          <div className="user-info">
                            <div className="user-avatar">
                              {user.avatar_url ? (
                                <img src={user.avatar_url} alt={user.name || user.email} />
                              ) : (
                                <span>{getInitials(user)}</span>
                              )}
                            </div>
                            <div className="user-details">
                              <span className="user-name">{user.name || user.email}</span>
                              <span className="user-email">{user.email}</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            className="add-member-btn"
                            onClick={() => handleAddMember(user)}
                          >
                            <UserPlus size={16} />
                            Add
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  
                  {searchEmail.length >= 2 && !isSearching && searchResults.length === 0 && (
                    <div className="search-status">No users found</div>
                  )}
                </div>
              )}

              {/* Current members list */}
              <div className="members-list-section">
                <label>Members</label>
                <ul className="members-list">
                  {owner && (
                    <li className="member-item owner">
                      <div className="user-info">
                        <div className="user-avatar">
                          {owner.avatar_url ? (
                            <img src={owner.avatar_url} alt={owner.name || owner.email} />
                          ) : (
                            <span>{getInitials(owner)}</span>
                          )}
                        </div>
                        <div className="user-details">
                          <span className="user-name">
                            {owner.name || owner.email}
                            <Crown size={14} className="owner-badge" />
                          </span>
                          <span className="user-email">{owner.email}</span>
                        </div>
                      </div>
                      <span className="role-badge">Owner</span>
                    </li>
                  )}
                  
                  {members
                    .filter(m => m._id !== (owner?._id || workspace.owner_id))
                    .map(member => (
                      <li key={member._id} className="member-item">
                        <div className="user-info">
                          <div className="user-avatar">
                            {member.avatar_url ? (
                              <img src={member.avatar_url} alt={member.name || member.email} />
                            ) : (
                              <span>{getInitials(member)}</span>
                            )}
                          </div>
                          <div className="user-details">
                            <span className="user-name">{member.name || member.email}</span>
                            <span className="user-email">{member.email}</span>
                          </div>
                        </div>
                        {isOwner && (
                          <button
                            type="button"
                            className="remove-member-btn"
                            onClick={() => handleRemoveMember(member._id)}
                            title="Remove member"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </li>
                    ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="general-tab">
              <div className="form-group">
                <label>Workspace Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  disabled={!isOwner}
                />
              </div>
              
              <div className="form-group">
                <label>Description</label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Optional description..."
                  rows={3}
                  disabled={!isOwner}
                />
              </div>
              
              {isOwner && (
                <button
                  type="button"
                  className="save-btn"
                  onClick={handleUpdateWorkspace}
                  disabled={isUpdating || !name.trim()}
                >
                  {isUpdating ? 'Saving...' : 'Save Changes'}
                </button>
              )}

              {/* Danger Zone - Delete Workspace */}
              {isOwner && (
                <div className="danger-zone">
                  <h3>
                    <AlertTriangle size={18} />
                    Danger Zone
                  </h3>
                  
                  {deleteError && (
                    <div className="delete-error">
                      <AlertTriangle size={16} />
                      <span>{deleteError}</span>
                    </div>
                  )}
                  
                  {!showDeleteConfirm ? (
                    <button
                      type="button"
                      className="delete-workspace-btn"
                      onClick={() => setShowDeleteConfirm(true)}
                    >
                      <Trash2 size={16} />
                      Delete Workspace
                    </button>
                  ) : (
                    <div className="delete-confirm">
                      <p>Are you sure? This action cannot be undone.</p>
                      <p className="delete-hint">You must delete all tasks before deleting the workspace.</p>
                      <div className="delete-actions">
                        <button
                          type="button"
                          className="cancel-delete-btn"
                          onClick={() => setShowDeleteConfirm(false)}
                          disabled={isDeleting}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="confirm-delete-btn"
                          onClick={handleDeleteWorkspace}
                          disabled={isDeleting}
                        >
                          {isDeleting ? 'Deleting...' : 'Yes, Delete Workspace'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
