import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { Redis } from 'ioredis';
import { Queue } from 'bullmq';

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/zalo_autocs';
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const redisConnection = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});

async function main() {
  console.log('🧹 Starting cleanup...');

  // 1. Drain Queues
  const queueNames = ['loop', 'sending', 'health', 'sync'];
  for (const name of queueNames) {
    const q = new Queue(name, { connection: redisConnection });
    await q.drain();
    await q.clean(0, 1000, 'completed');
    await q.clean(0, 1000, 'failed');
    await q.clean(0, 1000, 'active');
    await q.close();
    console.log(`✅ Drained queue: ${name}`);
  }

  // 2. Clear Database Tables (Order matters for Foreign Keys)
  console.log('Deleting ConversationMessages...');
  await prisma.conversationMessage.deleteMany({});
  
  console.log('Deleting Conversations...');
  await prisma.conversation.deleteMany({});
  
  console.log('Deleting SendRecords...');
  await prisma.sendRecord.deleteMany({});
  
  console.log('Deleting SendRounds...');
  await prisma.sendRound.deleteMany({});

  // 3. Reset Zalo Account Counters
  console.log('Resetting Zalo Account counters...');
  await prisma.zaloAccount.updateMany({
    data: { 
        sentToday: 0,
        lastError: null 
    }
  });

  console.log('✨ Cleanup complete! Your system is now in a fresh state.');
}

main()
  .catch(e => {
    console.error('❌ Cleanup failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
    redisConnection.disconnect();
  });
