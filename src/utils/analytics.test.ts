import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  aggregateAnalytics,
  buildCsv,
  classifyTrafficSource,
  escapeCsvCell,
  parseUserAgent,
} from './analytics.ts';
import type {
  CustomerEnquiry,
  ReferralResponseRecord,
  VisitorEventRecord,
} from '../types/fixbyte.ts';

describe('Visitor Analytics Pure Utilities', () => {
  it('parses mobile, tablet, and desktop user agents cleanly', () => {
    const mobile = parseUserAgent(
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126.0.0.0 Mobile Safari/537.36',
    );
    assert.equal(mobile.device, 'Mobile');
    assert.equal(mobile.os, 'Android');
    assert.equal(mobile.browser, 'Chrome');

    const tablet = parseUserAgent(
      'Mozilla/5.0 (iPad; CPU OS 17_2 like Mac OS X) AppleWebKit/605.1.15 Version/17.2 Safari/604.1',
    );
    assert.equal(tablet.device, 'Tablet');
    assert.equal(tablet.os, 'iOS');
    assert.equal(tablet.browser, 'Safari');

    const desktop = parseUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0',
    );
    assert.equal(desktop.device, 'Desktop');
    assert.equal(desktop.os, 'Windows');
    assert.equal(desktop.browser, 'Edge');
  });

  it('classifies traffic sources from referrers and UTM tags', () => {
    assert.equal(classifyTrafficSource('https://www.google.com/search?q=fixbyte'), 'Google Search');
    assert.equal(classifyTrafficSource('https://www.justdial.com/Bikaner/Fixbyte'), 'Justdial');
    assert.equal(classifyTrafficSource('https://l.instagram.com/?u=test'), 'Instagram');
    assert.equal(classifyTrafficSource('', 'whatsapp'), 'WhatsApp');
    assert.equal(classifyTrafficSource(''), 'Direct');
  });

  it('prevents duplicate unique visitor inflation on page refresh and computes exact metrics', () => {
    const now = Date.parse('2026-12-13T12:00:00.000Z');
    const visits: VisitorEventRecord[] = [
      {
        id: 'v1',
        visitorId: 'vis-a',
        sessionId: 'sess-a1',
        path: '/',
        landingPage: '/',
        referrer: 'https://www.google.com',
        trafficSource: 'Google Search',
        device: 'Mobile',
        browser: 'Chrome',
        os: 'Android',
        location: 'Bikaner, India',
        createdAt: '2026-12-13T11:58:00.000Z',
      },
      // Same visitor refreshes or visits /demos in same session -> pageViews increases, uniqueVisitors stays 1!
      {
        id: 'v2',
        visitorId: 'vis-a',
        sessionId: 'sess-a1',
        path: '/demos',
        landingPage: '/',
        referrer: 'https://www.google.com',
        trafficSource: 'Google Search',
        device: 'Mobile',
        browser: 'Chrome',
        os: 'Android',
        location: 'Bikaner, India',
        createdAt: '2026-12-13T11:59:00.000Z',
      },
      {
        id: 'v3',
        visitorId: 'vis-b',
        sessionId: 'sess-b1',
        path: '/',
        landingPage: '/',
        referrer: '',
        trafficSource: 'Direct',
        device: 'Desktop',
        browser: 'Firefox',
        os: 'Windows',
        location: 'Jaipur, India',
        createdAt: '2026-12-12T08:00:00.000Z',
      },
    ];

    const referrals: ReferralResponseRecord[] = [
      { id: 'r1', visitorId: 'vis-a', source: 'Google Search', createdAt: '2026-12-13T11:59:00.000Z' },
      { id: 'r2', visitorId: 'vis-b', source: 'WhatsApp', createdAt: '2026-12-12T08:05:00.000Z' },
    ];

    const enquiries: CustomerEnquiry[] = [
      {
        id: 'enq1',
        customerName: 'Ramesh Soni',
        phone: '9829011223',
        email: 'ramesh@example.com',
        serviceRequested: 'CRM Software',
        message: 'Need CRM for our Bikaner office.',
        status: 'NEW',
        createdAt: '2026-12-13T11:59:30.000Z',
        updatedAt: '2026-12-13T11:59:30.000Z',
      },
    ];

    const summary = aggregateAnalytics({
      visits,
      activeHeartbeats: {
        'sess-a1': { lastSeenAt: now - 30_000, visitorId: 'vis-a', path: '/demos' },
      },
      referrals,
      enquiries,
      registeredCustomersCount: 4,
      range: 'daily',
      nowMs: now,
    });

    assert.equal(summary.totals.totalPageViews, 3);
    assert.equal(summary.totals.totalVisitors, 2);
    assert.equal(summary.totals.uniqueVisitors, 2);
    assert.equal(summary.totals.todayVisitors, 1);
    assert.equal(summary.totals.liveActiveVisitors, 1);
    assert.equal(summary.totals.totalEnquiries, 1);
    assert.equal(summary.totals.newCustomers, 4);
    assert.equal(summary.totals.conversionRate, 50);

    const googleRef = summary.referralSources.find((r) => r.label === 'Google Search');
    assert.equal(googleRef?.count, 1);
    assert.equal(googleRef?.percentage, 50);

    // Session-level device stats should not double-count vis-a's 2 page views
    assert.equal(summary.devices.length, 2);
    assert.equal(summary.devices[0].percentage, 50);
  });

  it('neutralizes CSV formula injection and properly quotes commas/newlines', () => {
    assert.equal(escapeCsvCell('=CMD("calc")'), `"'=CMD(""calc"")"` );
    assert.equal(escapeCsvCell('+1234'), "'+1234");
    assert.equal(escapeCsvCell('Normal, Text'), '"Normal, Text"');

    const csv = buildCsv(['Name', 'Note'], [['Ravi', '=SUM(A1:A2)']]);
    assert.equal(csv, "Name,Note\r\nRavi,'=SUM(A1:A2)");
  });
});
