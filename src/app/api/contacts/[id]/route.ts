import { NextResponse } from 'next/server';
import { contactService } from '@/services/contact.service';
import { withAdminGuard } from '@/lib/role-guard';
import { prisma } from '@/lib/db';

export const GET = withAdminGuard(async (req, { params }: { params: Promise<{ id: string }> }) => {
  try {
    const { id } = await params;
    const contact = await prisma.phoneContact.findUnique({ where: { id } });
    if (!contact) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    return NextResponse.json(contact);
  } catch (error) {
    console.error('[GET /api/contacts/[id]]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
});

export const DELETE = withAdminGuard(async (req, { params }: { params: Promise<{ id: string }> }) => {
  try {
    const { id } = await params;
    await contactService.deleteContact(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[DELETE /api/contacts/[id]]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
});
