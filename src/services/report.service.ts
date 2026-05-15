import { prisma } from '@/lib/db';
import { ZaloAccountStatus } from '@prisma/client';

export const reportService = {
  async getDashboardStats() {
    const [totalContacts, zaloAccounts, todaySent, currentRound, totalConversations] =
      await Promise.all([
        prisma.phoneContact.count(),
        prisma.zaloAccount.groupBy({
          by: ['status'],
          _count: { _all: true },
        }),
        prisma.zaloAccount.aggregate({
          _sum: { sentToday: true },
        }),
        prisma.sendRound.findFirst({
          where: { status: 'RUNNING' },
          select: { id: true, roundNumber: true, sentCount: true, totalCount: true },
        }),
        prisma.conversation.count(),
      ]);

    const accountHealth = {
      total: zaloAccounts.reduce((acc, curr) => acc + curr._count._all, 0),
      active:
        zaloAccounts.find((a) => a.status === ZaloAccountStatus.ACTIVE)?._count._all || 0,
      error:
        zaloAccounts
          .filter(
            (a) =>
              a.status === ZaloAccountStatus.ERROR ||
              a.status === ZaloAccountStatus.NEED_LOGIN,
          )
          .reduce((acc, curr) => acc + curr._count._all, 0) || 0,
    };

    return {
      totalContacts,
      todaySent: todaySent._sum.sentToday || 0,
      totalConversations,
      currentRound,
      accountHealth,
    };
  },

  async getRoundReport() {
    return prisma.sendRound.findMany({
      orderBy: { startedAt: 'desc' },
      select: {
        id: true,
        roundNumber: true,
        status: true,
        totalCount: true,
        sentCount: true,
        failedCount: true,
        repliedCount: true,
        startedAt: true,
        completedAt: true,
        template: { select: { name: true } },
      },
    });
  },

  async getTemplateReport() {
    const rounds = await prisma.sendRound.findMany({
      select: {
        templateId: true,
        totalCount: true,
        sentCount: true,
        repliedCount: true,
        template: { select: { name: true } },
      },
    });

    // Aggregate by template
    const map = new Map<
      string,
      { templateName: string; totalSent: number; totalReplied: number; roundsUsed: number }
    >();

    for (const r of rounds) {
      const existing = map.get(r.templateId);
      if (existing) {
        existing.totalSent += r.sentCount;
        existing.totalReplied += r.repliedCount;
        existing.roundsUsed += 1;
      } else {
        map.set(r.templateId, {
          templateName: r.template.name,
          totalSent: r.sentCount,
          totalReplied: r.repliedCount,
          roundsUsed: 1,
        });
      }
    }

    return Array.from(map.values()).map((t) => ({
      ...t,
      replyRate: t.totalSent > 0 ? Math.round((t.totalReplied / t.totalSent) * 100) : 0,
    }));
  },
};
