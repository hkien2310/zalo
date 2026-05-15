import { NextResponse } from 'next/server';
import { templateService } from '@/services/template.service';
import { withAdminGuard } from '@/lib/role-guard';
import { z } from 'zod';

const updateSchema = z.object({
  name: z.string().optional(),
  content: z.string().optional(),
});

export const GET = withAdminGuard(async (req, { params }: { params: Promise<{ id: string }> }) => {
  try {
    const { id } = await params;
    const template = await templateService.getTemplate(id);
    if (!template) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    return NextResponse.json(template);
  } catch (error) {
    console.error('[GET /api/templates/[id]]', error);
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

    const template = await templateService.updateTemplate(id, result.data);
    return NextResponse.json(template);
  } catch (error) {
    console.error('[PATCH /api/templates/[id]]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
});

export const DELETE = withAdminGuard(async (req, { params }: { params: Promise<{ id: string }> }) => {
  try {
    const { id } = await params;
    const template = await templateService.deleteTemplate(id);
    return NextResponse.json(template);
  } catch (error) {
    console.error('[DELETE /api/templates/[id]]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
});
