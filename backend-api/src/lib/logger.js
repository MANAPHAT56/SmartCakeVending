import { logApplication } from '../services/loggingService.js';

export const logger = {
  info: (event, message, meta) => logApplication('info', event, message, meta),
  warn: (event, message, meta) => logApplication('warn', event, message, meta),
  error: (event, message, meta) => logApplication('error', event, message, meta),
};
