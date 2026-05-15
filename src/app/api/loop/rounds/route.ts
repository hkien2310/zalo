import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { loopService } from '@/services/loop.service';
import { paginationSchema } from '@/lib/validators';

// GET /api/loop/rounds — round history
export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const params = paginationSchema.parse({
      page: searchParams.get('page'),
      limit: searchParams.get('limit'),
    });

    const result = await loopService.getRoundHistory(params);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to get rounds:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
