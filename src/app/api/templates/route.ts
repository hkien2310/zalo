import { NextResponse } from 'next/server';
import { templateService } from '@/services/template.service';
import { withAdminGuard } from '@/lib/role-guard';
import { z } from 'zod';

const createSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  content: z.string().min(1, 'Content is required'),
});

export const GET = withAdminGuard(async (req) => {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;

    const templates = await templateService.getTemplates({ search });
    return NextResponse.json(templates);
  } catch (error) {
    console.error('[GET /api/templates]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
});

export const POST = withAdminGuard(async (req, _context, session) => {
  try {
    const body = await req.json();
    const result = createSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json({ error: 'Invalid data', details: result.error.format() }, { status: 400 });
    }

    const template = await templateService.createTemplate({
      name: result.data.name,
      content: result.data.content,
      createdBy: session.user.id!,
    });

    return NextResponse.json(template, { status: 201 });
  } catch (error) {
    console.error('[POST /api/templates]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
});
