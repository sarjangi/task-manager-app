import rateLimit from 'express-rate-limit';

/**
 * General API rate limiter
 * 100 requests per 15 minutes per IP
 */
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 100,
  message: {
    success: false,
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many requests, please try again later.',
    },
  },
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});

/**
 * Strict rate limiter for authentication endpoints
 * 5 attempts per 15 minutes per IP (brute force protection)
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 5,
  message: {
    success: false,
    error: {
      code: 'TOO_MANY_ATTEMPTS',
      message: 'Too many authentication attempts, please try again in 15 minutes.',
    },
  },
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Don't count successful logins
});

/**
 * Rate limiter for signup endpoint
 * 3 signups per hour per IP
 */
export const signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 3,
  message: {
    success: false,
    error: {
      code: 'TOO_MANY_SIGNUPS',
      message: 'Too many accounts created from this IP, please try again in an hour.',
    },
  },
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});

/**
 * Rate limiter for resource creation
 * 30 creates per minute per IP
 */
export const createLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 30,
  message: {
    success: false,
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Creating resources too quickly, please slow down.',
    },
  },
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});
