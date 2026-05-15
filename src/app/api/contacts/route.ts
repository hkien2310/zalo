import { NextResponse } from 'next/server';
import { contactService } from '@/services/contact.service';
import { withAdminGuard } from '@/lib/role-guard';
import { z } from 'zod';

const createSchema = z.object({
  phoneNumber: z.string().min(1, 'Phone number is required'),
  name: z.string().optional(),
  source: z.string().optional(),
});

export const GET = withAdminGuard(async (req) => {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;
    const roundId = searchParams.get('roundId') || undefined;
    const roundFilter = (searchParams.get('roundFilter') as 'sent' | 'unsent') || undefined;
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '50', 10);

    const result = await contactService.getContacts({ search, page, limit, roundId, roundFilter });
    return NextResponse.json(result);
  } catch (error) {
    console.error('[GET /api/contacts]', error);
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

    const contact = await contactService.createContact(result.data);
    return NextResponse.json(contact, { status: 201 });
  } catch (error) {
    console.error('[POST /api/contacts]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
});
