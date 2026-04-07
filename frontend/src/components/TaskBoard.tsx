
// All imports in this file are used. No unused code found. Following best practices for clarity and maintainability.
import { useEffect, useState, useRef, lazy, Suspense, useCallback, useMemo } from 'react';
import { Socket } from 'socket.io-client';
import type { Task, TaskStatus, UpdateTaskInput, OnlineUser } from '../types';
import { taskApi } from '../lib/api';
import { useToast } from '../contexts/ToastContext';
import { useAuth } from '../contexts/AuthContext';
import TaskColumn from './TaskColumn.tsx';
import ConfirmDialog from './ConfirmDialog';
import OnlineUsers from './OnlineUsers';
import './TaskBoard.css';

// Lazy load modals for better initial load performance
const TaskDetailModal = lazy(() => import('./TaskDetailModal'));
const NewTaskForm = lazy(() => import('./NewTaskForm.tsx'));
const TaskReportModal = lazy(() => import('./TaskReportModal'));

interface TaskBoardProps {
  projectId: string;
  socket: Socket | null;
}

const TaskBoard: React.FC<TaskBoardProps> = ({ projectId, socket }) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showNewTaskForm, setShowNewTaskForm] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; taskId: string | null }>({
    isOpen: false,
    taskId: null,
  });
  const { addToast } = useToast();
  const { user } = useAuth();
  // Track events triggered by current user to avoid self-notifications
  const pendingActions = useRef<Set<string>>(new Set());
  const currentUserId = user?._id || 'unknown';

  const columns: { status: TaskStatus; title: string; color: string }[] = [
    { status: 'todo', title: 'To Do', color: '#64748b' },
    { status: 'in_progress', title: 'In Progress', color: '#60a5fa' },
    { status: 'done', title: 'Done', color: '#10b981' },
  ];

  const loadTasks = useCallback(async () => {
    try {
      setLoading(true);
      const data = await taskApi.getTasks(projectId);
      setTasks(data);
      setError(null);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: { message?: string } } } };
      setError(error.response?.data?.error?.message || 'Failed to load tasks');
      console.error('Error loading tasks:', err);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  // Listen for real-time updates
  useEffect(() => {
    if (!socket) return;

    socket.on('task:created', (task: Task) => {
      setTasks((prev) => [...prev, task]);
      // Show notification if not from current user action
      if (!pendingActions.current.has(`create-${task._id}`)) {
        addToast({
          type: 'info',
          title: 'New task created',
          message: `"${task.title}" was added`,
        });
      }
      pendingActions.current.delete(`create-${task._id}`);
    });

    socket.on('task:updated', (task: Task) => {
      setTasks((prev) =>
        prev.map((t) => (t._id === task._id ? task : t))
      );
      // Show notification if not from current user action
      if (!pendingActions.current.has(`update-${task._id}`)) {
        addToast({
          type: 'info',
          title: 'Task updated',
          message: `"${task.title}" was modified`,
        });
      }
      pendingActions.current.delete(`update-${task._id}`);
    });

    socket.on('task:deleted', (data: { id: string; title?: string }) => {
      setTasks((prev) => prev.filter((t) => t._id !== data.id));
      // Show notification if not from current user action
      if (!pendingActions.current.has(`delete-${data.id}`)) {
        addToast({
          type: 'warning',
          title: 'Task deleted',
          message: data.title ? `"${data.title}" was removed` : 'A task was removed',
        });
      }
      pendingActions.current.delete(`delete-${data.id}`);
    });

    socket.on('tasks:reordered', (data: { tasks: Task[] }) => {
      setTasks((prev) => {
        const updated = [...prev];
        data.tasks.forEach((task) => {
          const index = updated.findIndex((t) => t._id === task._id);
          if (index !== -1) {
            updated[index] = task;
          }
        });
        return updated;
      });
    });

    // Presence events
    socket.on('users:online', (data: { users: OnlineUser[] }) => {
      setOnlineUsers(data.users);
    });

    socket.on('user:joined', (data: { userId: string; userName: string }) => {
      addToast({
        type: 'info',
        title: 'User joined',
        message: `${data.userName} is now online`,
      });
    });

    socket.on('user:left', (data: { userId: string; userName: string }) => {
      addToast({
        type: 'info',
        title: 'User left',
        message: `${data.userName} went offline`,
      });
    });

    return () => {
      socket.off('task:created');
      socket.off('task:updated');
      socket.off('task:deleted');
      socket.off('tasks:reordered');
      socket.off('users:online');
      socket.off('user:joined');
      socket.off('user:left');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket]);

  // Memoize task grouping to prevent unnecessary recalculations
  const tasksByStatus = useMemo(() => {
    const grouped: Record<TaskStatus, Task[]> = {
      todo: [],
      in_progress: [],
      done: [],
    };
    
    tasks.forEach(task => {
      grouped[task.status]?.push(task);
    });
    
    // Sort each group by order
    Object.values(grouped).forEach(group => {
      group.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    });
    
    return grouped;
  }, [tasks]);

  const handleTaskUpdate = useCallback(async (taskId: string, updates: Partial<Task>) => {
    try {
      // Mark as pending to avoid self-notification
      pendingActions.current.add(`update-${taskId}`);
      // Map Task fields to UpdateTaskInput (convert User[] to string[])
      const updateInput: Partial<UpdateTaskInput> = {
        ...updates,
        assigned_to: updates.assigned_to?.map(u => typeof u === 'string' ? u : u._id),
      };
      await taskApi.updateTask(taskId, updateInput);
    } catch (err) {
      console.error('Error updating task:', err);
      pendingActions.current.delete(`update-${taskId}`);
      loadTasks(); // Reload on error
    }
  }, [loadTasks]);

  const handleTaskDelete = useCallback((taskId: string) => {
    setDeleteConfirm({ isOpen: true, taskId });
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!deleteConfirm.taskId) return;
    try {
      // Mark as pending to avoid self-notification
      pendingActions.current.add(`delete-${deleteConfirm.taskId}`);
      await taskApi.deleteTask(deleteConfirm.taskId);
    } catch (err) {
      console.error('Error deleting task:', err);
      pendingActions.current.delete(`delete-${deleteConfirm.taskId}`);
      loadTasks();
    } finally {
      setDeleteConfirm({ isOpen: false, taskId: null });
    }
  }, [deleteConfirm.taskId, loadTasks]);

  const cancelDelete = useCallback(() => {
    setDeleteConfirm({ isOpen: false, taskId: null });
  }, []);

  const handleTaskMove = useCallback(async (taskId: string, newStatus: TaskStatus) => {
    try {
      // Mark as pending to avoid self-notification
      pendingActions.current.add(`update-${taskId}`);
      // Optimistically update UI
      setTasks((prev) =>
        prev.map((t) =>
          t._id === taskId ? { ...t, status: newStatus } : t
        )
      );
      
      // Update on server
      await taskApi.updateTask(taskId, { status: newStatus });
    } catch (err) {
      console.error('Error moving task:', err);
      loadTasks();
    }
  }, [loadTasks]);

  // Memoize online user IDs to prevent array recreation  
  const onlineUserIds = useMemo(() => onlineUsers.map(u => u.odId), [onlineUsers]);

  if (loading) {
    return (
      <div className="task-board-loading">
        <div className="spinner"></div>
        <p>Loading tasks...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="task-board-error">
        <p>❌ {error}</p>
        <button onClick={loadTasks}>Retry</button>
      </div>
    );
  }

  return (
    <div className="task-board">
      <div className="task-board-header">
        <div className="task-board-title-row">
          <h2>Kanban Board</h2>
          <OnlineUsers users={onlineUsers} currentUserId={currentUserId} />
        </div>
        <div className="header-actions">
          <button
            className="btn-primary"
            onClick={() => setShowNewTaskForm(true)}
          >
            + New Task
          </button>
          <button
            className="btn-secondary"
            onClick={() => setShowReport(true)}
          >
            📊 Report
          </button>
        </div>
      </div>

      {showNewTaskForm && (
        <Suspense fallback={<div className="modal-loading"><div className="spinner"></div></div>}>
          <NewTaskForm
            projectId={projectId}
            onClose={() => setShowNewTaskForm(false)}
            onSuccess={(task) => {
              pendingActions.current.add(`create-${task._id}`);
              loadTasks();
            }}
          />
        </Suspense>
      )}

      {showReport && (
        <Suspense fallback={<div className="task-board-loading"><div className="spinner"></div><p>Loading report...</p></div>}>
          <TaskReportModal tasks={tasks} onClose={() => setShowReport(false)} />
        </Suspense>
      )}

      <div className="task-board-columns">
        {columns.map((column) => (
          <TaskColumn
            key={column.status}
            title={column.title}
            status={column.status}
            color={column.color}
            tasks={tasksByStatus[column.status]}
            onTaskUpdate={handleTaskUpdate}
            onTaskDelete={handleTaskDelete}
            onTaskMove={handleTaskMove}
            onTaskClick={setSelectedTask}
            onlineUserIds={onlineUserIds}
          />
        ))}

      {selectedTask && (
        <Suspense fallback={<div className="modal-loading"><div className="spinner"></div></div>}>
          <TaskDetailModal
            task={selectedTask}
            socket={socket}
            currentUserId={currentUserId}
            onClose={() => setSelectedTask(null)}
            onUpdate={(updatedTask) => {
              setTasks(prev => prev.map(t => t._id === updatedTask._id ? updatedTask : t));
              setSelectedTask(updatedTask);
            }}
          />
        </Suspense>
      )}
      </div>

      <ConfirmDialog
        isOpen={deleteConfirm.isOpen}
        title="Delete Task"
        message="Are you sure you want to delete this task? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />
    </div>
  );
};

export default TaskBoard;
