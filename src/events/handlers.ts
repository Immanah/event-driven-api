import { eventBus } from './EventBus';
import { logger } from '../config/logger';
import { WebhookDispatcher } from '../services/WebhookDispatcher';
import { DomainEventMap, DomainEventType, WebhookEvent } from '../types';

const dispatcher = new WebhookDispatcher();

/**
 * Register all domain event handlers.
 * Called once at application startup.
 */
export function registerEventHandlers(): void {
  // ── User events ──────────────────────────────────────────────────────────
  eventBus.on('user.created', async (payload) => {
    logger.info({ userId: payload.userId }, 'Handling user.created');
    await dispatcher.dispatch('user.created', payload);
  });

  eventBus.on('user.updated', async (payload) => {
    logger.info({ userId: payload.userId }, 'Handling user.updated');
    await dispatcher.dispatch('user.updated', payload);
  });

  eventBus.on('user.deleted', async (payload) => {
    logger.info({ userId: payload.userId }, 'Handling user.deleted');
    await dispatcher.dispatch('user.deleted', payload);
  });

  // ── Payment events ────────────────────────────────────────────────────────
  eventBus.on('payment.processed', async (payload) => {
    logger.info({ paymentId: payload.paymentId }, 'Handling payment.processed');
    await dispatcher.dispatch('payment.processed', payload);
  });

  eventBus.on('payment.failed', async (payload) => {
    logger.warn({ paymentId: payload.paymentId, reason: payload.reason }, 'Handling payment.failed');
    await dispatcher.dispatch('payment.failed', payload);
  });

  logger.info('Domain event handlers registered');
}
