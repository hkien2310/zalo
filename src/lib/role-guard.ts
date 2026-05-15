import { auth } from '@/lib/auth';
import { NextResponse } from 'next/server';
import { Session } from 'next-auth';

export async function requireAdmin() {
  const session = await auth();
  if (!session || session.user.role !== 'ADMIN') {
    throw new Error('Unauthorized');
  }
  return session.user;
}

export function withAdminGuard<T = unknown>(
  handler: (req: Request, context: T, session: Session) => Promise<Response>
) {
  return async (req: Request, context: T) => {
    const session = await auth();
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 403 });
    }
    return handler(req, context, session);
  };
}
