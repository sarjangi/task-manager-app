import { useState, memo } from 'react';
import { format } from 'date-fns';
import type { Task } from '../types';
import UserAvatar from './UserAvatar';
import './TaskCard.css';

interface TaskCardProps {
  task: Task;
  onUpdate: (taskId: string, updates: Partial<Task>) => void;
  onDelete: (taskId: string) => void;
  onClick?: (task: Task) => void;
  onlineUserIds?: string[];
}

function TaskCard({ task, onUpdate, onDelete, onClick, onlineUserIds = [] }: TaskCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedTitle, setEditedTitle] = useState(task.title);

  const priorityColors = {
    low: '#6b7280',
    medium: '#f59e0b',
    high: '#ef4444',
  };

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('taskId', task._id);
    e.currentTarget.classList.add('dragging');
  };

  const handleDragEnd = (e: React.DragEvent) => {
    e.currentTarget.classList.remove('dragging');
  };

  const handleTitleSave = () => {
    if (editedTitle.trim() && editedTitle !== task.title) {
      onUpdate(task._id, { title: editedTitle });
    }
    setIsEditing(false);
  };

  const handleTitleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleTitleSave();
    } else if (e.key === 'Escape') {
      setEditedTitle(task.title);
      setIsEditing(false);
    }
  };

  const togglePriority = () => {
    const priorities: Array<'low' | 'medium' | 'high'> = ['low', 'medium', 'high'];
    const currentIndex = priorities.indexOf(task.priority);
    const nextPriority = priorities[(currentIndex + 1) % priorities.length];
    onUpdate(task._id, { priority: nextPriority });
  };

  return (
    <div
      className="task-card"
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={() => onClick?.(task)}
      style={{ cursor: onClick ? 'pointer' : undefined }}
    >
      <div className="task-card-header">
        {isEditing ? (
          <input
            type="text"
            className="task-title-input"
            value={editedTitle}
            onChange={(e) => setEditedTitle(e.target.value)}
            onBlur={handleTitleSave}
            onKeyDown={handleTitleKeyDown}
            onClick={(e) => e.stopPropagation()}
            autoFocus
          />
        ) : (
          <h4 onClick={(e) => { e.stopPropagation(); setIsEditing(true); }}>{task.title}</h4>
        )}
        <button
          className="btn-icon btn-delete"
          onClick={(e) => { e.stopPropagation(); onDelete(task._id); }}
          title="Delete task"
          aria-label="Delete task"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {task.description && (
        <p className="task-description">{task.description}</p>
      )}

      <div className="task-meta">
        <button
          className="priority-badge"
          style={{ background: priorityColors[task.priority] }}
          onClick={(e) => { e.stopPropagation(); togglePriority(); }}
          title="Click to change priority"
        >
          {task.priority}
        </button>

        {task.due_date && (
          <span className="due-date">
            {format(new Date(task.due_date), 'MMM d')}
          </span>
        )}
      </div>

      {(task.tags?.length ?? 0) > 0 && (
        <div className="task-tags">
          {(task.tags ?? []).map((tag, index) => (
            <span key={index} className="tag">
              {tag}
            </span>
          ))}
        </div>
      )}

      {task.assigned_to && task.assigned_to.length > 0 && (
        <div className="task-assignees">
          {task.assigned_to.slice(0, 3).map(user => (
            <UserAvatar
              key={user._id}
              name={user.name}
              avatarUrl={user.avatar_url}
              size="xs"
              showOnlineStatus
              isOnline={onlineUserIds.includes(user._id)}
            />
          ))}
          {task.assigned_to.length > 3 && (
            <span className="task-assignee-more">
              +{task.assigned_to.length - 3}
            </span>
          )}
        </div>
      )}

      <div className="task-footer">
        <span className="created-by">
          {task.created_by.name}
        </span>
        <div className="task-footer-actions">
          <button
            className="btn-comment"
            onClick={(e) => { e.stopPropagation(); onClick?.(task); }}
            title="Add comment"
            aria-label="Add comment"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <span>Comment</span>
          </button>
          {(task.order ?? 0) > 0 && <span className="task-order">#{task.order}</span>}
        </div>
      </div>
    </div>
  );
}

// Custom comparison to prevent re-renders when task data hasn't changed
function arePropsEqual(prevProps: TaskCardProps, nextProps: TaskCardProps): boolean {
  // Compare task by stringified value for deep equality
  if (JSON.stringify(prevProps.task) !== JSON.stringify(nextProps.task)) return false;
  // Compare online user IDs
  if (prevProps.onlineUserIds?.join(',') !== nextProps.onlineUserIds?.join(',')) return false;
  // Callbacks are compared by reference - parent should use useCallback
  return true;
}

export default memo(TaskCard, arePropsEqual);
