const ITEXMO_EMAIL = process.env.ITEXMO_EMAIL!;
const ITEXMO_PASSWORD = process.env.ITEXMO_PASSWORD!;
const ITEXMO_APICODE = process.env.ITEXMO_APICODE!;

interface SMSResponse {
    DateTime: string;
    Error: boolean;
    TotalSMS: number;
    Accepted: number;
    TotalCreditUsed: number;
    Failed: number;
    DeliveryReportStatus: string;
    ReferenceId: string;
    Message?: string;
}

export async function sendSMS(
    phoneNumber: string,
    message: string
): Promise<SMSResponse> {
    try {
        console.log('Attempting to send SMS to:', phoneNumber);

        const response = await fetch('https://api.itexmo.com/api/broadcast', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                Email: ITEXMO_EMAIL,
                Password: ITEXMO_PASSWORD,
                Recipients: [phoneNumber],
                Message: message,
                ApiCode: ITEXMO_APICODE,
            }),
        });

        const result: SMSResponse = await response.json();

        if (!response.ok || result.Error) {
            console.error('SMS API error:', result);
            throw new Error(result.Message || 'SMS sending failed');
        }

        console.log('SMS sent successfully:', {
            referenceId: result.ReferenceId,
            accepted: result.Accepted,
            creditsUsed: result.TotalCreditUsed
        });

        return result;
    } catch (error) {
        console.error('SMS sending error:', error);
        throw error;
    }
}

export function createWelcomeMessage(firstName: string, service: string): string {
    return `Hi ${firstName}! Thank you for submitting your information. We've received your request for ${service}. We'll be in touch soon!`;
}
export function formatPhoneNumber(phone: string): string {
    return phone.replace(/\s+/g, '').replace(/\D/g, '');
}
export function validatePhoneNumber(phone: string): boolean {
    const cleaned = formatPhoneNumber(phone);
    return cleaned.startsWith('09') && cleaned.length === 11;
}