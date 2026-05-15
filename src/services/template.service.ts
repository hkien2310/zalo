import { prisma } from '@/lib/db';
import { Prisma } from '@prisma/client';

export const templateService = {
  async getTemplates(options?: { search?: string }) {
    const where: Prisma.MessageTemplateWhereInput = {};

    if (options?.search) {
      where.name = { contains: options.search, mode: 'insensitive' };
    }

    return prisma.messageTemplate.findMany({
      where,
      orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
    });
  },

  async getTemplate(id: string) {
    return prisma.messageTemplate.findUnique({ where: { id } });
  },

  async createTemplate(data: { name: string; content: string; createdBy: string }) {
    // Auto-active: deactivate all others, activate the new one
    return prisma.$transaction(async (tx) => {
      await tx.messageTemplate.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      });

      return tx.messageTemplate.create({
        data: {
          name: data.name,
          content: data.content,
          createdBy: data.createdBy,
          isActive: true,
        },
      });
    });
  },

  async updateTemplate(id: string, data: { name?: string; content?: string }) {
    return prisma.messageTemplate.update({ where: { id }, data });
  },

  async deleteTemplate(id: string) {
    return prisma.messageTemplate.delete({ where: { id } });
  },

  async activateTemplate(id: string) {
    return prisma.$transaction(async (tx) => {
      await tx.messageTemplate.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      });
      return tx.messageTemplate.update({
        where: { id },
        data: { isActive: true },
      });
    });
  },
};
