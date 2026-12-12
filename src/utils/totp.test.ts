import test from 'node:test';
import assert from 'node:assert/strict';
import {
  base32Decode,
  base32Encode,
  buildGoogleAuthenticatorUri,
  generateBase32Secret,
  generateTotpCode,
  verifyTotpCode,
} from './totp.ts';

test('Base32 encode/decode round-trips cleanly', () => {
  const sample = Buffer.from('FIXBYTE-INDIA-2FA-TEST', 'utf8');
  const encoded = base32Encode(sample);
  const decoded = base32Decode(encoded);
  assert.deepEqual(decoded, sample);
});

test('RFC 6238 TOTP generates 6-digit code and verifies within ±1 step window', () => {
  const secret = generateBase32Secret(20);
  assert.ok(secret.length >= 32);

  const nowMs = 1_750_000_000_000;
  const code = generateTotpCode(secret, nowMs);
  assert.match(code, /^\d{6}$/);

  const exact = verifyTotpCode(secret, code, nowMs);
  assert.equal(exact.valid, true);
  assert.equal(typeof exact.matchedStep, 'number');

  const drifted = verifyTotpCode(secret, code, nowMs + 30_000);
  assert.equal(drifted.valid, true);

  const expired = verifyTotpCode(secret, code, nowMs + 120_000);
  assert.equal(expired.valid, false);

  const wrong = verifyTotpCode(secret, code === '000000' ? '111111' : '000000', nowMs);
  assert.equal(wrong.valid, false);
});

test('Google Authenticator otpauth URI encodes FIXBYTE INDIA and hiddenvirus3002@gmail.com', () => {
  const secret = 'JBSWY3DPEHPK3PXP';
  const uri = buildGoogleAuthenticatorUri({
    secretBase32: secret,
    email: 'hiddenvirus3002@gmail.com',
    issuer: 'FIXBYTE INDIA',
  });
  assert.ok(uri.startsWith('otpauth://totp/FIXBYTE%20INDIA:hiddenvirus3002%40gmail.com?'));
  assert.ok(uri.includes('secret=JBSWY3DPEHPK3PXP'));
  assert.ok(uri.includes('issuer=FIXBYTE%20INDIA'));
});
