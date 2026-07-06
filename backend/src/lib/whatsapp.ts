const META_ACCESS_TOKEN = process.env.META_ACCESS_TOKEN || '';
const META_PHONE_NUMBER_ID = process.env.META_PHONE_NUMBER_ID || '';
const GRAPH_API_VERSION = 'v19.0';

export async function sendWhatsAppMessage(to: string, body: string): Promise<void> {
  // Strip any "whatsapp:" prefix if present
  const toNumber = to.replace('whatsapp:', '');

  if (!META_ACCESS_TOKEN || !META_PHONE_NUMBER_ID) {
    // Dev mode: just log to console
    console.log(`[META DEV] To: ${toNumber}`);
    console.log(`[META DEV] Message: ${body}`);
    return;
  }

  const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${META_PHONE_NUMBER_ID}/messages`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${META_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: toNumber,
      type: 'text',
      text: { body },
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    console.error('[Meta WhatsApp] Send failed:', err);
  }
}

export function isWhatsAppConfigured(): boolean {
  return !!(META_ACCESS_TOKEN && META_PHONE_NUMBER_ID);
}
