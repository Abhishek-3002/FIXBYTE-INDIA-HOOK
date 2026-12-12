import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_FAQS, DEFAULT_PRICING_CONFIG } from '../data/catalog.ts';
import { DEFAULT_WEBSITE_PACKAGES } from '../data/websitePackages.ts';
import { DEMO_ORDERS } from '../data/demoData.ts';
import { buildVerifiedKnowledgeAnswer } from './mayaKnowledge.ts';

test('Maya verified knowledge desk calculates 8-function Android estimate accurately', () => {
  const ans = buildVerifiedKnowledgeAnswer({
    question: 'How much does an Android app with 8 standard functions cost?',
    pricingConfig: DEFAULT_PRICING_CONFIG,
    websitePackages: DEFAULT_WEBSITE_PACKAGES,
    customerOrders: DEMO_ORDERS,
    faqs: DEFAULT_FAQS,
  });
  assert.ok(ans.body.includes('₹4,000'));
  assert.ok(ans.body.includes('₹5,500'));
});

test('Maya verified knowledge desk answers Website packages and live order status', () => {
  const webAns = buildVerifiedKnowledgeAnswer({
    question: 'What are your website development packages starting from 1499?',
    pricingConfig: DEFAULT_PRICING_CONFIG,
    websitePackages: DEFAULT_WEBSITE_PACKAGES,
    customerOrders: DEMO_ORDERS,
    faqs: DEFAULT_FAQS,
  });
  assert.ok(webAns.body.includes('₹1,499'));
  assert.ok(webAns.body.includes('₹2,999'));
  assert.ok(webAns.body.includes('₹5,999'));
  assert.ok(webAns.body.includes('₹9,999'));

  const orderAns = buildVerifiedKnowledgeAnswer({
    question: 'What is the current status of my order?',
    pricingConfig: DEFAULT_PRICING_CONFIG,
    websitePackages: DEFAULT_WEBSITE_PACKAGES,
    customerOrders: DEMO_ORDERS,
    faqs: DEFAULT_FAQS,
  });
  assert.ok(orderAns.body.includes(DEMO_ORDERS[0]!.orderCode));
});
