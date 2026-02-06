import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

interface ImportCustomer {
    name: string;
    phone_number: string;
    date_of_birth?: string | null;
    address?: string | null;
    service?: string | null;
    other_service?: string | null;
    submitted_at?: string | null;
}

export default async function handler(req: any, res: any) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const customers: ImportCustomer[] = req.body;

        if (!Array.isArray(customers)) {
            return res.status(400).json({
                error: 'Request body must be a JSON array of customer records'
            });
        }

        if (customers.length === 0) {
            return res.status(400).json({
                error: 'No customers provided'
            });
        }

        // Validate required fields
        const errors: string[] = [];
        customers.forEach((customer, index) => {
            if (!customer.name) {
                errors.push(`Record ${index}: missing required field 'name'`);
            }
            if (!customer.phone_number) {
                errors.push(`Record ${index}: missing required field 'phone_number'`);
            }
        });

        if (errors.length > 0) {
            return res.status(400).json({
                error: 'Validation failed',
                details: errors
            });
        }

        // Prepare records for insertion
        const records = customers.map(customer => ({
            name: customer.name,
            phone_number: customer.phone_number,
            date_of_birth: customer.date_of_birth || null,
            address: customer.address || null,
            service: customer.service || null,
            other_service: customer.other_service || null,
            submitted_at: customer.submitted_at || new Date().toISOString()
        }));

        // Insert into customer_data (raw table)
        const { data, error } = await supabase
            .from('customer_data')
            .insert(records)
            .select();

        if (error) throw error;

        const summary = {
            imported: data?.length || records.length,
            total_submitted: customers.length
        };

        console.log('Import completed:', summary);

        return res.status(200).json({
            success: true,
            message: 'Customers imported successfully',
            summary,
            data
        });

    } catch (error: any) {
        console.error('Import error:', error);
        return res.status(500).json({ error: error.message });
    }
}
