import { createClient } from '@supabase/supabase-js';
import { sendSMS } from '../utils/sms';

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

interface MarketingCustomer {
    id: string;
    name: string;
    phone_number: string;
    date_of_birth: string | null;
    address: string | null;
    service: string | null;
    last_visit_at: string;
}

// Manual SMS campaign endpoint
// POST /api/send-campaign
// Body: { "message": "Your custom message here", "testPhone": "09123456789" }
// Use {name} or {firstName} as placeholders in the message
// If testPhone is provided, only sends to that number (for testing)

export default async function handler(req: any, res: any) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { message, testPhone } = req.body || {};

    if (!message) {
        return res.status(400).json({
            error: 'Message is required',
            example: {
                message: 'Hi {firstName}! Your custom message here.',
                testPhone: '09123456789 (optional - for testing)'
            }
        });
    }

    const results = {
        success: true,
        sent: 0,
        failed: 0,
        total: 0,
        testMode: !!testPhone,
        errors: [] as string[]
    };

    try {
        // Query marketing_customers table
        let query = supabase.from('marketing_customers').select('*');

        // If testPhone provided, only get that customer
        if (testPhone) {
            query = query.eq('phone_number', testPhone);
        }

        const { data: customers, error } = await query;

        if (error) throw error;

        if (!customers || customers.length === 0) {
            return res.status(200).json({
                success: true,
                message: 'No customers found in marketing list',
                summary: results
            });
        }

        results.total = customers.length;
        console.log(`Sending SMS campaign to ${customers.length} customers`);

        for (const customer of customers as MarketingCustomer[]) {
            try {
                const firstName = customer.name.split(' ')[0];
                const personalizedMessage = message
                    .replace(/\{name\}/gi, customer.name)
                    .replace(/\{firstName\}/gi, firstName);

                await sendSMS(customer.phone_number, personalizedMessage);
                results.sent++;
                console.log(`SMS sent to ${customer.phone_number}`);
            } catch (smsError: any) {
                results.failed++;
                results.errors.push(`${customer.phone_number}: ${smsError.message}`);
                console.error(`SMS failed for ${customer.phone_number}:`, smsError);
            }
        }

        results.success = results.failed === 0;

        console.log('Campaign completed:', {
            sent: results.sent,
            failed: results.failed,
            total: results.total
        });

        return res.status(200).json({
            success: results.success,
            message: 'Campaign completed',
            summary: results
        });

    } catch (error: any) {
        console.error('Campaign error:', error);
        return res.status(500).json({ error: error.message });
    }
}
