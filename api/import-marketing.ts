import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

interface ImportRecord {
    name: string;
    phone_number: string;
    date_of_birth?: string | null;
    address?: string | null;
    service?: string | null;
    last_visit_at?: string | null;
}

// POST /api/import-marketing
// Imports directly to marketing_customers table
// Upserts by phone_number (updates if exists, inserts if new)

export default async function handler(req: any, res: any) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const records: ImportRecord[] = req.body;

        if (!Array.isArray(records)) {
            return res.status(400).json({
                error: 'Request body must be a JSON array',
                example: [
                    { name: 'John Doe', phone_number: '09123456789', last_visit_at: '2024-12-31' }
                ]
            });
        }

        if (records.length === 0) {
            return res.status(400).json({ error: 'No records provided' });
        }

        // Validate and prepare records
        const errors: string[] = [];
        const validRecords: any[] = [];

        records.forEach((record, index) => {
            if (!record.name) {
                errors.push(`Record ${index}: missing name`);
                return;
            }
            if (!record.phone_number) {
                errors.push(`Record ${index}: missing phone_number`);
                return;
            }

            validRecords.push({
                name: record.name.trim(),
                phone_number: record.phone_number.replace(/\s+/g, ''),
                date_of_birth: record.date_of_birth || null,
                address: record.address || null,
                service: record.service || null,
                last_visit_at: record.last_visit_at || new Date().toISOString()
            });
        });

        if (validRecords.length === 0) {
            return res.status(400).json({
                error: 'No valid records',
                details: errors
            });
        }

        // Upsert to marketing_customers (update on phone conflict)
        const { data, error } = await supabase
            .from('marketing_customers')
            .upsert(validRecords, {
                onConflict: 'phone_number',
                ignoreDuplicates: false
            })
            .select();

        if (error) throw error;

        return res.status(200).json({
            success: true,
            imported: data?.length || validRecords.length,
            skipped: records.length - validRecords.length,
            errors: errors.length > 0 ? errors : undefined
        });

    } catch (error: any) {
        console.error('Import error:', error);
        return res.status(500).json({ error: error.message });
    }
}
