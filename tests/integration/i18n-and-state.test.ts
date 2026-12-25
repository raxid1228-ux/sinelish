import test from 'node:test';
import assert from 'node:assert/strict';
import { TRANSLATIONS } from '../../src/i18n/translations';
import { sanitizeLogMessage } from '../../src/utils/localLogger';
import { DEFAULT_STUDIO_SETTINGS, STUDIO_GRADIENTS } from '../../src/types/studio';

test('TC-I01: Uyghur and English translation dictionaries have 100% key parity and non-empty strings', () => {
  const ugKeys = Object.keys(TRANSLATIONS.ug).sort();
  const enKeys = Object.keys(TRANSLATIONS.en).sort();

  assert.deepEqual(ugKeys, enKeys, 'Translation key mismatch between Uyghur and English');

  for (const key of ugKeys) {
    const k = key as keyof typeof TRANSLATIONS.ug;
    assert.ok(
      typeof TRANSLATIONS.ug[k] === 'string' && TRANSLATIONS.ug[k].trim().length > 0,
      `Empty Uyghur translation for key: ${key}`
    );
    assert.ok(
      typeof TRANSLATIONS.en[k] === 'string' && TRANSLATIONS.en[k].trim().length > 0,
      `Empty English translation for key: ${key}`
    );
  }
});

test('TC-I01b: Default language is Uyghur RTL and 6 studio gradients are available', () => {
  assert.equal(DEFAULT_STUDIO_SETTINGS.language, 'ug');
  assert.equal(DEFAULT_STUDIO_SETTINGS.theme, 'dark');
  assert.equal(STUDIO_GRADIENTS.length, 6);
  for (const g of STUDIO_GRADIENTS) {
    assert.ok(g.labelUg.length > 0 && g.labelEn.length > 0);
    assert.equal(g.stops.length, 3);
  }
});

test('TC-I02: Local logger redacts URLs, emails, paths, and long tokens', () => {
  const raw =
    'Error for user@example.com at https://secret.example.org/api with /home/user/private/key.txt token ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890';
  const clean = sanitizeLogMessage(raw);
  assert.ok(!clean.includes('user@example.com'));
  assert.ok(!clean.includes('https://secret.example.org'));
  assert.ok(!clean.includes('/home/user/private/key.txt'));
  assert.ok(!clean.includes('ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890'));
  assert.ok(clean.includes('[redacted-email]'));
  assert.ok(clean.includes('[redacted-url]'));
});
