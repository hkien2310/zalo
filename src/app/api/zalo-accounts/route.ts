import { NextResponse } from 'next/server';
import { zaloAccountService } from '@/services/zalo-account.service';
import { withAdminGuard } from '@/lib/role-guard';
import { z } from 'zod';
import { queues } from '@/lib/queue';

const createSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  phoneNumber: z.string().min(1, 'Phone number is required'),
  credentials: z.object({
    cookie: z.string().min(1, 'Cookie is required'),
    imei: z.string().min(1, 'IMEI is required'),
    userAgent: z.string().min(1, 'User Agent is required'),
  }),
});

export const GET = withAdminGuard(async () => {
  try {
    const accounts = await zaloAccountService.getAccounts();
    return NextResponse.json(accounts);
  } catch (error) {
    console.error('[GET /api/zalo-accounts]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
});

export const POST = withAdminGuard(async (req) => {
  try {
    const body = await req.json();
    const result = createSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json({ error: 'Invalid data', details: result.error.format() }, { status: 400 });
    }

    const account = await zaloAccountService.createAccount(result.data);
    
    // Trigger background sync to login the account immediately
    await queues.health.add('sync_accounts', {}, { removeOnComplete: true });

    return NextResponse.json(account, { status: 201 });
  } catch (error) {
    console.error('[POST /api/zalo-accounts]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
});
