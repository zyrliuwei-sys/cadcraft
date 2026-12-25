import assert from 'node:assert/strict';
import test from 'node:test';

import { hasAdsenseAnchor, isDesktopUserAgent } from '../src/lib/ads';

test('computers are told apart from phones and tablets', () => {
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

test('AdSense anchor pages per device', () => {
  const pages = (desktop: boolean, paths: string[], expected: boolean) => {
    for (const path of paths)
      assert.equal(hasAdsenseAnchor(path, desktop), expected, path);
  };
  const everywhere = ['/', '/tutorials', '/tutorials/', '/blog'];
  pages(true, ['/online', '/online/'], false);
  pages(
    true,
    [...everywhere, '/download', '/tutorials/layers', '/online-cad'],
    true
  );
  pages(
    false,
    [...everywhere, '/online', '/online/', '/blog/dwg-to-dxf'],
    true
  );
  pages(
    false,
    ['/download', '/dwg-viewer', '/blogs', '/tutorials/layers'],
    false
  );
});
