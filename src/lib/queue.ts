import { Queue, QueueOptions } from 'bullmq';
import IORedis from 'ioredis';

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

// Export a single shared Redis connection for BullMQ
export const redisConnection = new IORedis(REDIS_URL, {
  maxRetriesPerRequest: null,
});

const defaultQueueOptions: QueueOptions = {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: true,
    removeOnFail: 1000, // Keep last 1000 failed jobs
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
  },
};

export const queues = {
  loop: new Queue('loop', defaultQueueOptions),
  sending: new Queue('sending', defaultQueueOptions),
  reply: new Queue('reply', defaultQueueOptions),
  sync: new Queue('sync', defaultQueueOptions),
  health: new Queue('health', defaultQueueOptions),
  daily_reset: new Queue('daily_reset', defaultQueueOptions),
};

// Optional helpers for closing
export async function closeQueues() {
  await Promise.all(Object.values(queues).map((q) => q.close()));
  redisConnection.disconnect();
}
