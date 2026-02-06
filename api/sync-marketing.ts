import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

interface CustomerData {
    id: string;
    name: string;
    phone_number: string;
    date_of_birth: string | null;
    address: string | null;
    service: string | null;
    submitted_at: string;
}

interface MarketingCustomer {
    name: string;
    phone_number: string;
    date_of_birth: string | null;
    address: string | null;
    service: string | null;
    last_visit_at: string;
}

export default async function handler(req: any, res: any) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        // Fetch all records from customer_data
        const { data: rawCustomers, error: fetchError } = await supabase
            .from('customer_data')
            .select('*')
            .order('submitted_at', { ascending: false });

        if (fetchError) throw fetchError;

        if (!rawCustomers || rawCustomers.length === 0) {
            return res.status(200).json({
                success: true,
                message: 'No customers to sync',
                summary: { total: 0, synced: 0, skipped: 0 }
            });
        }

        // Group by phone number, keeping the most recent submission
        const customersByPhone = new Map<string, CustomerData>();

        for (const customer of rawCustomers) {
            const phone = customer.phone_number;
            if (!phone) continue;

            // Since we ordered by submitted_at DESC, the first occurrence is the most recent
            if (!customersByPhone.has(phone)) {
                customersByPhone.set(phone, customer);
            }
        }

        // Prepare upsert data for marketing_customers
        const marketingCustomers: MarketingCustomer[] = [];

        for (const customer of customersByPhone.values()) {
            marketingCustomers.push({
                name: customer.name,
                phone_number: customer.phone_number,
                date_of_birth: customer.date_of_birth || null,
                address: customer.address || null,
                service: customer.service || null,
                last_visit_at: customer.submitted_at
            });
        }

        // Upsert into marketing_customers (on conflict with phone_number)
        const { data: upsertedData, error: upsertError } = await supabase
            .from('marketing_customers')
            .upsert(marketingCustomers, {
                onConflict: 'phone_number',
                ignoreDuplicates: false
            })
            .select();

        if (upsertError) throw upsertError;

        const summary = {
            total_raw_records: rawCustomers.length,
            unique_customers: customersByPhone.size,
            synced_to_marketing: upsertedData?.length || marketingCustomers.length
        };

        console.log('Marketing sync completed:', summary);

        return res.status(200).json({
            success: true,
            message: 'Marketing customers synced successfully',
            summary
        });

    } catch (error: any) {
        console.error('Sync error:', error);
        return res.status(500).json({ error: error.message });
    }
}
