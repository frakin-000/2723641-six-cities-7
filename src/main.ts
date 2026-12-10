import 'reflect-metadata';

import { Application } from './application/application.js';
import { container } from './container.js';
import { Component } from './types/component.enum.js';
import type { Logger } from './shared/logger/logger.interface.js';

const logger = container.get<Logger>(Component.Logger);

try {
  const application = container.get<Application>(Component.Application);

  await application.init();
} catch (error: unknown) {
  const message = error instanceof Error ? error.message : String(error);

  logger.error(`Не удалось запустить приложение: ${message}`);
  process.exitCode = 1;
}
