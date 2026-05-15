import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { loopService } from '@/services/loop.service';
import { loopConfigSchema } from '@/lib/validators';
import { ZodError } from 'zod';

// GET /api/loop — get config + current round
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [config, currentRound] = await Promise.all([
      loopService.getConfig(),
      loopService.getCurrentRound(),
    ]);

    return NextResponse.json({ config, currentRound });
  } catch (error) {
    console.error('Failed to get loop config:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// PATCH /api/loop — update config
export async function PATCH(request: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const data = loopConfigSchema.parse(body);
    const config = await loopService.updateConfig(data);
    return NextResponse.json(config);
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error('Failed to update loop config:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
