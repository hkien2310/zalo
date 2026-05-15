import { Worker, Job } from 'bullmq';
import { prisma } from '../src/lib/db';
import { accountManager } from '../src/services/zalo/account-manager';
import { decrypt } from '../src/lib/encryption';
import { ZaloCredentials } from '../src/services/zalo/types';
import { notifyAccountStatusChange } from '../src/lib/events';
import { conversationService } from '../src/services/conversation.service';
import Redis from 'ioredis';

export function startHealthWorker(connection: Redis) {
  // We can use health queue to process scheduled jobs
  const worker = new Worker(
    'health',
    async (job: Job) => {
      if (job.name === 'sync_accounts') {
        console.log('[HealthWorker] Syncing Zalo Accounts into AccountManager...');
        // Find all accounts that are ACTIVE, NEED_LOGIN or ERROR (to retry)
        const accounts = await prisma.zaloAccount.findMany({
          where: {
            status: {
              in: ['ACTIVE', 'NEED_LOGIN', 'ERROR'],
            },
          },
        });

        for (const account of accounts) {
          if (!account.sessionData) continue;
          
          // Skip if already ACTIVE in memory and we're just doing a periodic sync
          if (accountManager.getAccountStatus(account.id) === 'ACTIVE' && account.status === 'ACTIVE') {
            continue;
          }

          try {
            const credentials = JSON.parse(decrypt(account.sessionData)) as ZaloCredentials;
            await accountManager.loginAccount(
              account.id, 
              credentials, 
              { id: account.id, dailyLimit: account.dailyLimit },
              { sentToday: account.sentToday, lastSendAt: account.lastSendAt }
            );
            
            // On success, ensure status is ACTIVE
            await prisma.zaloAccount.update({
              where: { id: account.id },
              data: { status: 'ACTIVE', lastError: null },
            });
            notifyAccountStatusChange(account.id, 'ACTIVE');

            // Trigger global sync for this account in background
            conversationService.syncAllConversations(account.id).catch(err => 
              console.error(`[HealthWorker] Global sync failed for ${account.id}:`, err)
            );
          } catch (e) {
            const error = e as Error;
            console.error(`[HealthWorker] Failed to login account ${account.id}:`, error.message);
            
            // Mark as ERROR in DB so user sees it in UI
            await prisma.zaloAccount.update({
              where: { id: account.id },
              data: {
                status: 'ERROR',
                lastError: error.message || 'Login failed',
              },
            });
            notifyAccountStatusChange(account.id, 'ERROR');
          }
        }
      }

      if (job.name === 'daily_reset') {
        console.log('[HealthWorker] Running daily reset for Zalo Accounts...');
        await prisma.zaloAccount.updateMany({
          data: { sentToday: 0 },
        });
      }
    },
    { connection, concurrency: 1 }
  );

  return worker;
}
