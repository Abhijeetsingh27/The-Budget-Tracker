import twilio from 'twilio';

const accountSid = process.env.TWILIO_ACCOUNT_SID || '';
const authToken = process.env.TWILIO_AUTH_TOKEN || '';
const fromNumber = process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886';

let client: ReturnType<typeof twilio> | null = null;

if (accountSid && authToken) {
  client = twilio(accountSid, authToken);
}

export async function sendWhatsAppMessage(to: string, body: string): Promise<void> {
  if (!client) {
    // Dev mode: log to console instead
    console.log(`[TWILIO DEV] To: ${to}`);
    console.log(`[TWILIO DEV] Message: ${body}`);
    return;
  }

  try {
    await client.messages.create({
      from: fromNumber,
      to: `whatsapp:${to}`,
      body,
    });
  } catch (err) {
    console.error('[Twilio] Failed to send message:', err);
  }
}

export const isTwilioConfigured = (): boolean => {
  return !!(accountSid && authToken);
};
