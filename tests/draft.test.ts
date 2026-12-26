import { afterEach, describe, expect, it, vi } from 'vitest';
import { handler, validateDraftRequest } from '../api/draft.js';
const code = 'demo-private-access-code';
const request = { kind: 'invoice', recipient: 'Customer billing', subject: 'Invoice INV-1055', body: 'Invoice INV-1055 for $4,200 remains ready for review.', accessCode: code };
function harness(body = request, method = 'POST') {
  const req = { method, body }; let status = 0; let response = {};
  const res = { setHeader() {}, status(value) { status = value; return this; }, json(value) { response = value; return this; } };
  return { req, res, result: () => ({ status, response }) };
}
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
describe('protected drafting API', () => {
  it('requires the correct private workspace code', () => {
    expect(validateDraftRequest(request, code)).toBeNull();
    expect(validateDraftRequest({ ...request, accessCode: 'guess-guess-guess' }, code)).toBe('Not authorized.');
    expect(validateDraftRequest(request, undefined)).toBe('Not authorized.');
  });
  it('rejects unknown task types', async () => {
    const { req, res, result } = harness({ ...request, kind: 'diagnosis' });
    await handler(req, res); expect(result().status).toBe(401);
  });
  it('never exposes a public unauthenticated provider endpoint', async () => {
    vi.stubEnv('OPENAI_API_KEY', 'unit-test-secret'); const fetch = vi.fn(); vi.stubGlobal('fetch', fetch);
    const { req, res, result } = harness({ ...request, accessCode: 'incorrect-value' });
    await handler(req, res); expect(result().status).toBe(401); expect(fetch).not.toHaveBeenCalled();
  });
  it('rephrases without changing identifiers or amounts', async () => {
    vi.stubEnv('MARGINDESK_ACCESS_CODE', code); vi.stubEnv('OPENAI_API_KEY', 'unit-test-secret');
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ output_text: JSON.stringify({ body: 'Please review invoice INV-1055 for $4,200.' }) }) })));
    const { req, res, result } = harness(); await handler(req, res);
    expect(result().status).toBe(200); expect(result().response.body).toContain('INV-1055'); expect(result().response.body).toContain('$4,200');
  });
  it('preserves the original if provider loses an invoice amount', async () => {
    vi.stubEnv('MARGINDESK_ACCESS_CODE', code); vi.stubEnv('OPENAI_API_KEY', 'unit-test-secret');
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ output_text: JSON.stringify({ body: 'Please review your invoice.' }) }) })));
    const { req, res, result } = harness(); await handler(req, res);
    expect(result().status).toBe(502); expect(result().response.error).toContain('original draft preserved');
  });
  it('does not claim live AI when no provider key is configured', async () => {
    vi.stubEnv('MARGINDESK_ACCESS_CODE', code); const { req, res, result } = harness();
    await handler(req, res); expect(result().status).toBe(503); expect(result().response.error).toContain('not configured');
  });
  it.each([
    { original: 'Invoice INV-1055 for $4,200 on December 26, 2026.', revised: 'Invoice INV-1999 for $4,200 on December 26, 2026.' },
    { original: 'Invoice INV-1055 for $4,200 on December 26, 2026.', revised: 'Invoice INV-1055 for $4,199 on December 26, 2026.' },
    { original: 'Invoice INV-1055 for $4,200 on December 26, 2026.', revised: 'Invoice INV-1055 for $4,200 on December 27, 2026.' },
    { original: 'JOB-2378 requires 2 hours on site.', revised: 'JOB-2378 requires 3 hours on site.' },
  ])('rejects an AI-altered fact instead of applying its wording', async ({ original, revised }) => {
    vi.stubEnv('MARGINDESK_ACCESS_CODE', code); vi.stubEnv('OPENAI_API_KEY', 'unit-test-secret');
    const fetch = vi.fn(async () => ({ ok: true, json: async () => ({ output_text: JSON.stringify({ body: revised }) }) })); vi.stubGlobal('fetch', fetch);
    const { req, res, result } = harness({ ...request, body: original });
    await handler(req, res);
    expect(result().status).toBe(502); expect(result().response.error).toContain('original draft preserved'); expect(fetch).toHaveBeenCalledTimes(1);
  });
  it('keeps agreement drafts explicitly internal even when AI suggests removing the label', async () => {
    vi.stubEnv('MARGINDESK_ACCESS_CODE', code); vi.stubEnv('OPENAI_API_KEY', 'unit-test-secret');
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ output_text: JSON.stringify({ body: 'AGR-103 price proposal.' }) }) })));
    const { req, res, result } = harness({ ...request, kind: 'agreement', body: 'Internal proposal only — not a customer notice.\nAGR-103 price proposal.' });
    await handler(req, res); expect(result().status).toBe(502); expect(result().response.error).toContain('Internal review status changed');
  });
});
