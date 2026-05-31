import { EventEmitter } from 'events';
import { eventBus } from '../../src/events/EventBus';

describe('EventBus', () => {
  beforeEach(() => {
    eventBus.removeAllListeners();
  });

  it('is an EventEmitter instance', () => {
    expect(eventBus).toBeInstanceOf(EventEmitter);
  });

  it('emits events to registered listeners', (done) => {
    const payload = { userId: 'u1', email: 'a@b.com', timestamp: new Date().toISOString() };

    eventBus.on('user.created', (received) => {
      expect(received).toEqual(payload);
      done();
    });

    eventBus.emit('user.created', payload);
  });

  it('supports multiple listeners for the same event', (done) => {
    let count = 0;
    const payload = { userId: 'u2', email: 'b@c.com', timestamp: new Date().toISOString() };

    const check = () => {
      count++;
      if (count === 2) done();
    };

    eventBus.on('user.created', check);
    eventBus.on('user.created', check);

    eventBus.emit('user.created', payload);
  });

  it('handles async listeners without blocking', (done) => {
    const payload = { userId: 'u3', email: 'c@d.com', timestamp: new Date().toISOString() };

    eventBus.on('user.created', async (p) => {
      await new Promise((res) => setTimeout(res, 10));
      expect(p.userId).toBe('u3');
      done();
    });

    eventBus.emit('user.created', payload);
  });

  it('fires once-listeners only once', () => {
    let count = 0;
    const payload = { userId: 'u4', fields: ['name'], timestamp: new Date().toISOString() };

    eventBus.once('user.updated', () => count++);

    eventBus.emit('user.updated', payload);
    eventBus.emit('user.updated', payload);

    expect(count).toBe(1);
  });
});
