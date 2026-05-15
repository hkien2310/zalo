import { prisma } from '../lib/db';
import { RoundStatus } from '@prisma/client';
import { queues } from '../lib/queue';

export const loopService = {
  // ========== Config ==========

  async getConfig() {
    let config = await prisma.loopConfig.findFirst();
    if (!config) {
      config = await prisma.loopConfig.create({
        data: { intervalDays: 7, isActive: false },
      });
    }
    return config;
  },

  async updateConfig(data: { intervalDays?: number; isActive?: boolean }) {
    const config = await this.getConfig();
    return prisma.loopConfig.update({
      where: { id: config.id },
      data,
    });
  },

  // ========== Rounds ==========

  async getCurrentRound() {
    return prisma.sendRound.findFirst({
      where: {
        OR: [
          { status: RoundStatus.RUNNING },
          { 
            status: RoundStatus.FAILED,
            startedAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } // Last 1 hour
          }
        ]
      },
      include: {
        template: { select: { name: true } },
        _count: {
          select: { records: true },
        },
        records: {
          include: {
            phoneContact: { select: { phoneNumber: true, name: true } },
          },
          orderBy: { updatedAt: 'desc' },
          take: 50,
        },
      },
      orderBy: { startedAt: 'desc' },
    });
  },

  async getRoundHistory(params: { page: number; limit: number }) {
    const { page, limit } = params;
    const skip = (page - 1) * limit;

    const [total, data] = await Promise.all([
      prisma.sendRound.count(),
      prisma.sendRound.findMany({
        skip,
        take: limit,
        orderBy: { startedAt: 'desc' },
        include: {
          template: { select: { name: true } },
        },
      }),
    ]);

    return { total, data, page, limit };
  },

  async getRoundDetail(roundId: string) {
    return prisma.sendRound.findUnique({
      where: { id: roundId },
      include: {
        template: { select: { name: true, content: true } },
        records: {
          include: {
            phoneContact: { select: { phoneNumber: true, name: true } },
            zaloAccount: { select: { name: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: 200,
        },
      },
    });
  },

  async startNewRound() {
    // Check no round is currently running
    const running = await prisma.sendRound.findFirst({
      where: { status: RoundStatus.RUNNING }
    });
    if (running) {
      throw new Error('A round is already running');
    }

    // Get active template
    const template = await prisma.messageTemplate.findFirst({
      where: { isActive: true },
    });
    if (!template) {
      throw new Error('No active template found');
    }

    // Get all non-blacklisted contacts
    const contacts = await prisma.phoneContact.findMany({
      where: { isBlacklisted: false },
      select: { id: true },
    });
    if (contacts.length === 0) {
      throw new Error('No contacts to send to');
    }

    // Get last round number
    const lastRound = await prisma.sendRound.findFirst({
      orderBy: { roundNumber: 'desc' },
      select: { roundNumber: true },
    });
    const roundNumber = (lastRound?.roundNumber ?? 0) + 1;

    // Create round + records in transaction
    const { round, records } = await prisma.$transaction(async (tx) => {
      const newRound = await tx.sendRound.create({
        data: {
          roundNumber,
          templateId: template.id,
          totalCount: contacts.length,
        },
      });

      const recordsData = contacts.map((c) => ({
        roundId: newRound.id,
        phoneContactId: c.id,
      }));

      await tx.sendRecord.createMany({
        data: recordsData,
      });

      const createdRecords = await tx.sendRecord.findMany({
        where: { roundId: newRound.id },
      });

      return { round: newRound, records: createdRecords };
    });

    // Enqueue jobs
    await Promise.all(
      records.map((record) =>
        queues.sending.add('send_message', {
          roundId: round.id,
          sendRecordId: record.id,
          phoneContactId: record.phoneContactId,
          templateId: template.id,
        }),
      ),
    );

    // Update loop config
    const config = await this.getConfig();
    await prisma.loopConfig.update({
      where: { id: config.id },
      data: {
        lastRunAt: new Date(),
        nextRunAt: new Date(Date.now() + config.intervalDays * 24 * 60 * 60 * 1000),
      },
    });

    return round;
  },

  async stopRound(roundId: string) {
    // 1. Mark as STOPPED in DB
    const round = await prisma.sendRound.update({
      where: { id: roundId },
      data: { status: RoundStatus.STOPPED, completedAt: new Date() },
    });

    // 2. Clear the sending queue to prevent further processing
    try {
      await queues.sending.drain();
      console.log(`[LoopService] Drained sending queue for round ${roundId}`);
    } catch (error) {
      console.error('[LoopService] Failed to drain sending queue:', error);
    }

    return round;
  },
};
