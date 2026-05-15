import { Worker, Job } from 'bullmq';
import { prisma } from '../src/lib/db';
import { SendStatus, MessageDirection, SenderType, RoundStatus } from '@prisma/client';
import { accountManager } from '../src/services/zalo/account-manager';
import { notifyRoundUpdate, notifyStatsUpdate, notifyNewMessage } from '../src/lib/events';
import { queues } from '../src/lib/queue';
import Redis from 'ioredis';

export function startSendingWorker(connection: Redis) {
  const worker = new Worker(
    'sending',
    async (job: Job) => {
      const { roundId, sendRecordId, phoneContactId } = job.data;
      console.log(`[SendingWorker] Processing record ${sendRecordId}`);

      // 1. Check round is still running
      const round = await prisma.sendRound.findUnique({
        where: { id: roundId },
        include: { template: true },
      });

      if (!round || round.status !== RoundStatus.RUNNING) {
        console.log(`[SendingWorker] Round ${roundId} not running, skipping.`);
        return;
      }

      // 2. Check record is still PENDING
      const record = await prisma.sendRecord.findUnique({
        where: { id: sendRecordId },
        include: { phoneContact: true },
      });

      if (!record || record.status !== SendStatus.PENDING) {
        console.log(`[SendingWorker] Record ${sendRecordId} not PENDING, skipping.`);
        return;
      }

      // Mark as CHECKING
      await prisma.sendRecord.update({
        where: { id: sendRecordId },
        data: { status: SendStatus.CHECKING },
      });

      // 3. Pick available Zalo account
      let account = accountManager.pickAvailableAccount();
      
      // If no account, try to trigger a sync once to see if we can recover
      if (!account) {
        console.log(`[SendingWorker] No available accounts, triggering emergency sync...`);
        // We can't easily wait for the HealthWorker here, but we can check the DB 
        // to see if there are any ACTIVE accounts that just haven't been synced to memory
        const activeDbAccounts = await prisma.zaloAccount.findMany({
          where: { status: 'ACTIVE' }
        });

        if (activeDbAccounts.length > 0) {
          // Trigger health sync job and wait a bit
          await queues.health.add('sync_accounts', {}, { removeOnComplete: true });
          await new Promise(resolve => setTimeout(resolve, 1000));
          account = accountManager.pickAvailableAccount();
        }
      }

      if (!account) {
        const errorMsg = 'No available Zalo accounts (check Zalo Accounts page)';
        
        await prisma.sendRecord.update({
          where: { id: sendRecordId },
          data: { 
            status: SendStatus.FAILED,
            errorMessage: errorMsg 
          },
        });

        // Update round counters but don't mark the WHOLE round as FAILED immediately
        // Just increment failedCount for this record
        await prisma.sendRound.update({
          where: { id: roundId },
          data: { 
            failedCount: { increment: 1 }
          },
        });

        notifyRoundUpdate(roundId);
        
        // If this was the last record, it will be handled by the completion check below
        // Check if round is complete
        const remaining = await prisma.sendRecord.count({
          where: {
            roundId,
            status: { in: [SendStatus.PENDING, SendStatus.CHECKING, SendStatus.SENDING] },
          },
        });

        if (remaining === 0) {
          await prisma.sendRound.update({
            where: { id: roundId },
            data: { status: RoundStatus.FAILED, completedAt: new Date(), errorMessage: 'All records failed due to missing accounts' },
          });
          notifyRoundUpdate(roundId);
        }

        throw new Error(errorMsg);
      }

      // 4. Render template
      const contactName = record.phoneContact.name || '';
      const content = round.template.content.replace(/{{name}}/g, contactName);

      // Random delay to mimic human behavior (1 - 3 seconds)
      const delay = Math.floor(Math.random() * (3000 - 1000 + 1)) + 1000;
      console.log(`[SendingWorker] Waiting ${delay}ms before sending...`);
      await new Promise(resolve => setTimeout(resolve, delay));

      try {
        // 5. Find user on Zalo
        const findResult = await accountManager.findUser(
          account.id,
          record.phoneContact.normalizedPhone,
        );

        if (!findResult || !findResult.uid) {
          await handleResult(sendRecordId, roundId, account.id, phoneContactId, SendStatus.NO_ZALO, 'User not found on Zalo');
          return;
        }

        // 6. Send message
        await prisma.sendRecord.update({
          where: { id: sendRecordId },
          data: { status: SendStatus.SENDING },
        });

        const sendResult = await accountManager.sendMessage(account.id, findResult.uid, content);

        if (sendResult.success) {
          await handleResult(sendRecordId, roundId, account.id, phoneContactId, SendStatus.SENT);
          // Create conversation + outbound message
          await upsertConversation(phoneContactId, roundId, account.id, content, findResult.uid, sendResult.messageId);
        } else {
          const errMsg = typeof sendResult.error === 'string'
            ? sendResult.error
            : (sendResult.error as unknown as { message?: string })?.message || 'Unknown error';
          await handleResult(sendRecordId, roundId, account.id, phoneContactId, SendStatus.FAILED, errMsg);
        }
      } catch (error) {
        const err = error as Error;
        await handleResult(sendRecordId, roundId, account.id, phoneContactId, SendStatus.FAILED, err.message);
      }
    },
    {
      connection,
      concurrency: 5,
      limiter: { max: 5, duration: 3000 },
    },
  );

  worker.on('failed', (job, err) => {
    console.error(`[SendingWorker] Job ${job?.id} failed:`, err);
  });

  return worker;
}

