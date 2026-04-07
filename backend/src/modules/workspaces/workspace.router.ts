import { Router, Response } from 'express';
import mongoose from 'mongoose';
import { Workspace, Project, Task } from '../../models/index.js';
import { authenticate, AuthRequest } from '../../common/middleware/auth.js';

const router = Router();

// Apply authentication to all routes
router.use(authenticate);

/**
 * GET /api/v1/workspaces
 * Get all workspaces for the current user (owner or member)
 */
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.userId);
    const workspaces = await Workspace.find({
      member_ids: userId,
    })
      .populate('owner_id', '_id email name avatar_url')
      .populate('member_ids', '_id email name avatar_url')
      .sort({ created_at: -1 })
      .lean();

    res.json({ success: true, data: workspaces });
    return;
  } catch (error: any) {
    console.error('Get workspaces error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: error.message || 'Failed to get workspaces' },
    });
    return;
  }
});

/**
 * POST /api/v1/workspaces
 * Create a new workspace
 */
router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { name, description } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Workspace name is required' },
      });
    }

    const workspace = await Workspace.create({
      name: name.trim(),
      description: description?.trim() || '',
      owner_id: req.userId,
      member_ids: [req.userId],
    });

    const populatedWorkspace = await Workspace.findById(workspace._id)
      .populate('owner_id', '_id email name avatar_url')
      .populate('member_ids', '_id email name avatar_url')
      .lean();

    res.status(201).json({ 
      success: true, 
      data: populatedWorkspace,
    });
    return;
  } catch (error: any) {
    console.error('Create workspace error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: error.message || 'Failed to create workspace' },
    });
    return;
  }
});

/**
 * GET /api/v1/workspaces/:id
 * Get a specific workspace
 */
router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid workspace ID' },
      });
    }

    const userId = new mongoose.Types.ObjectId(req.userId);
    const workspace = await Workspace.findOne({
      _id: id,
      member_ids: userId,
    })
      .populate('owner_id', '_id email name avatar_url')
      .populate('member_ids', '_id email name avatar_url')
      .lean();

    if (!workspace) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Workspace not found' },
      });
    }

    res.json({ success: true, data: workspace });
    return;
  } catch (error: any) {
    console.error('Get workspace error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: error.message || 'Failed to get workspace' },
    });
    return;
  }
});

/**
 * PATCH /api/v1/workspaces/:id
 * Update a workspace (owner only)
 */
router.patch('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid workspace ID' },
      });
    }

    const workspace = await Workspace.findOne({
      _id: id,
      owner_id: req.userId,
    });

    if (!workspace) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Workspace not found or not authorized' },
      });
    }

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length === 0) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Invalid workspace name' },
        });
      }
      workspace.name = name.trim();
    }

    if (description !== undefined) {
      workspace.description = description?.trim() || '';
    }

    await workspace.save();

    const updatedWorkspace = await Workspace.findById(workspace._id)
      .populate('owner_id', '_id email name avatar_url')
      .populate('member_ids', '_id email name avatar_url')
      .lean();

    res.json({ success: true, data: updatedWorkspace });
    return;
  } catch (error: any) {
    console.error('Update workspace error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: error.message || 'Failed to update workspace' },
    });
    return;
  }
});

/**
 * DELETE /api/v1/workspaces/:id
 * Delete a workspace (owner only)
 * Workspace must have no tasks to be deleted
 */
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid workspace ID' },
      });
    }

    const workspace = await Workspace.findOne({
      _id: id,
      owner_id: req.userId,
    });

    if (!workspace) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Workspace not found or not authorized' },
      });
    }

    // Get all project IDs in this workspace
    const projects = await Project.find({ workspace_id: id }).select('_id').lean();
    const projectIds = projects.map(p => p._id);

    // Check if any projects have tasks
    const taskCount = await Task.countDocuments({ project_id: { $in: projectIds } });
    
    if (taskCount > 0) {
      return res.status(400).json({
        success: false,
        error: { 
          code: 'HAS_TASKS', 
          message: `Cannot delete workspace. Please delete all ${taskCount} task${taskCount > 1 ? 's' : ''} first.`,
          details: { taskCount },
        },
      });
    }

    // Delete all projects in the workspace (they have no tasks)
    await Project.deleteMany({ workspace_id: id });
    
    // Delete the workspace
    await Workspace.deleteOne({ _id: id });

    res.status(204).send();
    return;
  } catch (error: any) {
    console.error('Delete workspace error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: error.message || 'Failed to delete workspace' },
    });
    return;
  }
});

/**
 * POST /api/v1/workspaces/:id/members
 * Add a member to a workspace (owner only)
 */
router.post('/:id/members', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { userId: memberUserId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(memberUserId)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid ID' },
      });
    }

    const workspace = await Workspace.findOne({
      _id: id,
      owner_id: req.userId,
    });

    if (!workspace) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Workspace not found or not authorized' },
      });
    }

    const memberId = new mongoose.Types.ObjectId(memberUserId);
    if (!workspace.member_ids.some(m => m.equals(memberId))) {
      workspace.member_ids.push(memberId);
      await workspace.save();
    }

    const updatedWorkspace = await Workspace.findById(workspace._id)
      .populate('owner_id', '_id email name avatar_url')
      .populate('member_ids', '_id email name avatar_url')
      .lean();

    res.json({ success: true, data: updatedWorkspace });
    return;
  } catch (error: any) {
    console.error('Add member error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: error.message || 'Failed to add member' },
    });
    return;
  }
});

/**
 * DELETE /api/v1/workspaces/:id/members/:memberId
 * Remove a member from a workspace (owner only)
 */
router.delete('/:id/members/:memberId', async (req: AuthRequest, res: Response) => {
  try {
    const { id, memberId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(memberId)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid ID' },
      });
    }

    const workspace = await Workspace.findOne({
      _id: id,
      owner_id: req.userId,
    });

    if (!workspace) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Workspace not found or not authorized' },
      });
    }

    // Can't remove owner
    if (workspace.owner_id.toString() === memberId) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Cannot remove workspace owner' },
      });
    }

    const memberObjectId = new mongoose.Types.ObjectId(memberId);
    workspace.member_ids = workspace.member_ids.filter(m => !m.equals(memberObjectId));
    await workspace.save();

    const updatedWorkspace = await Workspace.findById(workspace._id)
      .populate('owner_id', '_id email name avatar_url')
      .populate('member_ids', '_id email name avatar_url')
      .lean();

    res.json({ success: true, data: updatedWorkspace });
    return;
  } catch (error: any) {
    console.error('Remove member error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: error.message || 'Failed to remove member' },
    });
    return;
  }
});

export default router;
