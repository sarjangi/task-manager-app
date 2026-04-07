
import type { Task } from '../types';
import './TaskReportModal.css';

interface TaskReportModalProps {
  tasks: Task[];
  onClose: () => void;
}

function getStatusClass(status: string): string {
  switch (status) {
    case 'todo': return 'status-todo';
    case 'in_progress': return 'status-progress';
    case 'done': return 'status-done';
    default: return '';
  }
}

function formatStatus(status: string): string {
  switch (status) {
    case 'todo': return 'To Do';
    case 'in_progress': return 'In Progress';
    case 'done': return 'Done';
    default: return status.replace('_', ' ');
  }
}

export default function TaskReportModal({ tasks, onClose }: TaskReportModalProps) {
  return (
    <div className="report-modal-overlay" onClick={onClose}>
      <div className="report-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Task Report</h3>
          <button className="btn-close" onClick={onClose}>&times;</button>
        </div>
        <div className="report-table-wrapper">
          <table className="report-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Status</th>
                <th>Assigned To</th>
                <th>Created By</th>
                <th>Date Created</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map(task => (
                <tr key={task._id}>
                  <td className="task-title">{task.title}</td>
                  <td>
                    <span className={`status-badge ${getStatusClass(task.status)}`}>
                      {formatStatus(task.status)}
                    </span>
                  </td>
                  <td>{(task.assigned_to ?? []).map(u => u.name).join(', ') || <span className="empty-cell">—</span>}</td>
                  <td>{task.created_by?.name || <span className="empty-cell">—</span>}</td>
                  <td className="date-cell">{new Date(task.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
              {tasks.length === 0 && (
                <tr>
                  <td colSpan={5} className="empty-state">No tasks found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
