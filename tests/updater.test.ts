import { afterEach, expect, test } from 'bun:test';
import { checkForAppUpdates } from '../lib/updater';

const originalFetch = globalThis.fetch;
const originalNavigator = globalThis.navigator;

function mockAndroidRelease(assetNames: string[]) {
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { userAgent: 'Mozilla/5.0 (Linux; Android 10; K)' },
  });
  globalThis.fetch = (async () =>
    Response.json({
      tag_name: 'v999.0.0',
      name: 'v999.0.0',
      body: '',
      published_at: '',
      assets: assetNames.map((name) => ({ name, browser_download_url: `https://github.com/${name}`, size: 1 })),
    })) as unknown as typeof fetch;
}

afterEach(() => {
  globalThis.fetch = originalFetch;
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: originalNavigator });
});

test('Android gets the universal APK, not the arm64 one', async () => {
  mockAndroidRelease(['latest.json', 'App_999.0.0_arm64.apk', 'App_999.0.0_universal.apk']);
  const info = await checkForAppUpdates();
  expect(info?.available).toBe(true);
  expect(info?.assetName).toBe('App_999.0.0_universal.apk');
});

test('no update is offered while the APK is not uploaded', async () => {
  mockAndroidRelease(['latest.json', 'App_999.0.0_x64-setup.exe']);
  const info = await checkForAppUpdates();
  expect(info?.available).toBe(false);
  expect(info?.downloadUrl).toBeUndefined();
});
