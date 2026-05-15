import { Worker, Job } from 'bullmq';
import { prisma } from '../src/lib/db';
import { accountManager } from '../src/services/zalo/account-manager';
import { MessageDirection, SenderType } from '@prisma/client';
import { notifyNewMessage, notifyStatsUpdate } from '../src/lib/events';
import Redis from 'ioredis';

export function startSyncWorker(connection: Redis) {
  const worker = new Worker(
    'sync',
    async (job: Job) => {
      if (job.name === 'start_listeners') {
        console.log('[SyncWorker] Starting incoming message listeners...');
        
        accountManager.startListeners(async (accountId, msg) => {
          try {
            const message = msg as {
              senderId: string;
              threadId: string;
              senderName?: string;
              content: string;
              messageId: string;
              isMe: boolean;
            };
            console.log(`[SyncWorker] Received message from ${accountId}:`, JSON.stringify(message));
            
            const { senderId, threadId, content, messageId, isMe } = message;

            // Deduplication check
            if (messageId) {
              const existingMessage = await prisma.conversationMessage.findFirst({
                where: { zaloMessageId: messageId },
                include: { conversation: true }
              });

              if (existingMessage) {
                console.log(`[SyncWorker] Message ${messageId} already exists, skipping save but notifying UI.`);
                notifyNewMessage(existingMessage.conversationId);
                return;
              }
            }

            // The target contact is the threadId if it's our own message (CS on other device)
            // or the senderId if it's an incoming message from a customer.
            const targetZaloId = isMe ? threadId : senderId;

            // Find contact
            let contact = await prisma.phoneContact.findFirst({
              where: { zaloUserId: targetZaloId },
            });

            if (!contact) {
              contact = await prisma.phoneContact.create({
                data: {
                  phoneNumber: `unknown_${targetZaloId}`,
                  normalizedPhone: `unknown_${targetZaloId}`,
                  zaloUserId: targetZaloId,
                  name: message.senderName || 'Unknown Zalo User',
                },
              });
            }

            // Find or create conversation
            const conversation = await prisma.conversation.findFirst({
              where: { phoneContactId: contact.id },
            });

            let convId = conversation?.id;

            if (!conversation) {
              const newConv = await prisma.conversation.create({
                data: {
                  phoneContactId: contact.id,
                  zaloAccountId: accountId,
                  lastMessageAt: new Date(),
                },
              });
              convId = newConv.id;
            } else {
              await prisma.conversation.update({
                where: { id: conversation.id },
                data: {
                  lastMessageAt: new Date(),
                  zaloAccountId: accountId, // Update the account used for this conversation
                },
              });
            }

            // Add message to DB
            await prisma.conversationMessage.create({
              data: {
                conversationId: convId!,
                direction: isMe ? MessageDirection.OUTBOUND : MessageDirection.INBOUND,
                senderType: isMe ? SenderType.CS : SenderType.CUSTOMER,
                senderId: senderId, // This correctly shows who sent it (ME or Customer)
                zaloMessageId: messageId,
                content: content || '[Attachment/Non-text]',
                sentAt: new Date(),
              },
            });

            console.log(`[SyncWorker] Saved message ${messageId} for conversation ${convId}`);

            // Notify UI
            notifyNewMessage(convId!);
            notifyStatsUpdate();

          } catch (error) {
            console.error('[SyncWorker] Failed to process incoming message:', error);
          }
        });
      }
    },
    { connection, concurrency: 1 }
  );

  return worker;
}
