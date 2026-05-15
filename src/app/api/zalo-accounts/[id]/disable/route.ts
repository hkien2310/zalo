import { NextResponse } from 'next/server';
import { zaloAccountService } from '@/services/zalo-account.service';
import { withAdminGuard } from '@/lib/role-guard';

export const POST = withAdminGuard(async (req, { params }: { params: Promise<{ id: string }> }) => {
  try {
    const { id } = await params;
    const account = await zaloAccountService.updateStatus(id, 'INACTIVE');
    return NextResponse.json(account);
  } catch (error) {
    console.error('[POST /api/zalo-accounts/[id]/disable]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
});
