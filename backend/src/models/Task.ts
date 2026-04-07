import mongoose, { Document, Schema } from 'mongoose';

// Only export types and fields that are actually used in the codebase
export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface IComment {
  userId: string;
  text: string;
  createdAt: Date;
}

export interface ITask extends Document {
  project_id: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigned_to?: mongoose.Types.ObjectId[];
  tags?: string[];
  due_date?: Date;
  order?: number;
  created_by: mongoose.Types.ObjectId;
  created_at: Date;
  updated_at: Date;
  comments?: IComment[];
}

const commentSchema = new Schema<IComment>({
  userId: {
    type: String,
    required: true,
  },
  text: {
    type: String,
    required: true,
    trim: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
}, { _id: false });

const taskSchema = new Schema<ITask>({
  project_id: {
    type: Schema.Types.ObjectId,
    ref: 'Project',
    required: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    default: '',
  },
  status: {
    type: String,
    enum: ['todo', 'in_progress', 'done'],
    default: 'todo',
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium',
  },
  assigned_to: [{
    type: Schema.Types.ObjectId,
    ref: 'User',
  }],
  tags: {
    type: [String],
    default: [],
  },
  due_date: {
    type: Date,
  },
  order: {
    type: Number,
    default: 0,
  },
  created_by: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  created_at: {
    type: Date,
    default: Date.now,
  },

  updated_at: {
    type: Date,
    default: Date.now,
  },

  comments: {
    type: [commentSchema],
    default: [],
  },

}, { timestamps: true });

// Performance indexes for common query patterns
taskSchema.index({ project_id: 1 }); // Filter tasks by project
taskSchema.index({ project_id: 1, status: 1 }); // Filter by project + status
taskSchema.index({ assigned_to: 1 }); // Find tasks assigned to user
taskSchema.index({ created_by: 1 }); // Find tasks created by user
taskSchema.index({ due_date: 1 }); // Sort/filter by due date

export const Task = mongoose.model<ITask>('Task', taskSchema);
