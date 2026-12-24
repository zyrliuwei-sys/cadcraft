import assert from 'node:assert/strict';
import test from 'node:test';

import { isDesktopUserAgent, NO_ADSENSE_ANCHOR_PATH } from '../src/lib/ads';

test('only computers get the AdSense bottom anchor', () => {
  const desktop = [
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
  ];
  const mobile = [
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
    'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
    '',
    null,
    undefined,
  ];
  for (const ua of desktop) assert.equal(isDesktopUserAgent(ua), true, ua);
  for (const ua of mobile)
    assert.equal(isDesktopUserAgent(ua), false, String(ua));
});

test('no AdSense anchor on the editor or where Ad Manager shows its own', () => {
  for (const path of ['/', '/online', '/online/', '/tutorials', '/tutorials/'])
    assert.ok(NO_ADSENSE_ANCHOR_PATH.test(path), path);
  for (const path of ['/download', '/blog', '/tutorials/layers', '/online-cad'])
    assert.ok(!NO_ADSENSE_ANCHOR_PATH.test(path), path);
});