async function handleResult(
  sendRecordId: string,
  roundId: string,
  accountId: string,
  phoneContactId: string,
  status: SendStatus,
  errorMessage?: string,
) {
  await prisma.sendRecord.update({
    where: { id: sendRecordId },
    data: {
      status,
      zaloAccountId: accountId,
      errorMessage,
      ...(status === SendStatus.SENT ? { sentAt: new Date() } : {}),
    },
  });

  // Update round counters
  if (status === SendStatus.SENT) {
    await prisma.sendRound.update({
      where: { id: roundId },
      data: { sentCount: { increment: 1 } },
    });
  } else if (status === SendStatus.FAILED || status === SendStatus.NO_ZALO) {
    await prisma.sendRound.update({
      where: { id: roundId },
      data: { failedCount: { increment: 1 } },
    });
  }

  // Update Zalo account stats
  if (status === SendStatus.SENT) {
    await prisma.zaloAccount.update({
      where: { id: accountId },
      data: { sentToday: { increment: 1 }, lastSendAt: new Date() },
    });
  }

  // Update phone contact Zalo status
  if (status === SendStatus.NO_ZALO) {
    await prisma.phoneContact.update({
      where: { id: phoneContactId },
      data: { zaloStatus: 'NOT_FOUND' },
    });
  } else if (status === SendStatus.SENT) {
    await prisma.phoneContact.update({
      where: { id: phoneContactId },
      data: { zaloStatus: 'FOUND' },
    });
  }

  // Notify UI
  notifyRoundUpdate(roundId);
  notifyStatsUpdate();

  // Check if round is complete
  const pendingCount = await prisma.sendRecord.count({
    where: {
      roundId,
      status: { in: [SendStatus.PENDING, SendStatus.CHECKING, SendStatus.SENDING] },
    },
  });

  if (pendingCount === 0) {
    await prisma.sendRound.update({
      where: { id: roundId },
      data: { status: RoundStatus.COMPLETED, completedAt: new Date() },
    });
    console.log(`[SendingWorker] Round ${roundId} completed!`);
    notifyRoundUpdate(roundId);
  }
}

async function upsertConversation(
  phoneContactId: string,
  roundId: string,
  zaloAccountId: string,
  content: string,
  zaloUserId: string,
  zaloMessageId?: string,
) {
  // Update contact with Zalo UID so we can match incoming replies
  await prisma.phoneContact.update({
    where: { id: phoneContactId },
    data: { zaloUserId, zaloStatus: 'FOUND' },
  });

  let conversation = await prisma.conversation.findFirst({
    where: { phoneContactId },
  });

  if (!conversation) {
    conversation = await prisma.conversation.create({
      data: {
        phoneContactId,
        roundId,
        zaloAccountId,
        lastMessageAt: new Date(),
      },
    });
  } else {
    conversation = await prisma.conversation.update({
      where: { id: conversation.id },
      data: { lastMessageAt: new Date() },
    });
  }

  await prisma.conversationMessage.create({
    data: {
      conversationId: conversation.id,
      direction: MessageDirection.OUTBOUND,
      senderType: SenderType.SYSTEM,
      content,
      sentAt: new Date(),
      zaloMessageId,
    },
  });

  // Notify UI of the new auto-sent message
  notifyNewMessage(conversation.id);
}
