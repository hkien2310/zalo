import { prisma } from '../lib/db';
import { MessageDirection, SenderType, Prisma } from '@prisma/client';
import { queues } from '../lib/queue';
import { accountManager } from './zalo/account-manager';
import { ZaloService } from './zalo/zalo.service';
import { notifyNewMessage } from '../lib/events';

export const conversationService = {
  async getConversations(params: {
    page: number;
    limit: number;
    search?: string;
  }) {
    const { page, limit, search } = params;
    const skip = (page - 1) * limit;

    const where: Prisma.ConversationWhereInput = search
      ? {
          OR: [
            { phoneContact: { name: { contains: search, mode: 'insensitive' } } },
            { phoneContact: { phoneNumber: { contains: search } } },
          ],
        }
      : {};

    const [total, data] = await Promise.all([
      prisma.conversation.count({ where }),
      prisma.conversation.findMany({
        where,
        skip,
        take: limit,
        orderBy: { lastMessageAt: 'desc' },
        include: {
          phoneContact: { select: { name: true, phoneNumber: true } },
          zaloAccount: { select: { name: true } },
          messages: {
            orderBy: { sentAt: 'desc' },
            take: 1,
          },
        },
      }),
    ]);

    return { total, data, page, limit };
  },

  async getConversationById(id: string) {
    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: {
        phoneContact: true,
        zaloAccount: { select: { name: true, phoneNumber: true } },
        messages: {
          orderBy: { sentAt: 'asc' },
        },
      },
    });

    // Trigger history sync in background if linked to Zalo
    if (conversation && conversation.phoneContact.zaloUserId) {
      this.syncHistory(id).catch((err) => 
        console.error(`[ConversationService] Background sync failed for ${id}:`, err)
      );
    }

    return conversation;
  },

  async syncHistory(id: string) {
    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: { phoneContact: true },
    });

    if (!conversation || !conversation.phoneContact.zaloUserId) return;

    const account = accountManager.getAccount(conversation.zaloAccountId);
    if (!account || !account.api) {
      console.log(`[ConversationService] Account ${conversation.zaloAccountId} not logged in, skipping sync.`);
      return;
    }

    try {
      console.log(`[ConversationService] Syncing history for conversation ${id} (Zalo UID: ${conversation.phoneContact.zaloUserId})...`);
      const result = await (account.api as ZaloService).getUserHistory(conversation.phoneContact.zaloUserId);
      const messages = result?.msgs || [];
      
      let newCount = 0;
      for (const msg of messages) {
        const messageId = msg.msgId?.toString() || msg.cliMsgId?.toString();
        if (!messageId) continue;

        // Check if exists
        const existing = await prisma.conversationMessage.findFirst({
          where: { zaloMessageId: messageId }
        });

        if (existing) continue;

        // Determine direction and sender
        const isMe = !!msg.isSelf;
        
        await prisma.conversationMessage.create({
          data: {
            conversationId: id,
            direction: isMe ? MessageDirection.OUTBOUND : MessageDirection.INBOUND,
            senderType: isMe ? SenderType.CS : SenderType.CUSTOMER,
            content: typeof msg.content === 'string' ? msg.content : (msg.content?.title || '[Non-text message]'),
            sentAt: new Date(msg.ts || Date.now()),
            zaloMessageId: messageId,
          }
        });
        newCount++;
      }

      if (newCount > 0) {
        console.log(`[ConversationService] Synced ${newCount} new messages for conversation ${id}`);
        notifyNewMessage(id);
      }
    } catch (error) {
      console.error(`[ConversationService] Failed to sync history for ${id}:`, error);
    }
  },

  async syncAllConversations(zaloAccountId: string) {
    const account = accountManager.getAccount(zaloAccountId);
    if (!account || !account.api) return;

    try {
      console.log(`[ConversationService] Syncing all conversations for account ${zaloAccountId}...`);
      const result = await (account.api as ZaloService).getConversations(50);
      const conversations = result?.data || [];

      for (const conv of conversations) {
        const zaloUserId = conv.threadId;
        if (!zaloUserId || conv.type !== 0) continue; // Only 1-1 chats

        // 1. Find or create contact
        let contact = await prisma.phoneContact.findFirst({
          where: { zaloUserId }
        });

        if (!contact) {
          // Try finding by name/phone if available? 
          // For now just create "Synced Contact"
          contact = await prisma.phoneContact.create({
            data: {
              phoneNumber: `synced_${zaloUserId}`,
              name: conv.name || 'Zalo User',
              zaloUserId,
              zaloStatus: 'FOUND',
              source: 'ZALO_SYNC'
            }
          });
        }

        // 2. Find or create conversation
        let conversation = await prisma.conversation.findFirst({
          where: { 
            zaloAccountId,
            phoneContactId: contact.id
          }
        });

        if (!conversation) {
          conversation = await prisma.conversation.create({
            data: {
              zaloAccountId,
              phoneContactId: contact.id,
              lastMessageAt: new Date(conv.lastMsg?.ts || Date.now())
            }
          });
        }

        // 3. Trigger history sync for this specific conversation
        await this.syncHistory(conversation.id);
      }
      console.log(`[ConversationService] Completed global sync for account ${zaloAccountId}`);
    } catch (error) {
      console.error(`[ConversationService] Global sync failed for ${zaloAccountId}:`, error);
    }
  },

  async sendMessage(id: string, userId: string, content: string) {
    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: { zaloAccount: true, phoneContact: true },
    });

    if (!conversation || !conversation.zaloAccount || !conversation.phoneContact) {
      throw new Error('Conversation, Zalo account or contact not found');
    }

    const message = await prisma.conversationMessage.create({
      data: {
        conversationId: id,
        direction: MessageDirection.OUTBOUND,
        senderType: SenderType.CS,
        senderId: userId,
        content,
        sentAt: new Date(),
      },
    });

    await prisma.conversation.update({
      where: { id },
      data: { lastMessageAt: new Date() },
    });

    // Enqueue the reply job
    await queues.reply.add('send_reply', {
      conversationId: id,
      messageId: message.id,
      content,
      zaloAccountId: conversation.zaloAccountId,
      phoneContactId: conversation.phoneContactId,
    });

    return message;
  },
};
