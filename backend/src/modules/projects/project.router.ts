import { Router, Response } from 'express';
import mongoose from 'mongoose';
import { Project, Workspace, Task } from '../../models/index.js';
import { authenticate, AuthRequest } from '../../common/middleware/auth.js';

const router = Router();

// Apply authentication to all routes
router.use(authenticate);

/**
 * GET /api/v1/projects
 * Get all projects for workspaces the user is a member of
 * Query params: workspace_id (optional) - filter by workspace
 */
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const { workspace_id } = req.query;
    const userId = new mongoose.Types.ObjectId(req.userId);

    // Get workspaces user is a member of
    const userWorkspaces = await Workspace.find({ member_ids: userId }).select('_id').lean();
    const workspaceIds = userWorkspaces.map(w => w._id);

    const filter: Record<string, any> = {
      workspace_id: { $in: workspaceIds },
    };

    // If specific workspace requested, validate user access
    if (workspace_id) {
      if (!mongoose.Types.ObjectId.isValid(workspace_id as string)) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Invalid workspace ID' },
        });
      }

      const wsId = new mongoose.Types.ObjectId(workspace_id as string);
      if (!workspaceIds.some(id => id.equals(wsId))) {
        return res.status(403).json({
          success: false,
          error: { code: 'FORBIDDEN', message: 'Not a member of this workspace' },
        });
      }

      filter.workspace_id = wsId;
    }

    const projects = await Project.find(filter)
      .populate('workspace_id', '_id name')
      .populate('created_by', '_id email name')
      .sort({ created_at: -1 })
      .lean();

    res.json({ success: true, data: projects });
    return;
  } catch (error: any) {
    console.error('Get projects error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: error.message || 'Failed to get projects' },
    });
    return;
  }
});

/**
 * POST /api/v1/projects
 * Create a new project in a workspace
 */
router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { workspace_id, name, description, color } = req.body;

    if (!workspace_id || !mongoose.Types.ObjectId.isValid(workspace_id)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Valid workspace_id is required' },
      });
    }

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Project name is required' },
      });
    }

    // Verify user is a member of the workspace
    const userId = new mongoose.Types.ObjectId(req.userId);
    const workspace = await Workspace.findOne({
      _id: workspace_id,
      member_ids: userId,
    });

    if (!workspace) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Not a member of this workspace' },
      });
    }

    const project = await Project.create({
      workspace_id,
      name: name.trim(),
      description: description?.trim() || '',
      color: color || '#3B82F6',
      created_by: req.userId,
    });

    const populatedProject = await Project.findById(project._id)
      .populate('workspace_id', '_id name')
      .populate('created_by', '_id email name')
      .lean();

    res.status(201).json({ success: true, data: populatedProject });
    return;
  } catch (error: any) {
    console.error('Create project error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: error.message || 'Failed to create project' },
    });
    return;
  }
});

/**
 * GET /api/v1/projects/:id
 * Get a specific project
 */
router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid project ID' },
      });
    }

    const project = await Project.findById(id)
      .populate('workspace_id', '_id name')
      .populate('created_by', '_id email name')
      .lean();

    if (!project) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Project not found' },
      });
    }

    // Verify user is a member of the workspace
    const userId = new mongoose.Types.ObjectId(req.userId);
    const workspace = await Workspace.findOne({
      _id: project.workspace_id,
      member_ids: userId,
    });

    if (!workspace) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Not a member of this workspace' },
      });
    }

    res.json({ success: true, data: project });
    return;
  } catch (error: any) {
    console.error('Get project error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: error.message || 'Failed to get project' },
    });
    return;
  }
});

/**
 * PATCH /api/v1/projects/:id
 * Update a project
 */
router.patch('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, description, color } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid project ID' },
      });
    }

    const project = await Project.findById(id);

    if (!project) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Project not found' },
      });
    }

    // Verify user is a member of the workspace
    const userId = new mongoose.Types.ObjectId(req.userId);
    const workspace = await Workspace.findOne({
      _id: project.workspace_id,
      member_ids: userId,
    });

    if (!workspace) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Not a member of this workspace' },
      });
    }

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length === 0) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Invalid project name' },
        });
      }
      project.name = name.trim();
    }

    if (description !== undefined) {
      project.description = description?.trim() || '';
    }

    if (color !== undefined) {
      project.color = color;
    }

    await project.save();

    const updatedProject = await Project.findById(project._id)
      .populate('workspace_id', '_id name')
      .populate('created_by', '_id email name')
      .lean();

    res.json({ success: true, data: updatedProject });
    return;
  } catch (error: any) {
    console.error('Update project error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: error.message || 'Failed to update project' },
    });
    return;
  }
});

/**
 * DELETE /api/v1/projects/:id
 * Delete a project (must be workspace owner or project creator)
 */
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid project ID' },
      });
    }

    const project = await Project.findById(id);

    if (!project) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Project not found' },
      });
    }

    // Verify user is workspace owner or project creator
    const workspace = await Workspace.findById(project.workspace_id);
    
    if (!workspace) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Workspace not found' },
      });
    }

    const isOwner = workspace.owner_id.toString() === req.userId;
    const isCreator = project.created_by.toString() === req.userId;

    if (!isOwner && !isCreator) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Only workspace owner or project creator can delete' },
      });
    }

    // Delete all tasks in the project
    await Task.deleteMany({ project_id: id });
    
    // Delete the project
    await Project.deleteOne({ _id: id });

    res.status(204).send();
    return;
  } catch (error: any) {
    console.error('Delete project error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: error.message || 'Failed to delete project' },
    });
    return;
  }
});

export default router;
