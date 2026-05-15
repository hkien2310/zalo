import { prisma } from '@/lib/db';
import { encrypt, decrypt } from '@/lib/encryption';
import { ZaloCredentials } from './zalo/types';
import { ZaloAccountStatus } from '@prisma/client';
import { notifyAccountStatusChange, notifyStatsUpdate } from '@/lib/events';

export class ZaloAccountService {
  async getAccounts() {
    return prisma.zaloAccount.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        phoneNumber: true,
        status: true,
        dailyLimit: true,
        sentToday: true,
        lastSendAt: true,
        lastError: true,
        createdAt: true,
        updatedAt: true,
        // specifically NOT selecting sessionData to keep it secure
      },
    });
  }

  async getAccount(id: string) {
    return prisma.zaloAccount.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        phoneNumber: true,
        status: true,
        dailyLimit: true,
        sentToday: true,
        lastSendAt: true,
        lastError: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async getAccountCredentials(id: string): Promise<ZaloCredentials | null> {
    const account = await prisma.zaloAccount.findUnique({
      where: { id },
      select: { sessionData: true },
    });

    if (!account?.sessionData) return null;

    try {
      const decrypted = decrypt(account.sessionData);
      return JSON.parse(decrypted) as ZaloCredentials;
    } catch (e) {
      console.error('Failed to decrypt session data', e);
      return null;
    }
  }

  async createAccount(data: { name: string; phoneNumber: string; credentials: ZaloCredentials }) {
    const sessionData = encrypt(JSON.stringify(data.credentials));

    const account = await prisma.zaloAccount.create({
      data: {
        name: data.name,
        phoneNumber: data.phoneNumber,
        sessionData,
        status: 'NEED_LOGIN', // Will be changed to ACTIVE when worker successfully logs in
      },
      select: {
        id: true,
        name: true,
        phoneNumber: true,
        status: true,
      },
    });

    notifyStatsUpdate();
    return account;
  }

  async updateAccount(id: string, data: { name?: string; dailyLimit?: number; credentials?: ZaloCredentials }) {
    const updateData: {
      name?: string;
      dailyLimit?: number;
      sessionData?: string;
      status?: ZaloAccountStatus;
    } = {
      name: data.name,
      dailyLimit: data.dailyLimit,
    };

    if (data.credentials) {
      updateData.sessionData = encrypt(JSON.stringify(data.credentials));
      updateData.status = 'NEED_LOGIN'; // Re-login required
    }

    const account = await prisma.zaloAccount.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        status: true,
        dailyLimit: true,
      },
    });

    if (updateData.status) {
      notifyAccountStatusChange(id, updateData.status);
    }
    notifyStatsUpdate();
    return account;
  }

  async updateStatus(id: string, status: 'ACTIVE' | 'INACTIVE' | 'NEED_LOGIN' | 'ERROR' | 'RATE_LIMITED') {
    const account = await prisma.zaloAccount.update({
      where: { id },
      data: { status },
      select: { id: true, status: true },
    });

    notifyAccountStatusChange(id, status);
    notifyStatsUpdate();
    return account;
  }

  async deleteAccount(id: string) {
    const res = await prisma.zaloAccount.delete({
      where: { id },
    });
    notifyStatsUpdate();
    return res;
  }
}

export const zaloAccountService = new ZaloAccountService();
