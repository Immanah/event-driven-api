import { WebhookDispatcher } from '../../src/services/WebhookDispatcher';

jest.mock('../../src/config/database');
jest.mock('../../src/config/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
}));

const { query } = require('../../src/config/database');

// Utility to create a mock fetch that returns a given status
const mockFetch = (status: number, ok = status >= 200 && status < 300) => {
  global.fetch = jest.fn().mockResolvedValue({ status, ok } as Response);
};

describe('WebhookDispatcher', () => {
  let dispatcher: WebhookDispatcher;

  beforeEach(() => {
    jest.clearAllMocks();
    dispatcher = new WebhookDispatcher();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('dispatches to all active webhooks subscribed to the event', async () => {
    query
      .mockResolvedValueOnce({
        rows: [
          { id: 'wh-1', url: 'https://example.com/hook1', signing_secret: 'sec1' },
          { id: 'wh-2', url: 'https://example.com/hook2', signing_secret: 'sec2' },
        ],
      })
      .mockResolvedValue({ rows: [] }); // log inserts

    mockFetch(200);

    await dispatcher.dispatch('user.created', { userId: 'u1', email: 'a@b.com', timestamp: '' });

    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  it('does nothing when no webhooks are subscribed', async () => {
    query.mockResolvedValue({ rows: [] });
    await dispatcher.dispatch('user.created', { userId: 'u1', email: 'a@b.com', timestamp: '' });
    expect(global.fetch).toBeUndefined();
  });

  it('includes HMAC signature header in requests', async () => {
    query
      .mockResolvedValueOnce({ rows: [{ id: 'wh-1', url: 'https://example.com/hook', signing_secret: 'mysecret' }] })
      .mockResolvedValue({ rows: [] });

    mockFetch(200);

    await dispatcher.dispatch('user.created', { userId: 'u1', email: 'a@b.com', timestamp: '' });

    const callArgs = (global.fetch as jest.Mock).mock.calls[0];
    const headers = callArgs[1].headers as Record<string, string>;
    expect(headers['X-Webhook-Signature']).toMatch(/^v1=[a-f0-9]{64}$/);
  });

  it('logs a successful delivery', async () => {
    query
      .mockResolvedValueOnce({ rows: [{ id: 'wh-1', url: 'https://example.com/hook', signing_secret: 'sec' }] })
      .mockResolvedValue({ rows: [], rowCount: 1 });

    mockFetch(200);

    await dispatcher.dispatch('payment.processed', {
      paymentId: 'pay-1', userId: 'u1', amount: 1000, currency: 'ZAR', timestamp: '',
    });

    // Second query call is the log insert
    const logCall = query.mock.calls[1];
    expect(logCall[0]).toContain('INSERT INTO webhook_deliveries');
    expect(logCall[1]).toContain('success');
  });
});
