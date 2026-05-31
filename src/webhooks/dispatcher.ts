import { query } from '../utils/db';
import { signPayload } from '../utils/crypto';
import { logger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

const TIMEOUT_MS = Number(process.env.WEBHOOK_TIMEOUT_MS ?? 5_000);
const MAX_RETRIES = Number(process.env.WEBHOOK_MAX_RETRIES ?? 4);
const BASE_DELAY_MS = Number(process.env.WEBHOOK_BASE_DELAY_MS ?? 500);

interface EventPayload {
  [key: string]: unknown;
}

class WebhookDispatcher {
  /**
   * Fan-out delivery to all subscribed endpoints concurrently.
   * Uses Promise.allSettled so one failing webhook never blocks others.
   */
  async dispatch(eventType: string, payload: EventPayload): Promise<void> {
    const result = await query(
      `SELECT id, endpoint, signing_secret FROM webhook_subscriptions
       WHERE is_active = true AND $1 = ANY(events)`,
      [eventType]
    );

    if (result.rowCount === 0) return;

    const event = {
      id: uuidv4(),
      type: eventType,
      timestamp: new Date().toISOString(),
      payload,
    };

    const deliveries = result.rows.map((sub) =>
      this.deliverWithRetry(sub, event, 0)
    );

    // Concurrent fan-out — all subscriptions fire in parallel
    const outcomes = await Promise.allSettled(deliveries);

    outcomes.forEach((outcome, i) => {
      if (outcome.status === 'rejected') {
        logger.error({ webhookId: result.rows[i].id, reason: outcome.reason }, 'Webhook delivery rejected');
      }
    });
  }

  private async deliverWithRetry(
    sub: { id: string; endpoint: string; signing_secret: string },
    event: Record<string, unknown>,
    attempt: number
  ): Promise<void> {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const body = JSON.stringify(event);
    const signature = signPayload(sub.signing_secret, timestamp, body);

    let responseStatus: number | null = null;
    let errorMessage: string | null = null;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

      const res = await fetch(sub.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Api-Event': event.type as string,
          'X-Api-Timestamp': timestamp,
          'X-Api-Signature': signature,
        },
        body,
        signal: controller.signal,
      });

      clearTimeout(timeout);
      responseStatus = res.status;

      if (res.ok) {
        await this.logDelivery(sub.id, event, attempt, responseStatus, null, 'success');
        return;
      }

      errorMessage = `HTTP ${res.status}`;
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : 'Unknown error';
    }

    await this.logDelivery(sub.id, event, attempt, responseStatus, errorMessage, 'failed');

    if (attempt < MAX_RETRIES) {
      const delay = BASE_DELAY_MS * Math.pow(2, attempt);
      await new Promise((r) => setTimeout(r, delay));
      return this.deliverWithRetry(sub, event, attempt + 1);
    }

    logger.error({ webhookId: sub.id, event }, 'Max retries exceeded');
  }

  private async logDelivery(
    webhookId: string,
    event: Record<string, unknown>,
    attempt: number,
    responseStatus: number | null,
    errorMessage: string | null,
    outcome: 'success' | 'failed'
  ): Promise<void> {
    await query(
      `INSERT INTO webhook_delivery_logs
         (id, webhook_id, event_id, event_type, attempt_number, response_status, error_message, outcome, attempted_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())`,
      [uuidv4(), webhookId, event.id, event.type, attempt, responseStatus, errorMessage, outcome]
    );
  }
}

export const webhookDispatcher = new WebhookDispatcher();
