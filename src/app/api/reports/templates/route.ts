import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { reportService } from '@/services/report.service';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const report = await reportService.getTemplateReport();
    return NextResponse.json(report);
  } catch (error) {
    console.error('Failed to get template report:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
