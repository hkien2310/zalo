import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { conversationService } from '@/services/conversation.service';
import { z } from 'zod';

const messageSchema = z.object({
  content: z.string().min(1),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { content } = messageSchema.parse(body);

    const message = await conversationService.sendMessage(id, session.user.id, content);
    return NextResponse.json(message);
  } catch (error) {
    console.error('Failed to send message:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}
