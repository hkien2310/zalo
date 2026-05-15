import { NextResponse } from 'next/server';
import { templateService } from '@/services/template.service';
import { withAdminGuard } from '@/lib/role-guard';

export const POST = withAdminGuard(async (req, { params }: { params: Promise<{ id: string }> }) => {
  try {
    const { id } = await params;
    const template = await templateService.activateTemplate(id);
    return NextResponse.json(template);
  } catch (error) {
    console.error('[POST /api/templates/[id]/activate]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
});
