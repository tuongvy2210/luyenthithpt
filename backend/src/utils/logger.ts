import env from '../config/env';

type LogLevel = 'info' | 'warn' | 'error' | 'debug';

interface LogPayload {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: Record<string, unknown>;
  error?: string;
  stack?: string;
}

function formatLog(level: LogLevel, message: string, context?: Record<string, unknown>, err?: unknown): string {
  const payload: LogPayload = {
    timestamp: new Date().toISOString(),
    level,
    message,
  };

  if (context && Object.keys(context).length > 0) {
    payload.context = context;
  }

  if (err instanceof Error) {
    payload.error = err.message;
    if (env.nodeEnv !== 'production') {
      payload.stack = err.stack;
    }
  } else if (err) {
    payload.error = String(err);
  }

  return JSON.stringify(payload);
}

export const logger = {
  info(message: string, context?: Record<string, unknown>): void {
    console.log(formatLog('info', message, context));
  },

  warn(message: string, context?: Record<string, unknown>): void {
    console.warn(formatLog('warn', message, context));
  },

  error(message: string, err?: unknown, context?: Record<string, unknown>): void {
    console.error(formatLog('error', message, context, err));
  },

  debug(message: string, context?: Record<string, unknown>): void {
    if (env.nodeEnv === 'development' || env.nodeEnv === 'test') {
      console.debug(formatLog('debug', message, context));
    }
  },
};

export default logger;
