import { NextResponse } from 'next/server';
import { contactService } from '@/services/contact.service';
import { withAdminGuard } from '@/lib/role-guard';
import Papa from 'papaparse';

export const POST = withAdminGuard(async (req) => {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const source = formData.get('source') as string | undefined;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const text = await file.text();
    
    // Parse CSV
    const { data, errors } = Papa.parse(text, {
      header: true,
      skipEmptyLines: true,
    });

    if (errors.length > 0 && data.length === 0) {
      return NextResponse.json({ error: 'Invalid CSV format', details: errors }, { status: 400 });
    }

    // Map rows to contacts and validate
    const seen = new Set<string>();
    const stats = {
      total: data.length,
      invalid: 0,
      duplicateInCsv: 0,
      valid: 0,
    };

    const contacts = (data as Array<Record<string, unknown>>).map((row) => {
      const phoneNumber = row.phone || row.phoneNumber || row.Phone || row.PhoneNumber || row.SĐT || row['Số điện thoại'];
      const name = row.name || row.Name || row.Tên || row['Họ tên'];

      if (!phoneNumber) {
        stats.invalid++;
        return null;
      }

      const rawPhone = String(phoneNumber).trim();
      // Basic phone validation: at least 9 digits
      if (!/^\+?[\d\s-]{9,15}$/.test(rawPhone)) {
        stats.invalid++;
        return null;
      }

      // Check for duplicates within this CSV
      const normalized = rawPhone.replace(/[^\d]/g, '').replace(/^0/, '84');
      if (seen.has(normalized)) {
        stats.duplicateInCsv++;
        return null;
      }
      seen.add(normalized);

      stats.valid++;
      return {
        phoneNumber: rawPhone,
        name: name ? String(name).trim() : undefined,
        source: source || 'CSV Import',
      };
    }).filter(Boolean) as Array<{ phoneNumber: string; name?: string; source?: string }>;

    if (contacts.length === 0) {
      return NextResponse.json({ 
        error: 'No valid contacts found in CSV.',
        stats 
      }, { status: 400 });
    }

    const result = await contactService.bulkImportContacts(contacts);

    return NextResponse.json({
      message: 'Import completed',
      stats: {
        ...stats,
        inserted: result.count,
        alreadyInDb: stats.valid - result.count,
      }
    });
  } catch (error) {
    console.error('[POST /api/contacts/import]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
});
