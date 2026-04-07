import { useState } from 'react';
import type { Task, UpdateTaskInput } from '../types';
import TaskComments from './TaskComments';
import UserSelect from './UserSelect';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { taskApi } from '../lib/api';
import { Socket } from 'socket.io-client';
import './TaskDetailModal.css';

interface TaskDetailModalProps {
  task: Task;
  socket: Socket | null;
  currentUserId: string;
  onClose: () => void;
  onUpdate?: (task: Task) => void;
}

function getInitials(name: string): string {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

function getAvatarColor(name: string): string {
  const colors = ['#f87171', '#fb923c', '#fbbf24', '#a3e635', '#34d399', '#22d3d8', '#60a5fa', '#a78bfa', '#f472b6'];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export default function TaskDetailModal({ task, socket, currentUserId, onClose, onUpdate }: TaskDetailModalProps) {
  const { currentWorkspace } = useWorkspace();
  const [isEditingAssignees, setIsEditingAssignees] = useState(false);
  const [assignedIds, setAssignedIds] = useState<string[]>(
    task.assigned_to?.map(u => u._id) || []
  );
  const [saving, setSaving] = useState(false);

  // Get workspace members for assignment
  const workspaceMembers = currentWorkspace?.member_ids || [];

  const handleSaveAssignees = async () => {
    setSaving(true);
    try {
      const input: UpdateTaskInput = { assigned_to: assignedIds };
      const updatedTask = await taskApi.updateTask(task._id, input);
      onUpdate?.(updatedTask);
      setIsEditingAssignees(false);
    } catch (err) {
      console.error('Failed to update assignees:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content task-detail-modal" onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>&times;</button>
        <h2>{task.title}</h2>
        {task.description && <p className="task-description">{task.description}</p>}
        
        <div className="task-meta">
          <span className={`priority-badge priority-${task.priority}`}>
            {task.priority}
          </span>
          <span className={`status-badge status-${task.status}`}>
            {task.status.replace('_', ' ')}
          </span>
          {task.due_date && (
            <span className="due-date">
              📅 {new Date(task.due_date).toLocaleDateString()}
            </span>
          )}
        </div>

        <div className="assignees-section">
          <div className="section-header">
            <span className="section-title">Assigned To</span>
            {!isEditingAssignees && (
              <button 
                className="btn-edit" 
                onClick={() => setIsEditingAssignees(true)}
              >
                Edit
              </button>
            )}
          </div>
          
          {isEditingAssignees ? (
            <div className="assignees-edit">
              <UserSelect
                selectedIds={assignedIds}
                onChange={setAssignedIds}
                placeholder="Select team members..."
                availableUsers={workspaceMembers}
              />
              <div className="edit-actions">
                <button 
                  className="btn-cancel" 
                  onClick={() => {
                    setAssignedIds(task.assigned_to?.map(u => u._id) || []);
                    setIsEditingAssignees(false);
                  }}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button 
                  className="btn-save" 
                  onClick={handleSaveAssignees}
                  disabled={saving}
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          ) : (
            <div className="assignees-list">
              {task.assigned_to && task.assigned_to.length > 0 ? (
                task.assigned_to.map(user => (
                  <div key={user._id} className="assignee">
                    <span 
                      className="assignee-avatar" 
                      style={{ background: getAvatarColor(user.name) }}
                    >
                      {getInitials(user.name)}
                    </span>
                    <span className="assignee-name">{user.name}</span>
                  </div>
                ))
              ) : (
                <span className="no-assignees">No one assigned</span>
              )}
            </div>
          )}
        </div>

        <TaskComments taskId={task._id} socket={socket} currentUserId={currentUserId} />
      </div>
    </div>
  );
}
