'use strict';
// Server-side proof-of-concept helpers. Not wired to any public endpoint.
const { createHmac, timingSafeEqual } = require('node:crypto');

function secureHexEqual(expected, received) {
  if (typeof received !== 'string' || !/^[a-fA-F0-9]{64}$/.test(received)) return false;
  return timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(received, 'hex'));
}

function verifyWebhook(rawBody, received, secret) {
  if (!Buffer.isBuffer(rawBody) || typeof secret !== 'string' || !secret) return false;
  const digest = createHmac('sha256', secret).update(rawBody).digest('hex');
  return secureHexEqual(digest, received);
}

function verifyCheckout(paymentId, storedSubscriptionId, received, secret) {
  if (typeof secret !== 'string' || !secret || typeof paymentId !== 'string' ||
      typeof storedSubscriptionId !== 'string' ||
      !/^pay_[A-Za-z0-9]+$/.test(paymentId) || !/^sub_[A-Za-z0-9]+$/.test(storedSubscriptionId)) return false;
  const digest = createHmac('sha256', secret).update(`${paymentId}|${storedSubscriptionId}`).digest('hex');
  return secureHexEqual(digest, received);
}
module.exports = { verifyWebhook, verifyCheckout };
