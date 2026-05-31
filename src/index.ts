import 'dotenv/config';
import { createApp } from './app';
import { logger } from './utils/logger';
import { registerEventListeners } from './events/listeners';

async function bootstrap(): Promise<void> {
  registerEventListeners();
  const app = createApp();
  const port = Number(process.env.PORT ?? 4000);

  app.listen(port, () => {
    logger.info({ port, env: process.env.NODE_ENV }, '⚡ Event-Driven API running');
  });

  process.on('unhandledRejection', (err) => {
    logger.error({ err }, 'Unhandled rejection');
    process.exit(1);
  });
}

bootstrap();
