import { Worker, Job } from 'bullmq';
import { prisma } from '../src/lib/db';
import { queues } from '../src/lib/queue';
import { loopService } from '../src/services/loop.service';
import Redis from 'ioredis';

export function startLoopWorker(connection: Redis) {
  const worker = new Worker(
    'loop',
    async (job: Job) => {
      if (job.name === 'check_loop') {
        console.log('[LoopWorker] Checking if loop should run...');

        const config = await loopService.getConfig();
        if (!config.isActive) {
          console.log('[LoopWorker] Loop is inactive, skipping.');
          return;
        }

        // Check if a round is already running
        const currentRound = await loopService.getCurrentRound();
        if (currentRound) {
          console.log(`[LoopWorker] Round #${currentRound.roundNumber} is still running, skipping.`);
          return;
        }

        // Check if it's time to run
        if (config.nextRunAt && new Date() < config.nextRunAt) {
          console.log(`[LoopWorker] Next run at ${config.nextRunAt.toISOString()}, skipping.`);
          return;
        }

        // Start a new round
        console.log('[LoopWorker] Starting new round...');
        const round = await loopService.startNewRound();
        console.log(`[LoopWorker] Created round #${round.roundNumber} with ${round.totalCount} contacts`);

        // Enqueue process_round job
        await queues.loop.add('process_round', { roundId: round.id });
      }

      if (job.name === 'process_round') {
        const { roundId } = job.data;
        console.log(`[LoopWorker] Processing round ${roundId}...`);

        const records = await prisma.sendRecord.findMany({
          where: { roundId, status: 'PENDING' },
          select: { id: true, phoneContactId: true },
        });

        const round = await prisma.sendRound.findUnique({
          where: { id: roundId },
          select: { templateId: true },
        });

        if (!round) {
          console.error(`[LoopWorker] Round ${roundId} not found`);
          return;
        }

        // Enqueue sending jobs with delay for anti-spam
        const MIN_DELAY = 3000; // 3s between messages
        for (let i = 0; i < records.length; i++) {
          await queues.sending.add(
            'send_message',
            {
              roundId,
              sendRecordId: records[i].id,
              phoneContactId: records[i].phoneContactId,
              templateId: round.templateId,
            },
            { delay: i * MIN_DELAY },
          );
        }

        console.log(`[LoopWorker] Enqueued ${records.length} send jobs`);
      }
    },
    { connection },
  );

  worker.on('failed', (job, err) => {
    console.error(`[LoopWorker] Job ${job?.id} failed:`, err);
  });

  return worker;
}
