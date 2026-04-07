/**
 * Global error handling middleware for Express.
 */

import { Request, Response, NextFunction } from 'express';
import { isAppError, getErrorMessage } from '../errors.js';
import logger from '../logger.js';
import { ZodError } from 'zod';

/**
 * Converts Zod validation errors to a standardized format
 */
const formatZodError = (error: ZodError) => {
  return error.issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  }));
};

/**
 * Global error handler middleware.
 * Should be registered last in the middleware chain.
 */
export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // Handle AppError (operational errors)
  if (isAppError(err)) {
    logger.warn('Operational error', { 
      code: err.code, 
      message: err.message,
      statusCode: err.statusCode 
    });
    
    res.status(err.statusCode).json(err.toJSON());
    return;
  }

  // Handle Zod validation errors
  if (err instanceof ZodError) {
    logger.warn('Validation error', { issues: err.issues.length });
    
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid input data',
        details: formatZodError(err),
      },
    });
    return;
  }

  // Handle unknown/programming errors
  const message = getErrorMessage(err);
  
  logger.error('Unhandled error', err, {
    path: _req.path,
    method: _req.method,
  });

  // Don't expose internal error details in production
  const responseMessage = process.env.NODE_ENV === 'production'
    ? 'An unexpected error occurred'
    : message;

  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: responseMessage,
    },
  });
};

/**
 * Async route handler wrapper that catches errors and forwards to error handler.
 * Usage: asyncHandler(async (req, res) => { ... })
 */
export const asyncHandler = <T>(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<T>
) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * 404 Not Found handler for unmatched routes.
 */
export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} not found`,
    },
  });
};
