/**
 * Development-only logger for frontend.
 * Logs are stripped in production builds.
 */

const isDev = import.meta.env.DEV;

export const devLog = {
  log: (...args: unknown[]): void => {
    if (isDev) {
      console.log(...args);
    }
  },
  
  warn: (...args: unknown[]): void => {
    if (isDev) {
      console.warn(...args);
    }
  },
  
  info: (...args: unknown[]): void => {
    if (isDev) {
      console.info(...args);
    }
  },
};

export default devLog;
