import {createClient} from '@supabase/supabase-js';
import formidable from 'formidable';
import { sendSMS, createWelcomeMessage, formatPhoneNumber } from '../utils/sms';


const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export default async function handler (req: any, res: any) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' })
    }

    try {
        const form = formidable({});

        form.parse(req, async (err, fields) => {
            if (err) {
                console.error('Parse error:', err);
                return res.status(500).json({ error: 'Failed to parse' });
            }

            console.log('Received fields:', fields);

            const rawRequestString = fields.rawRequest?.[0];
            const rawRequest = JSON.parse(rawRequestString);

            console.log('Parsed rawRequest:', rawRequest);

            const fullName = rawRequest.q4_full_name;  // was: full_name
            const name = `${fullName.first} ${fullName.last}`;

            const dateOfBirthObj = rawRequest.q9_date_of;  // was: date_of
            const dateOfBirth = `${dateOfBirthObj.month}${dateOfBirthObj.day}${dateOfBirthObj.year}`;

            const phoneObj = rawRequest.q8_phone_number;  // was: phone_number
            const phoneNumber = phoneObj.full.replace(/\s+/g, '');

            const address = rawRequest.q17_address || '';  // was: address
            const service = rawRequest.q10_service || '';  // was: service
            const otherService = rawRequest.q11_other_service || '';  // was: other_service

            const submittedAt = new Date().toISOString();

            const customerData = {
                name: name,
                date_of_birth: dateOfBirth,
                phone_number: phoneNumber,
                address: address,
                service: service,
                other_service: otherService,
                submitted_at: submittedAt,
            };

            console.log('Data to insert:', customerData);

            const { data, error } = await supabase
                .from('customer_data')
                .insert([customerData])
                .select();

            if (error) throw error;

            console.log('Successfully stored:', data);

            const welcomeMessage = createWelcomeMessage(fullName.first, service);

            try {
                await sendSMS(phoneNumber, welcomeMessage)
                console.log('SMS sent successfully to:', phoneNumber);

            } catch (smsError) {
                console.error('SMS sending error:', smsError);
            }

            return res.status(200).json({
                success: true,
                message: 'Customer data stored successfully',
                data: data,
            });
        });

    } catch (error : any) {
        console.log('Error:',error)
        return res.status(500).json({ error: error.message })
    }
}