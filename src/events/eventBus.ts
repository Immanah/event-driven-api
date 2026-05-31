import { EventEmitter } from 'events';
import { logger } from '../utils/logger';

type EventPayload = Record<string, unknown>;

class TypedEventBus extends EventEmitter {
  constructor() {
    super();
    // Allow many listeners for high-throughput event fan-out
    this.setMaxListeners(50);
  }

  emit(event: string, payload: EventPayload): boolean {
    logger.debug({ event, payload }, 'Event emitted');
    return super.emit(event, payload);
  }

  on(event: string, listener: (payload: EventPayload) => void | Promise<void>): this {
    return super.on(event, (payload: EventPayload) => {
      // Wrap async listeners so unhandled rejections surface on the bus
      Promise.resolve(listener(payload)).catch((err) =>
        logger.error({ err, event }, 'Event listener error')
      );
    });
  }
}

export const eventBus = new TypedEventBus();

export const EVENTS = {
  RESOURCE_CREATED: 'resource.created',
  RESOURCE_UPDATED: 'resource.updated',
  RESOURCE_DELETED: 'resource.deleted',
  WEBHOOK_DELIVERED: 'webhook.delivered',
  WEBHOOK_FAILED: 'webhook.failed',
} as const;
