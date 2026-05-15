import { NextResponse } from 'next/server';
import { zaloAccountService } from '@/services/zalo-account.service';
import { withAdminGuard } from '@/lib/role-guard';
import { z } from 'zod';
import { queues } from '@/lib/queue';

const updateSchema = z.object({
  name: z.string().optional(),
  dailyLimit: z.number().int().min(1).optional(),
  credentials: z.object({
    cookie: z.string().min(1, 'Cookie is required'),
    imei: z.string().min(1, 'IMEI is required'),
    userAgent: z.string().min(1, 'User Agent is required'),
  }).optional(),
});

export const GET = withAdminGuard(async (req, { params }: { params: Promise<{ id: string }> }) => {
  try {
    const { id } = await params;
    const account = await zaloAccountService.getAccount(id);
    if (!account) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    return NextResponse.json(account);
  } catch (error) {
    console.error('[GET /api/zalo-accounts/[id]]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
});

export const PATCH = withAdminGuard(async (req, { params }: { params: Promise<{ id: string }> }) => {

  try {
    const { id } = await params;
    const body = await req.json();
    const result = updateSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json({ error: 'Invalid data', details: result.error.format() }, { status: 400 });
    }

    const account = await zaloAccountService.updateAccount(id, result.data);

    // Trigger background sync to login the account if credentials were updated
    if (result.data.credentials) {
      await queues.health.add('sync_accounts', {}, { removeOnComplete: true });
    }

    return NextResponse.json(account);
  } catch (error) {
    console.error('[PATCH /api/zalo-accounts/[id]]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
});

export const DELETE = withAdminGuard(async (req, { params }: { params: Promise<{ id: string }> }) => {
  try {
    const { id } = await params;
    await zaloAccountService.deleteAccount(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[DELETE /api/zalo-accounts/[id]]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
});
