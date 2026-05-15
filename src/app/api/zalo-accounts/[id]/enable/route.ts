import { NextResponse } from 'next/server';
import { zaloAccountService } from '@/services/zalo-account.service';
import { withAdminGuard } from '@/lib/role-guard';
import { queues } from '@/lib/queue';

export const POST = withAdminGuard(async (req, { params }: { params: Promise<{ id: string }> }) => {
  try {
    const { id } = await params;
    const account = await zaloAccountService.updateStatus(id, 'ACTIVE');
    
    // Trigger background sync to login the account immediately
    await queues.health.add('sync_accounts', {}, { removeOnComplete: true });

    return NextResponse.json(account);
  } catch (error) {
    console.error('[POST /api/zalo-accounts/[id]/enable]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
});
