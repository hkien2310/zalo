import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { loopService } from '@/services/loop.service';

export async function POST() {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const currentRound = await loopService.getCurrentRound();
    if (!currentRound || currentRound.status !== 'RUNNING') {
      return NextResponse.json({ error: 'No round is currently running' }, { status: 400 });
    }

    const round = await loopService.stopRound(currentRound.id);
    return NextResponse.json(round);
  } catch (error) {
    console.error('Failed to stop round:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
