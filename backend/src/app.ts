import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/index.js';
import { taskRouter } from './modules/tasks/index.js';
import { workspaceRouter } from './modules/workspaces/index.js';
import { projectRouter } from './modules/projects/index.js';
import authRouter from './modules/auth.router.js';
import { generalLimiter } from './common/middleware/rate-limit.js';
import { errorHandler, notFoundHandler } from './common/middleware/error-handler.js';

export function createApp(): Express {
  const app = express();

  // Security Middleware
  app.use(helmet());
  app.use(cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  }));

  // Apply general rate limiting to all routes
  app.use(generalLimiter);

  app.use(express.json({ limit: '10kb' })); // Limit body size
  app.use(express.urlencoded({ extended: true, limit: '10kb' }));

  // Health check endpoint
  app.get('/health', (_req, res) => {
    res.json({ 
      status: 'ok', 
      timestamp: new Date().toISOString(),
      environment: env.NODE_ENV,
    });
  });


  // API routes
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/workspaces', workspaceRouter);
  app.use('/api/v1/projects', projectRouter);
  app.use('/api/v1/tasks', taskRouter);

  app.get('/', (_req, res) => {
    res.json({ 
      message: 'Task Manager API',
      version: '1.0.0',
      endpoints: {
        health: '/health',
        tasks: '/api/v1/tasks',
      },
    });
  });

  // 404 handler for unmatched routes
  app.use(notFoundHandler);

  // Global error handler (must be last)
  app.use(errorHandler);

  return app;
}
