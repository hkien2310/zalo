import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { conversationService } from '@/services/conversation.service';
import { paginationSchema } from '@/lib/validators';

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
      search: searchParams.get('search'),
    });

    const result = await conversationService.getConversations(params);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to get conversations:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
