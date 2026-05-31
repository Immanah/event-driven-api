import { eventBus, EVENTS } from './eventBus';
import { webhookDispatcher } from '../webhooks/dispatcher';
import { logger } from '../utils/logger';

export function registerEventListeners(): void {
  eventBus.on(EVENTS.RESOURCE_CREATED, async (payload) => {
    logger.info({ payload }, `[Listener] ${EVENTS.RESOURCE_CREATED}`);
    await webhookDispatcher.dispatch(EVENTS.RESOURCE_CREATED, payload);
  });

  eventBus.on(EVENTS.RESOURCE_UPDATED, async (payload) => {
    logger.info({ payload }, `[Listener] ${EVENTS.RESOURCE_UPDATED}`);
    await webhookDispatcher.dispatch(EVENTS.RESOURCE_UPDATED, payload);
  });

  eventBus.on(EVENTS.RESOURCE_DELETED, async (payload) => {
    logger.info({ payload }, `[Listener] ${EVENTS.RESOURCE_DELETED}`);
    await webhookDispatcher.dispatch(EVENTS.RESOURCE_DELETED, payload);
  });

  logger.info('Event listeners registered');
}
