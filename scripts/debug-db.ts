import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/zalo_autocs';
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const runningRounds = await prisma.sendRound.findMany({
    where: { status: 'RUNNING' },
    select: { id: true, status: true, startedAt: true, roundNumber: true }
  });

  console.log('Running Rounds:', JSON.stringify(runningRounds, null, 2));
  
  if (runningRounds.length > 0) {
    console.log('Resetting running rounds to FAILED...');
    await prisma.sendRound.updateMany({
      where: { status: 'RUNNING' },
      data: { status: 'FAILED', errorMessage: 'Reset by debug script' }
    });
    console.log('Done.');
  }
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
