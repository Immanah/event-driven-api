import crypto from 'crypto';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { query } from '../config/database';
import { WebhookEvent } from '../types';

interface DeliveryResult {
  webhookId: string;
  success: boolean;
  responseStatus: number | null;
  attempt: number;
}

/**
 * Dispatches domain events as signed HTTP POST requests to registered webhook endpoints.
 *
 * Handles concurrent delivery (configurable pool size), exponential-backoff retries,
 * and dead-letter persistence for exhausted webhooks.
 */
export class WebhookDispatcher {
  private readonly concurrency: number;
  private readonly maxRetries: number;
  private readonly retryBaseMs: number;
  private readonly timeoutMs: number;

  constructor() {
    this.concurrency = env.webhook.concurrency;
    this.maxRetries = env.webhook.maxRetries;
    this.retryBaseMs = env.webhook.retryBaseMs;
    this.timeoutMs = env.webhook.timeoutMs;
  }

  /**
   * Find all active webhooks subscribed to eventType, dispatch concurrently.
   */
  async dispatch(eventType: WebhookEvent, payload: Record<string, unknown>): Promise<void> {
    const result = await query<{ id: string; url: string; signing_secret: string }>(
      `SELECT id, url, signing_secret
       FROM webhook_endpoints
       WHERE is_active = true AND $1 = ANY(events)`,
      [eventType]
    );

    const webhooks = result.rows;
    if (webhooks.length === 0) return;

    // Process in batches of `concurrency` to avoid overwhelming the system
    for (let i = 0; i < webhooks.length; i += this.concurrency) {
      const batch = webhooks.slice(i, i + this.concurrency);
      await Promise.allSettled(
        batch.map((wh) => this.deliverWithRetry(wh.id, wh.url, wh.signing_secret, eventType, payload, 0))
      );
    }
  }

  private async deliverWithRetry(
    webhookId: string,
    url: string,
    signingSecret: string,
    eventType: WebhookEvent,
    payload: Record<string, unknown>,
    attempt: number
  ): Promise<DeliveryResult> {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const body = JSON.stringify({ type: eventType, timestamp, data: payload });
    const signature = this.sign(signingSecret, timestamp, body);

    let responseStatus: number | null = null;

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Event': eventType,
          'X-Webhook-Timestamp': timestamp,
          'X-Webhook-Signature': signature,
        },
        body,
        signal: controller.signal,
      });

      clearTimeout(timer);
      responseStatus = response.status;

      if (response.ok) {
        await this.logDelivery(webhookId, eventType, attempt, responseStatus, null, 'success');
        return { webhookId, success: true, responseStatus, attempt };
      }

      throw new Error(`Non-2xx response: ${response.status}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      await this.logDelivery(webhookId, eventType, attempt, responseStatus, message, 'failed');

      if (attempt < this.maxRetries) {
        const delay = this.retryBaseMs * Math.pow(2, attempt);
        logger.warn({ webhookId, attempt, delay }, 'Webhook delivery failed — retrying');
        await new Promise((res) => setTimeout(res, delay));
        return this.deliverWithRetry(webhookId, url, signingSecret, eventType, payload, attempt + 1);
      }

      logger.error({ webhookId, eventType }, 'Max retries exceeded — dead-lettering');
      await this.deadLetter(webhookId, eventType, payload);
      return { webhookId, success: false, responseStatus, attempt };
    }
  }

  private sign(secret: string, timestamp: string, body: string): string {
    const input = `${timestamp}.${body}`;
    return `v1=${crypto.createHmac('sha256', secret).update(input).digest('hex')}`;
  }

  private async logDelivery(
    webhookId: string,
    eventType: string,
    attempt: number,
    responseStatus: number | null,
    errorMessage: string | null,
    outcome: 'success' | 'failed'
  ): Promise<void> {
    await query(
      `INSERT INTO webhook_deliveries
         (id, webhook_id, event_type, attempt, response_status, error_message, outcome, delivered_at)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, NOW())`,
      [webhookId, eventType, attempt, responseStatus, errorMessage, outcome]
    );
  }

  private async deadLetter(
    webhookId: string,
    eventType: string,
    payload: Record<string, unknown>
  ): Promise<void> {
    await query(
      `INSERT INTO webhook_dead_letters (id, webhook_id, event_type, payload, created_at)
       VALUES (gen_random_uuid(), $1, $2, $3, NOW())`,
      [webhookId, eventType, JSON.stringify(payload)]
    );
  }
}
