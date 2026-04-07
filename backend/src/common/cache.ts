import { getRedisClient } from '../config/redis.js';
import logger from './logger.js';

// Cache key prefixes for organization
export const CACHE_KEYS = {
  WORKSPACE: 'workspace:',
  PROJECT: 'project:',
  TASKS: 'tasks:',
  USER: 'user:',
} as const;

// Default TTL values (in seconds)
export const CACHE_TTL = {
  SHORT: 60,        // 1 minute
  MEDIUM: 300,      // 5 minutes
  LONG: 3600,       // 1 hour
  USER: 1800,       // 30 minutes
} as const;

/**
 * Get cached data or fetch from source
 * @param key - Cache key
 * @param fetchFn - Function to fetch data if not cached
 * @param ttl - Time to live in seconds (default: 5 minutes)
 */
export async function getOrSet<T>(
  key: string,
  fetchFn: () => Promise<T>,
  ttl: number = CACHE_TTL.MEDIUM
): Promise<T> {
  try {
    const redis = getRedisClient();
    const cached = await redis.get(key);
    
    if (cached) {
      return JSON.parse(cached) as T;
    }
    
    const data = await fetchFn();
    await redis.setex(key, ttl, JSON.stringify(data));
    return data;
  } catch (error) {
    // If Redis fails, just fetch from source
    logger.warn('Cache error, falling back to source', { error: String(error) });
    return fetchFn();
  }
}

/**
 * Set cache value
 */
export async function setCache(
  key: string,
  value: unknown,
  ttl: number = CACHE_TTL.MEDIUM
): Promise<void> {
  try {
    const redis = getRedisClient();
    await redis.setex(key, ttl, JSON.stringify(value));
  } catch (error) {
    logger.warn('Cache set error', { key, error: String(error) });
  }
}

/**
 * Get cache value
 */
export async function getCache<T>(key: string): Promise<T | null> {
  try {
    const redis = getRedisClient();
    const cached = await redis.get(key);
    return cached ? (JSON.parse(cached) as T) : null;
  } catch (error) {
    logger.warn('Cache get error', { key, error: String(error) });
    return null;
  }
}

/**
 * Delete cache by key
 */
export async function deleteCache(key: string): Promise<void> {
  try {
    const redis = getRedisClient();
    await redis.del(key);
  } catch (error) {
    logger.warn('Cache delete error', { key, error: String(error) });
  }
}

/**
 * Delete all cache keys matching a pattern
 * Use for cache invalidation (e.g., when workspace is updated)
 */
export async function deleteCachePattern(pattern: string): Promise<void> {
  try {
    const redis = getRedisClient();
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  } catch (error) {
    logger.warn('Cache pattern delete error', { pattern, error: String(error) });
  }
}

/**
 * Invalidate workspace-related cache
 */
export async function invalidateWorkspaceCache(workspaceId: string): Promise<void> {
  await deleteCachePattern(`${CACHE_KEYS.WORKSPACE}${workspaceId}*`);
}

/**
 * Invalidate project-related cache
 */
export async function invalidateProjectCache(projectId: string): Promise<void> {
  await deleteCachePattern(`${CACHE_KEYS.PROJECT}${projectId}*`);
  await deleteCachePattern(`${CACHE_KEYS.TASKS}${projectId}*`);
}

/**
 * Invalidate user-related cache
 */
export async function invalidateUserCache(userId: string): Promise<void> {
  await deleteCachePattern(`${CACHE_KEYS.USER}${userId}*`);
}
