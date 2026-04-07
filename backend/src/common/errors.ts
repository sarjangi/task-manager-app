/**
 * Custom error classes for consistent API error handling.
 */

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'AUTHENTICATION_ERROR'
  | 'AUTHORIZATION_ERROR'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMIT_EXCEEDED'
  | 'INTERNAL_ERROR';

export interface ErrorDetails {
  field?: string;
  message: string;
}

/**
 * Custom application error class that provides consistent error structure.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly details?: ErrorDetails[];
  public readonly isOperational: boolean;

  constructor(
    message: string,
    statusCode: number,
    code: ErrorCode,
    details?: ErrorDetails[]
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true; // Distinguishes operational errors from programming errors

    Error.captureStackTrace(this, this.constructor);
  }

  toJSON() {
    return {
      success: false,
      error: {
        code: this.code,
        message: this.message,
        ...(this.details && { details: this.details }),
      },
    };
  }
}

// Common error factory functions
export const ValidationError = (message: string, details?: ErrorDetails[]) =>
  new AppError(message, 400, 'VALIDATION_ERROR', details);

export const AuthenticationError = (message = 'Authentication required') =>
  new AppError(message, 401, 'AUTHENTICATION_ERROR');

export const AuthorizationError = (message = 'Access denied') =>
  new AppError(message, 403, 'AUTHORIZATION_ERROR');

export const NotFoundError = (resource = 'Resource') =>
  new AppError(`${resource} not found`, 404, 'NOT_FOUND');

export const ConflictError = (message: string) =>
  new AppError(message, 409, 'CONFLICT');

export const RateLimitError = (message = 'Too many requests') =>
  new AppError(message, 429, 'RATE_LIMIT_EXCEEDED');

export const InternalError = (message = 'An unexpected error occurred') =>
  new AppError(message, 500, 'INTERNAL_ERROR');

/**
 * Type guard to check if an error is an AppError
 */
export const isAppError = (error: unknown): error is AppError => {
  return error instanceof AppError;
};

/**
 * Safely extracts error message from unknown error type
 */
export const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'An unexpected error occurred';
};
