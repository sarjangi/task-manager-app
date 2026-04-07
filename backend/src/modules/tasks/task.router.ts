import mongoose from 'mongoose';
import { Router, Response } from 'express';
import { Task } from '../../models/index.js';
import { taskService } from './task.service.js';
import { authenticate, AuthRequest } from '../../common/middleware/auth.js';
import {
  createTaskSchema,
  updateTaskSchema,
  reorderTasksSchema,
  getTasksSchema,
  taskIdSchema,
} from './task.schema.js';

const router = Router();

// Apply authentication to all routes
router.use(authenticate);

/**
 * GET /api/v1/tasks/:id/comments
 * Get all comments for a task
 */
router.get('/:id/comments', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid task ID' },
      });
    }
    const task = await Task.findById(id).lean();
    if (!task) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Task not found' },
      });
    }
    res.json({ success: true, data: task.comments || [] });
    return;
  } catch (error: any) {
    console.error('Get comments error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: error.message || 'Failed to get comments' },
    });
    return;
  }
});

/**
 * POST /api/v1/tasks/:id/comments
 * Add a comment to a task
 * Body: { text: string }
 */
router.post('/:id/comments', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { text } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id) || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid input' },
      });
    }
    const comment = await taskService.addComment(id, req.userId!, text.trim());

    // Emit real-time event via Socket.IO
    const io = req.app.get('io');
    if (io && comment) {
      const task = await taskService.getTaskById(id, req.userId!);
      const room = `project:${task.project_id}`;
      io.to(room).emit('comment:created', { taskId: id, comment });
    }

    res.status(201).json({ success: true, data: comment });
    return;
  } catch (error: any) {
    console.error('Add comment error:', error);
    if (error.message === 'Task not found') {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Task not found' },
      });
    }
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: error.message || 'Failed to add comment' },
    });
    return;
  }
});






/**
 * GET /api/v1/tasks
 * Get all tasks for a project with optional filters
 */
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const validated = getTasksSchema.parse({ query: req.query });
    const tasks = await taskService.getTasks(validated.query, req.userId!);

    res.json({
      success: true,
      data: tasks,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid query parameters',
          details: error.errors,
        },
      });
      return;
    }

    console.error('Get tasks error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: error.message || 'Failed to get tasks',
      },
    });
  }
});

/**
 * GET /api/v1/tasks/:id
 * Get a single task by ID
 */
router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const validated = taskIdSchema.parse({ params: req.params });
    const task = await taskService.getTaskById(validated.params.id, req.userId!);

    res.json({
      success: true,
      data: task,
    });
  } catch (error: any) {
    if (error.message === 'Task not found') {
      res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Task not found',
        },
      });
      return;
    }

    console.error('Get task error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: error.message || 'Failed to get task',
      },
    });
  }
});

/**
 * POST /api/v1/tasks
 * Create a new task
 */
router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const validated = createTaskSchema.parse({ body: req.body });
    const task = await taskService.createTask(validated.body, req.userId!);

    // Emit real-time event via Socket.IO
    const io = req.app.get('io');
    if (io) {
      const room = `project:${validated.body.project_id}`;
      console.log(`📡 Emitting task:created to room: ${room}`);
      io.to(room).emit('task:created', task);
    }

    res.status(201).json({
      success: true,
      data: task,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request body',
          details: error.errors,
        },
      });
      return;
    }

    console.error('Create task error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: error.message || 'Failed to create task',
      },
    });
  }
});

/**
 * PATCH /api/v1/tasks/:id
 * Update a task
 */
router.patch('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const validated = updateTaskSchema.parse({
      params: req.params,
      body: req.body,
    });
    const task = await taskService.updateTask(
      validated.params.id,
      validated.body,
      req.userId!
    );

    // Emit real-time event via Socket.IO
    const io = req.app.get('io');
    if (io) {
      const room = `project:${task.project_id}`;
      console.log(`📡 Emitting task:updated to room: ${room}`);
      io.to(room).emit('task:updated', task);
    }

    res.json({
      success: true,
      data: task,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request body',
          details: error.errors,
        },
      });
      return;
    }

    if (error.message === 'Task not found') {
      res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Task not found',
        },
      });
      return;
    }

    console.error('Update task error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: error.message || 'Failed to update task',
      },
    });
  }
});

/**
 * DELETE /api/v1/tasks/:id
 * Delete a task
 */
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const validated = taskIdSchema.parse({ params: req.params });
    
    // Get task BEFORE deleting (to get project_id for Socket.IO room)
    const task = await taskService.getTaskById(validated.params.id, req.userId!);
    
    // Now delete the task
    const result = await taskService.deleteTask(validated.params.id, req.userId!);

    // Emit real-time event via Socket.IO
    const io = req.app.get('io');
    if (io && task) {
      const room = `project:${task.project_id}`;
      console.log(`📡 Emitting task:deleted to room: ${room}`);
      io.to(room).emit('task:deleted', result);
    }

    res.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    if (error.message === 'Task not found') {
      res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Task not found',
        },
      });
      return;
    }

    console.error('Delete task error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: error.message || 'Failed to delete task',
      },
    });
  }
});

/**
 * POST /api/v1/tasks/reorder
 * Reorder tasks (for drag and drop)
 */
router.post('/reorder', async (req: AuthRequest, res: Response) => {
  try {
    const validated = reorderTasksSchema.parse({ body: req.body });
    const tasks = await taskService.reorderTasks(validated.body, req.userId!);

    // Emit real-time event via Socket.IO
    const io = req.app.get('io');
    if (io) {
      io.to(`project:${validated.body.project_id}`).emit('tasks:reordered', {
        project_id: validated.body.project_id,
        status: validated.body.status,
        tasks,
      });
    }

    res.json({
      success: true,
      data: tasks,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request body',
          details: error.errors,
        },
      });
      return;
    }

    console.error('Reorder tasks error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: error.message || 'Failed to reorder tasks',
      },
    });
  }
});

export default router;
