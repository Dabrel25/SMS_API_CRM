require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const ITEXMO_EMAIL = process.env.ITEXMO_EMAIL;
const ITEXMO_PASSWORD = process.env.ITEXMO_PASSWORD;
const ITEXMO_APICODE = process.env.ITEXMO_APICODE;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const message = `Dreaming of smooth, shiny & frizz-free hair for a great start to your everyday?

Get a Keratin Hair Smoothing Treatment for only p4999 (from p10k average price) for ANY hair length. Our p990 Hair & Scalp Treatment w/ FREE haircut deal is also ongoing.

Visit us NOW at David's Salon - South Triangle Timog!
Add: Sgt. Esguerra cor Eugenio Lopez Drive South Triangle QC 0961-7984791

Promo period is Feb 1 to 28, 2026.`;

const BATCH_SIZE = 20;

async function main() {
    // Get batch number from command line (default to 1)
    const batchNum = parseInt(process.argv[2]) || 1;

    console.log(`\nFetching customers from marketing_customers...`);

    const { data: customers, error } = await supabase
        .from('marketing_customers')
        .select('name, phone_number')
        .order('id');

    if (error) {
        console.error('Error fetching customers:', error);
        return;
    }

    console.log(`Total customers: ${customers.length}`);

    // Calculate total batches
    const totalBatches = Math.ceil(customers.length / BATCH_SIZE);
    console.log(`Total batches: ${totalBatches}`);

    if (batchNum > totalBatches) {
        console.log(`\nBatch ${batchNum} does not exist. Max batch is ${totalBatches}.`);
        return;
    }

    // Get the specific batch
    const startIndex = (batchNum - 1) * BATCH_SIZE;
    const endIndex = Math.min(startIndex + BATCH_SIZE, customers.length);
    const batch = customers.slice(startIndex, endIndex);

    console.log(`\n========== BATCH ${batchNum} of ${totalBatches} ==========`);
    console.log(`Sending to ${batch.length} recipients (customers ${startIndex + 1} to ${endIndex}):\n`);

    // Show who will receive
    batch.forEach((c, i) => {
        console.log(`  ${startIndex + i + 1}. ${c.name} - ${c.phone_number}`);
    });

    const phoneNumbers = batch.map(c => c.phone_number);

    console.log(`\nSending...`);

    const response = await fetch('https://api.itexmo.com/api/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            Email: ITEXMO_EMAIL,
            Password: ITEXMO_PASSWORD,
            Recipients: phoneNumbers,
            Message: message,
            ApiCode: ITEXMO_APICODE,
        }),
    });

    const result = await response.json();

    console.log(`\n--- RESULT ---`);
    console.log(JSON.stringify(result, null, 2));

    if (!result.Error) {
        console.log(`\n✓ Batch ${batchNum} complete! Sent: ${result.Accepted}, Failed: ${result.Failed}, Credits: ${result.TotalCreditUsed}`);
        console.log(`\nNext batch: node send-campaign.js ${batchNum + 1}`);
    } else {
        console.log(`\n✗ Batch ${batchNum} failed: ${result.Message}`);
    }
}

main().catch(console.error);
