import IORedis from 'ioredis';
import { EVENTS } from './event-constants';

export { EVENTS };

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

// Publisher client (Server-side only)
let publisher: IORedis | null = null;

function getPublisher() {
  if (typeof window !== 'undefined') return null;
  if (!publisher) {
    publisher = new IORedis(REDIS_URL);
  }
  return publisher;
}

const CHANNEL = 'zalo_events';

export async function publishEvent(event: string, data: any = {}) {
  const pub = getPublisher();
  if (pub) {
    await pub.publish(CHANNEL, JSON.stringify({ event, data }));
  }
}

export function notifyRoundUpdate(roundId: string) {
  publishEvent(EVENTS.ROUND_UPDATED, { roundId });
}

export function notifyStatsUpdate() {
  publishEvent(EVENTS.STATS_UPDATED);
}

export function notifyAccountStatusChange(accountId: string, status: string) {
  publishEvent(EVENTS.ACCOUNT_STATUS_CHANGED, { accountId, status });
}

export function notifyNewMessage(conversationId: string) {
  publishEvent(EVENTS.NEW_MESSAGE, { conversationId });
}

// Helper to get a subscriber client (Server-side only)
export function getSubscriber() {
  if (typeof window !== 'undefined') {
    throw new Error('getSubscriber can only be used on the server side');
  }
  
  const subscriber = new IORedis(REDIS_URL);
  return {
    subscribe: (callback: (event: string, data: any) => void) => {
      subscriber.subscribe(CHANNEL);
      subscriber.on('message', (channel, message) => {
        if (channel === CHANNEL) {
          const { event, data } = JSON.parse(message);
          callback(event, data);
        }
      });
    },
    unsubscribe: () => {
      subscriber.unsubscribe(CHANNEL);
      subscriber.disconnect();
    }
  };
}
