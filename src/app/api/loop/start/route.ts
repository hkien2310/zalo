import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { loopService } from '@/services/loop.service';

// POST /api/loop/start — manually trigger a new round
export async function POST() {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const round = await loopService.startNewRound();
    return NextResponse.json(round, { status: 201 });
  } catch (error) {
    console.error('Failed to start round:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal Server Error' },
      { status: 400 },
    );
  }
}
