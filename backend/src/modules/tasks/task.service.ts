

import { Task, Project } from '../../models/index.js';
import { NotFoundError } from '../../common/errors.js';
import type {
  CreateTaskInput,
  UpdateTaskInput,
  ReorderTasksInput,
  GetTasksQuery,
} from './task.schema.js';

export class TaskService {
  /**
   * Add a comment to a task
   */
  async addComment(taskId: string, userId: string, text: string) {
    const task = await Task.findById(taskId);
    if (!task) {
      throw NotFoundError('Task');
    }
    const comment = {
      userId,
      text,
      createdAt: new Date(),
    };
    
    // Initialize comments array if not present
    if (!task.comments) {
      task.comments = [];
    }
    task.comments.push(comment);
    await task.save();
    return comment;
  }
  /**
   * Get all tasks for a project with optional filters
   */
  async getTasks(query: GetTasksQuery, _userId: string) {
    const { project_id, status, assigned_to } = query;

    // Verify user has access to the project
    const project = await Project.findById(project_id);
    if (!project) {
      throw NotFoundError('Project');
    }

    // Build filter
    const filter: any = { project_id };
    if (status) filter.status = status;
    if (assigned_to) filter.assigned_to = assigned_to;

    const tasks = await Task.find(filter)
      .sort({ order: 1, created_at: 1 }) // Sort by order, then creation time
      .populate('assigned_to', 'name email avatar_url')
      .populate('created_by', 'name email avatar_url')
      .lean();

    return tasks;
  }

  /**
   * Get a single task by ID
   */
  async getTaskById(taskId: string, _userId: string) {
    const task = await Task.findById(taskId)
      .populate('assigned_to', 'name email avatar_url')
      .populate('created_by', 'name email avatar_url')
      .lean();

    if (!task) {
      throw NotFoundError('Task');
    }

    // Verify user has access to the project
    const project = await Project.findById(task.project_id);
    if (!project) {
      throw NotFoundError('Project');
    }

    return task;
  }

  /**
   * Create a new task
   */
  async createTask(input: CreateTaskInput, userId: string) {
    const { project_id } = input;

    // Verify project exists
    const project = await Project.findById(project_id);
    if (!project) {
      throw NotFoundError('Project');
    }

    // Get the highest order number for this project and status
    const lastTask = await Task.findOne({
      project_id,
      status: input.status || 'todo',
    })
      .sort({ order: -1 })
      .lean();

    // Start order from 1, not 0
    const nextOrder = lastTask?.order != null && lastTask.order > 0 ? lastTask.order + 1 : 1;
    const order = input.order ?? nextOrder;

    const task = await Task.create({
      ...input,
      order,
      created_by: userId,
    });

    // Populate relations
    await task.populate('assigned_to', 'name email avatar_url');
    await task.populate('created_by', 'name email avatar_url');

    return task.toObject();
  }

  /**
   * Update a task
   */
  async updateTask(taskId: string, input: UpdateTaskInput, _userId: string) {
    const task = await Task.findById(taskId);

    if (!task) {
      throw NotFoundError('Task');
    }

    // Update fields
    Object.assign(task, input);
    await task.save();

    // Populate relations
    await task.populate('assigned_to', 'name email avatar_url');
    await task.populate('created_by', 'name email avatar_url');

    return task.toObject();
  }

  /**
   * Delete a task
   */
  async deleteTask(taskId: string, _userId: string) {
    const task = await Task.findById(taskId);

    if (!task) {
      throw NotFoundError('Task');
    }

    await task.deleteOne();
    return { id: taskId };
  }

  /**
   * Reorder tasks (for drag and drop)
   */
  async reorderTasks(input: ReorderTasksInput, _userId: string) {
    const { project_id, status, task_ids } = input;

    // Verify project exists
    const project = await Project.findById(project_id);
    if (!project) {
      throw NotFoundError('Project');
    }

    // Update order for each task
    const updates = task_ids.map((taskId, index) =>
      Task.findByIdAndUpdate(
        taskId,
        { order: index, status },
        { new: true }
      ).lean()
    );

    const tasks = await Promise.all(updates);

    return tasks.filter((task) => task !== null);
  }
}

export const taskService = new TaskService();
