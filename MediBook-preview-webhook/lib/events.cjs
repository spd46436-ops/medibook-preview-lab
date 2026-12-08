'use strict';
// Test-mode draft only. Authentication is performed before JSON parsing.
const { createHash } = require('node:crypto');
const { verifyWebhook } = require('./signatures.cjs');
const SUPPORTED_EVENTS = new Set([
  'subscription.authenticated', 'subscription.activated', 'subscription.charged',
  'subscription.completed', 'subscription.updated', 'subscription.pending',
  'subscription.halted', 'subscription.cancelled', 'subscription.paused', 'subscription.resumed',
]);
function parseVerifiedWebhook(raw, signature, secret, expectedAccountId, eventId) {
  if (!/^acc_[A-Za-z0-9]+$/.test(expectedAccountId || '')) throw new Error('INVALID_CONFIGURATION');
  if (!/^[A-Za-z0-9_.:-]{1,200}$/.test(eventId || '')) throw new Error('INVALID_EVENT_ID');
  if (!verifyWebhook(raw, signature, secret)) throw new Error('INVALID_SIGNATURE');
  let body;
  try { body = JSON.parse(raw.toString('utf8')); } catch { throw new Error('INVALID_PAYLOAD'); }
  const subscriptionId = body?.payload?.subscription?.entity?.id;
  const paymentId = body?.payload?.payment?.entity?.id ?? null;
  if (body?.account_id !== expectedAccountId || !SUPPORTED_EVENTS.has(body?.event) ||
      typeof subscriptionId !== 'string' || !/^sub_[A-Za-z0-9]+$/.test(subscriptionId) ||
      !Number.isSafeInteger(body?.created_at) || body.created_at < 0 ||
      (paymentId !== null && (typeof paymentId !== 'string' || !/^pay_[A-Za-z0-9]+$/.test(paymentId)))) {
    throw new Error('INVALID_PAYLOAD');
  }
  return {
    eventId, eventType: body.event, subscriptionId, paymentId,
    providerCreatedAt: body.created_at, bodySha256: createHash('sha256').update(raw).digest('hex'),
  };
}
module.exports = { parseVerifiedWebhook };
