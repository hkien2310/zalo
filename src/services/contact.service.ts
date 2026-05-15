import { prisma } from '@/lib/db';
import { Prisma } from '@prisma/client';

function normalizePhone(phone: string): string {
  let normalized = phone.replace(/[^\d]/g, '');
  if (normalized.startsWith('0')) {
    normalized = '84' + normalized.slice(1);
  }
  return normalized;
}

export const contactService = {
  async getContacts(options?: {
    search?: string;
    page?: number;
    limit?: number;
    roundId?: string;
    roundFilter?: 'sent' | 'unsent';
  }) {
    const page = options?.page || 1;
    const limit = options?.limit || 50;
    const skip = (page - 1) * limit;

    const where: Prisma.PhoneContactWhereInput = {};

    if (options?.search) {
      where.OR = [
        { phoneNumber: { contains: options.search } },
        { normalizedPhone: { contains: options.search } },
        { name: { contains: options.search, mode: 'insensitive' } },
      ];
    }

    // Filter by round status (sent/unsent in a specific round)
    if (options?.roundId && options?.roundFilter) {
      if (options.roundFilter === 'sent') {
        where.sendRecords = {
          some: { roundId: options.roundId, status: 'SENT' },
        };
      } else {
        where.sendRecords = {
          none: { roundId: options.roundId, status: 'SENT' },
        };
      }
    }

    const [data, total] = await Promise.all([
      prisma.phoneContact.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          sendRecords: options?.roundId
            ? {
                where: { roundId: options.roundId },
                select: { status: true, sentAt: true, errorMessage: true },
              }
            : {
                where: { round: { status: 'RUNNING' } },
                select: { status: true, sentAt: true, errorMessage: true },
                take: 1,
              },
        },
      }),
      prisma.phoneContact.count({ where }),
    ]);

    return { data, total, page, limit };
  },

  async createContact(data: { phoneNumber: string; name?: string; source?: string }) {
    const normalizedPhone = normalizePhone(data.phoneNumber);

    return prisma.phoneContact.upsert({
      where: { normalizedPhone },
      update: { name: data.name ?? undefined, source: data.source ?? undefined },
      create: {
        phoneNumber: data.phoneNumber,
        normalizedPhone,
        name: data.name,
        source: data.source,
      },
    });
  },

  async bulkImportContacts(
    contacts: Array<{ phoneNumber: string; name?: string; source?: string }>,
  ) {
    const dataToInsert = contacts.map((c) => ({
      phoneNumber: c.phoneNumber,
      normalizedPhone: normalizePhone(c.phoneNumber),
      name: c.name,
      source: c.source,
    }));

    return prisma.phoneContact.createMany({
      data: dataToInsert,
      skipDuplicates: true,
    });
  },

  async toggleBlacklist(id: string) {
    const contact = await prisma.phoneContact.findUnique({ where: { id } });
    if (!contact) throw new Error('Contact not found');

    return prisma.phoneContact.update({
      where: { id },
      data: { isBlacklisted: !contact.isBlacklisted },
    });
  },

  async deleteContact(id: string) {
    return prisma.phoneContact.delete({ where: { id } });
  },
};
