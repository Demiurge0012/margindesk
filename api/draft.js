import { createHash, timingSafeEqual } from 'node:crypto';

const KINDS = new Set(['po', 'invoice', 'reminder', 'estimate', 'agreement']);
function sameSecret(given, configured) {
  if (typeof given !== 'string' || typeof configured !== 'string' || configured.length < 12) return false;
  const a = createHash('sha256').update(given).digest(); const b = createHash('sha256').update(configured).digest();
  return timingSafeEqual(a, b);
}
export function validateDraftRequest(body, configuredCode) {
  if (!body || typeof body !== 'object') return 'Invalid JSON request.';
  if (!sameSecret(body.accessCode, configuredCode)) return 'Not authorized.';
  if (!KINDS.has(body.kind)) return 'Unsupported draft kind.';
  if (typeof body.subject !== 'string' || body.subject.length < 1 || body.subject.length > 300) return 'Invalid subject.';
  if (typeof body.body !== 'string' || body.body.trim().length < 10 || body.body.length > 12000) return 'Draft body must contain 10 to 12,000 characters.';
  if (typeof body.recipient !== 'string' || body.recipient.length > 300) return 'Invalid recipient.';
  return null;
}
export async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Method not allowed.' }); }
  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch { return res.status(400).json({ error: 'Invalid JSON request.' }); }
  const validationError = validateDraftRequest(body, process.env.MARGINDESK_ACCESS_CODE);
  if (validationError) return res.status(401).json({ error: validationError });
  if (!process.env.OPENAI_API_KEY) return res.status(503).json({ error: 'Live AI assistance is not configured on this deployment. Template drafting remains available.' });
  let timeout;
  try {
    const controller = new AbortController(); timeout = setTimeout(() => controller.abort(), 30000);
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST', signal: controller.signal,
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4.1-mini', store: false,
        instructions: 'You improve the clarity of a draft prepared inside an HVAC/R shop management system. Preserve every identifier, date, amount, and named entity exactly. Do not add job details, customer claims, threats, discounts, commitments, attachments, payment claims, scheduled appointments, or contractual terms. INTERNAL REVIEW drafts must remain explicitly internal. Do not execute actions. AI improves wording only. Return only the revised body.',
        input: [{ role: 'user', content: `Draft type: ${body.kind}\nRecipient: ${body.recipient}\nSubject: ${body.subject}\nDraft body:\n${body.body}` }],
        text: { format: { type: 'json_schema', name: 'reviewed_draft', strict: true, schema: { type: 'object', properties: { body: { type: 'string', description: 'Improved body, at most 1500 characters' } }, required: ['body'], additionalProperties: false } } },
      }),
    });
    const responseBody = await response.json();
    if (!response.ok) throw new Error(responseBody.error?.message || 'Provider request failed.');
    const output = JSON.parse(responseBody.output_text);
    const revised = output.body.trim();
    if (!revised || revised.length > 1500) throw new Error('Provider returned an unsafe draft length.');
    for (const token of body.body.match(/(?:INV|EST|PO|JOB|AGR|REQ)-\d+/g) || []) if (!revised.includes(token)) throw new Error('An identifier was dropped; original draft preserved.');
    for (const amount of body.body.match(/\$[\d,]+(?:\.\d{2})?/g) || []) if (!revised.includes(amount)) throw new Error('An amount changed; original draft preserved.');
    return res.status(200).json({ body: revised, reviewedByHuman: false });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Drafting failed';
    return res.status(502).json({ error: `AI wording was not applied. ${message}`.slice(0, 400) });
  } finally { clearTimeout(timeout); }
}
export default handler;
