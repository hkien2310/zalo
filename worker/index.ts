import 'dotenv/config';
import { Worker } from 'bullmq';
import { redisConnection, queues } from '../src/lib/queue';

import { startLoopWorker } from './loop.worker';
import { startSendingWorker } from './sending.worker';
import { startHealthWorker } from './health.worker';
import { startSyncWorker } from './sync.worker';

console.log('🚀 Starting Background Workers...');

const workers: Worker[] = [];

async function bootstrap() {
  try {
    workers.push(startLoopWorker(redisConnection));
    workers.push(startSendingWorker(redisConnection));
    workers.push(startHealthWorker(redisConnection));
    workers.push(startSyncWorker(redisConnection));

    console.log(`✅ Started ${workers.length} worker processes`);

    // Schedule loop check every 5 minutes
    await queues.loop.add('check_loop', {}, {
      repeat: { pattern: '*/5 * * * *' },
      jobId: 'loop_check_cron',
    });

    // Enqueue initial health sync
    await queues.health.add('sync_accounts', {}, { removeOnComplete: true });

    // Schedule periodic health sync every 15 minutes
    await queues.health.add('sync_accounts', {}, {
      repeat: { pattern: '*/15 * * * *' },
      jobId: 'periodic_sync_cron',
    });

    // Start listeners after accounts are synced
    setTimeout(async () => {
      await queues.sync.add('start_listeners', {}, { removeOnComplete: true });
    }, 5000);

    // Schedule daily reset (midnight)
    await queues.health.add('daily_reset', {}, {
      repeat: { pattern: '0 0 * * *' },
      jobId: 'daily_reset_cron',
    });

  } catch (error) {
    console.error('❌ Failed to start workers:', error);
    process.exit(1);
  }
}

const shutdown = async (signal: string) => {
  console.log(`\n🛑 Received ${signal}, shutting down workers gracefully...`);
  await Promise.all(workers.map((worker) => worker.close()));
  redisConnection.disconnect();
  console.log('✅ Workers stopped.');
  process.exit(0);
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

bootstrap();
