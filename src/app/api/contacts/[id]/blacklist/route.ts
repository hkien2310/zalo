import { NextResponse } from 'next/server';
import { contactService } from '@/services/contact.service';
import { withAdminGuard } from '@/lib/role-guard';

export const POST = withAdminGuard(async (req, { params }: { params: Promise<{ id: string }> }) => {
  try {
    const { id } = await params;
    const contact = await contactService.toggleBlacklist(id);
    return NextResponse.json(contact);
  } catch (error) {
    console.error('[POST /api/contacts/[id]/blacklist]', error);
    if (error instanceof Error && error.message === 'Contact not found') {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
});
