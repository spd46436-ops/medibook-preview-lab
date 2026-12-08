import { parseVerifiedWebhook } from '../../lib/events.cjs';
const SITE_NAME = 'celebrated-lollipop-6eb013';
const DB = 'https://ygtztrismjgmclszjgfq.supabase.co';
const MAX_BODY = 256 * 1024;
const response = (status, message) => Response.json({ message }, { status, headers: { 'Cache-Control': 'no-store' } });
async function readBody(req) {
  const length = req.headers.get('content-length');
  if (length && (!/^\d+$/.test(length) || Number(length) > MAX_BODY)) return null;
  if (!req.body) return Buffer.alloc(0);
  const reader = req.body.getReader(), chunks = []; let n = 0;
  try { while (true) { const {done, value} = await reader.read(); if (done) break; n += value.byteLength; if (n > MAX_BODY) { await reader.cancel(); return null; } chunks.push(value); } }
  finally { reader.releaseLock(); }
  return Buffer.concat(chunks);
}
export function createHandler(env = process.env, fetcher = fetch) {
 return async (request, context) => {
  // Use platform context, not a client-supplied Origin. Fail closed on production or other site.
  if (context?.site?.name !== SITE_NAME || context?.deploy?.context !== 'deploy-preview' || context?.deploy?.published !== false) return response(503, 'Preview only.');
  if (request.method !== 'POST') return response(405, 'POST required.');
  const key = env.MEDIBOOK_PREVIEW_TEST_KEY_ID || '', secret = env.MEDIBOOK_PREVIEW_WEBHOOK_SECRET || '';
  const account = env.MEDIBOOK_PREVIEW_ACCOUNT_ID || '', service = env.MEDIBOOK_PREVIEW_SUPABASE_SERVICE_KEY || '';
  if (env.MEDIBOOK_PREVIEW_WEBHOOK_ENABLED !== 'true' || !/^rzp_test_[A-Za-z0-9]+$/.test(key) || secret.length < 32 || !/^acc_[A-Za-z0-9]+$/.test(account) || !service) return response(503, 'Preview configuration incomplete.');
  const body = await readBody(request); if (!body) return response(413, 'Request too large.');
  let event;
  try { event = parseVerifiedWebhook(body, request.headers.get('x-razorpay-signature'), secret, account, request.headers.get('x-razorpay-event-id') || ''); }
  catch (e) { return response(e instanceof Error && e.message === 'INVALID_SIGNATURE' ? 401 : 400, 'Event rejected.'); }
  const payload = { p_event_id: event.eventId, p_body_sha256: event.bodySha256, p_subscription_id: event.subscriptionId, p_event_type: event.eventType, p_provider_created_at: event.providerCreatedAt, p_payment_id: event.paymentId };
  try {
    const r = await fetcher(DB + '/rest/v1/rpc/razorpay_test_queue_delivery', { method:'POST', headers:{apikey:service,Authorization:`Bearer ${service}`,'Content-Type':'application/json'}, body:JSON.stringify(payload), redirect:'error', signal:AbortSignal.timeout(4000) });
    if (!r.ok) return response(503, 'Event not queued.');
    const result = await r.json();
    if (result !== 'queued' && result !== 'duplicate') return response(503, 'Event not queued.');
    return response(200, 'Event accepted for investigation.');
  } catch { return response(503, 'Event not queued.'); }
 };
}
export default createHandler();
export const config = { path: '/api/preview-webhook' };
