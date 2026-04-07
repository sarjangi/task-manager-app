import { z } from 'zod';

// Enums matching the Task model (used in validation)
export const TaskStatus = z.enum(['todo', 'in_progress', 'done']);
export const TaskPriority = z.enum(['low', 'medium', 'high']);

/**
 * Schema for creating a new task
 */
export const createTaskSchema = z.object({
  body: z.object({
    project_id: z.string().min(1, 'Project ID is required'),
    title: z.string().min(1, 'Title is required').max(200, 'Title too long'),
    description: z.string().optional(),
    status: TaskStatus.optional().default('todo'),
    priority: TaskPriority.optional().default('medium'),
    assigned_to: z.array(z.string()).optional().default([]),
    tags: z.array(z.string()).optional().default([]),
    due_date: z.string().datetime().optional(),
    order: z.number().int().optional().default(0),
  }),
});

/**
 * Schema for updating a task
 */
export const updateTaskSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Task ID is required'),
  }),
  body: z.object({
    title: z.string().min(1).max(200).optional(),
    description: z.string().optional(),
    status: TaskStatus.optional(),
    priority: TaskPriority.optional(),
    assigned_to: z.array(z.string()).optional(),
    tags: z.array(z.string()).optional(),
    due_date: z.string().datetime().optional().nullable(),
    order: z.number().int().optional(),
  }),
});

/**
 * Schema for reordering tasks (drag and drop)
 */
export const reorderTasksSchema = z.object({
  body: z.object({
    project_id: z.string().min(1, 'Project ID is required'),
    status: TaskStatus,
    task_ids: z.array(z.string()).min(1, 'At least one task ID required'),
  }),
});

/**
 * Schema for getting tasks (query params)
 */
export const getTasksSchema = z.object({
  query: z.object({
    project_id: z.string().min(1, 'Project ID is required'),
    status: TaskStatus.optional(),
    assigned_to: z.string().optional(),
  }),
});

/**
 * Schema for task ID param
 */
export const taskIdSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Task ID is required'),
  }),
});

// Export types
export type CreateTaskInput = z.infer<typeof createTaskSchema>['body'];
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>['body'];
export type ReorderTasksInput = z.infer<typeof reorderTasksSchema>['body'];
export type GetTasksQuery = z.infer<typeof getTasksSchema>['query'];
