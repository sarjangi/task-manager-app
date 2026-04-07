import { memo } from 'react';
import type { Task, TaskStatus } from '../types';
import TaskCard from './TaskCard';
import './TaskColumn.css';

interface TaskColumnProps {
  title: string;
  status: TaskStatus;
  color: string;
  tasks: Task[];
  onTaskUpdate: (taskId: string, updates: Partial<Task>) => void;
  onTaskDelete: (taskId: string) => void;
  onTaskMove: (taskId: string, newStatus: TaskStatus) => void;
  onTaskClick?: (task: Task) => void;
  onlineUserIds?: string[];
}

const statusIcons: Record<TaskStatus, string> = {
  todo: '📋',
  in_progress: '🔄',
  done: '✅',
};

function TaskColumn({
  title,
  status,
  tasks,
  onTaskUpdate,
  onTaskDelete,
  onTaskMove,
  onTaskClick,
  onlineUserIds = [],
}: TaskColumnProps) {
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.currentTarget.classList.add('drag-over');
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.currentTarget.classList.remove('drag-over');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
    
    const taskId = e.dataTransfer.getData('taskId');
    if (taskId) {
      onTaskMove(taskId, status);
    }
  };

  return (
    <div 
      className="task-column"
      data-status={status}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="task-column-header">
        <h3>
          <span className="column-icon">{statusIcons[status]}</span>
          {title}
        </h3>
        <span className="task-count">{tasks.length}</span>
      </div>
      <div className="task-column-content">
        {tasks.length === 0 ? (
          <div className="empty-column">
            <p>Drop tasks here</p>
          </div>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task._id}
              task={task}
              onUpdate={onTaskUpdate}
              onDelete={onTaskDelete}
              onClick={onTaskClick}
              onlineUserIds={onlineUserIds}
            />
          ))
        )}
      </div>
    </div>
  );
}

// Custom comparison - only re-render when tasks or online status changes
function arePropsEqual(prevProps: TaskColumnProps, nextProps: TaskColumnProps): boolean {
  if (prevProps.title !== nextProps.title) return false;
  if (prevProps.status !== nextProps.status) return false;
  if (prevProps.tasks.length !== nextProps.tasks.length) return false;
  // Deep compare tasks
  if (JSON.stringify(prevProps.tasks) !== JSON.stringify(nextProps.tasks)) return false;
  // Compare online user IDs
  if (prevProps.onlineUserIds?.join(',') !== nextProps.onlineUserIds?.join(',')) return false;
  return true;
}

export default memo(TaskColumn, arePropsEqual);
