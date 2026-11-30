// Isolated real-browser regression for UI-52-02. No server, credentials, or
// installation of browser packages into the product. See the dated protocol.
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createServer } from 'vite';

const root = path.resolve(import.meta.dirname, '..');
const driver = process.env.WEBUI_RU_PLAYWRIGHT;
const executablePath = process.env.WEBUI_RU_CHROMIUM;
assert(driver && executablePath, 'Set WEBUI_RU_PLAYWRIGHT (absolute playwright-core entry) and WEBUI_RU_CHROMIUM (browser executable)');
const { chromium } = await import(pathToFileURL(path.resolve(driver)).href);
const only = process.argv[2] ?? 'all';
assert(['all', 'first', 'repeat'].includes(only), 'Usage: [all|first|repeat]');
const fixture = await mkdtemp(path.join(root, '.webuiRu-period-browser-'));
const relative = path.basename(fixture);
let server;
let browser;
const start = '2026-11-01T12:34';
const end = '2026-11-02T15:45';
const preset = (key = '24h') => ({ kind: 'preset', preset: key });

try {
  await writeFile(path.join(fixture, 'index.html'), '<!doctype html><html><head><meta charset="UTF-8"></head><body><div id="root"></div><script type="module" src="./fixture.tsx"></script></body></html>');
  await writeFile(path.join(fixture, 'fixture.tsx'), `
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/i18n';
import '@/index.css';
import { PeriodSelector } from '@/features/dashboard/components/PeriodSelector';
import { useDashboardStore } from '@/features/dashboard/stores/dashboardStore';
let changes = 0;
let refreshes = 0;
useDashboardStore.subscribe((state, previous) => { if (state.period !== previous.period) changes++; });
Object.assign(window, {
  readPeriod: () => JSON.parse(JSON.stringify(useDashboardStore.getState().period)),
  readChanges: () => changes,
  readRefreshes: () => refreshes,
});
createRoot(document.getElementById('root')!).render(
  <StrictMode><main style={{ padding: 64 }}>
    <PeriodSelector onRefresh={() => refreshes++} />
    <button id="outside" style={{ position: "fixed", right: 64, bottom: 64 }}>Outside</button>
  </main></StrictMode>
);
`);
  server = await createServer({
    root,
    server: { host: '127.0.0.1', port: 0, strictPort: true, hmr: false, ws: false },
  });
  await server.listen();
  const address = server.httpServer.address();
  const origin = `http://127.0.0.1:${address.port}`;
  browser = await chromium.launch({ executablePath, headless: true, args: ['--disable-dev-shm-usage'] });
  console.log('Browser:', browser.version());

  for (const language of ['ru', 'en']) {
    const catalog = JSON.parse(await readFile(path.join(root, 'src/i18n', language + '.json'), 'utf8'));
    const t = catalog.dashboard;
    const timezoneId = language === 'ru' ? 'Asia/Tomsk' : 'UTC';
    const utc = (local) => new Date(local + (language === 'ru' ? '+07:00' : 'Z')).toISOString();
    const expected = { kind: 'custom', from: utc(start), to: utc(end) };
    const context = await browser.newContext({ timezoneId, locale: language, viewport: { width: 1024, height: 768 }, serviceWorkers: 'block' });
    const external = [];
    const errors = [];
    try {
      await context.route('**/*', (route) => {
        const url = route.request().url();
        if (new URL(url).origin === origin && route.request().method() === 'GET') return route.continue();
        external.push(url);
        return route.abort();
      });
      await context.routeWebSocket('**/*', (socket) => {
        // Vite's injected client may try its own loopback dev socket even
        // with HMR/WS off. Block ALL sockets; only record non-fixture attempts.
        const url = new URL(socket.url());
        if (url.hostname !== '127.0.0.1' || ![String(address.port), '0'].includes(url.port)) {
          external.push(url.origin);
        }
        socket.close();
      });
      const page = await context.newPage();
      page.setDefaultTimeout(5000);
      page.on('pageerror', (error) => errors.push(error.message));
      const openFixture = async (initial) => {
        await page.goto(origin + '/' + relative + '/');
        await page.evaluate(({ language, initial }) => {
          localStorage.setItem('stalwart.webui.locale', language);
          localStorage.setItem('dashboard.period', JSON.stringify({ state: { period: initial }, version: 0 }));
        }, { language, initial });
        await page.reload();
        await page.getByRole('combobox', { name: t.period }).waitFor();
      };
      const trigger = page.getByRole('combobox', { name: t.period });
      const dialog = page.getByRole('dialog');
      const from = page.locator('#custom-from');
      const to = page.locator('#custom-to');
      const apply = page.getByRole('button', { name: catalog.common.apply, exact: true });
      const outside = page.locator('#outside');
      const read = () => page.evaluate(() => window.readPeriod());
      const changes = () => page.evaluate(() => window.readChanges());
      const visibleStable = async (label) => {
        // Wait past both Radix close/unmount animation and focus restoration,
        // not just a transient visible frame.
        await page.waitForTimeout(600);
        assert(await dialog.isVisible(), language + ': ' + label + ' dialog did not stay open');
        assert(await page.getByRole('dialog', { name: t.customRange }).isVisible(), 'Dialog accessible name missing');
        assert(await from.evaluate((el) => document.activeElement === el), language + ': ' + label + ' first field lacks focus');
        assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
      };
      const openMouse = async () => {
        await trigger.click();
        await page.getByRole('option', { name: t.customEllipsis, exact: true }).click();
        await visibleStable('mouse');
      };
      const openKeyboard = async () => {
        await trigger.focus();
        await trigger.press('Enter');
        await page.getByRole('listbox').waitFor();
        await page.keyboard.press('End');
        await page.waitForFunction((label) => document.activeElement?.getAttribute('role') === 'option' &&
          document.activeElement?.textContent?.trim() === label, t.customEllipsis);
        await page.keyboard.press('Enter');
        await visibleStable('keyboard');
      };
      const closed = async (restoreFocus = false) => {
        await dialog.waitFor({ state: 'hidden' });
        await page.waitForTimeout(350);
        if (restoreFocus) assert(await trigger.evaluate((el) => document.activeElement === el), 'Focus not restored to period trigger');
      };
      const setRange = async (a, b) => { await from.fill(a); await to.fill(b); };
      const expectUnchanged = async (period, count) => {
        assert.deepEqual(await read(), period);
        assert.equal(await changes(), count);
      };

      if (only !== 'repeat') {
        await openFixture(preset());
        await openMouse();
        await expectUnchanged(preset(), 0);
        assert.equal(await apply.isEnabled(), false, 'Empty range allowed');
        await setRange(end, start);
        assert.equal(await apply.isEnabled(), false, 'Reversed range allowed');
        await setRange(start, start);
        assert.equal(await apply.isEnabled(), false, 'Zero range allowed');
        await setRange(start, end);
        assert.equal(await apply.isEnabled(), true, 'Valid range rejected');
        await from.press('Escape');
        await closed(true);
        await expectUnchanged(preset(), 0);
        await openKeyboard();
        await setRange(start, end);
        await apply.focus();
        await page.keyboard.press('Enter');
        await closed(true);
        await expectUnchanged(expected, 1);
        assert((await trigger.innerText()).includes(t.customEllipsis));
        await openMouse();
        await expectUnchanged(expected, 1);
        await outside.click();
        await closed();
        assert(await outside.evaluate((el) => document.activeElement === el), 'Outside focus stolen');
        await expectUnchanged(expected, 1);
        console.log(language + ': mouse/keyboard, validation, cancel, apply, re-open, outside click PASS');
      }

      if (only !== 'first') {
        // Independent negative control for persisted custom period: this must
        // work even when the first-open focus race is not exercised.
        await openFixture(expected);
        assert.deepEqual(await read(), expected);
        assert((await trigger.innerText()).includes(t.customEllipsis));
        await openMouse();
        await expectUnchanged(expected, 0);
        const next = '2026-11-03T11:00';
        await setRange(start, next);
        await apply.click();
        await closed(true);
        const updated = { ...expected, to: utc(next) };
        await expectUnchanged(updated, 1);
        await trigger.focus();
        // Playwright's keyboard table has no Cyrillic key. For Russian
        // typeahead send the actual DOM keydown; ordinary keyboard selection
        // above uses browser keyboard input in both languages.
        if (language === 'ru') {
          await trigger.dispatchEvent('keydown', { key: 'Д', code: 'KeyL', bubbles: true, cancelable: true });
        } else {
          await page.keyboard.press('C');
        }
        await visibleStable('closed trigger typeahead');
        await setRange(start, end);
        await outside.focus();
        await closed();
        assert(await outside.evaluate((el) => document.activeElement === el), 'External keyboard focus stolen');
        await expectUnchanged(updated, 1);
        await trigger.click();
        await page.getByRole('option', { name: t.preset7d, exact: true }).click();
        await page.getByRole('listbox').waitFor({ state: 'hidden' });
        await expectUnchanged(preset('7d'), 2);
        assert((await trigger.innerText()).includes(t.preset7d));
        await trigger.click();
        await page.keyboard.press('Escape');
        await page.getByRole('listbox').waitFor({ state: 'hidden' });
        await page.waitForTimeout(350);
        assert(await trigger.evaluate((el) => document.activeElement === el));
        await expectUnchanged(preset('7d'), 2);
        assert.equal(await dialog.isVisible(), false, 'Preset dismissal opened editor');
        for (const key of ['30d', '90d', '24h']) {
          const before = await changes();
          await trigger.click();
          await page.getByRole('option', { name: t['preset' + key], exact: true }).click();
          await page.getByRole('listbox').waitFor({ state: 'hidden' });
          await expectUnchanged(preset(key), before + 1);
          assert((await trigger.innerText()).includes(t['preset' + key]));
        }
        await page.getByRole('button', { name: t.refresh, exact: true }).click();
        assert.equal(await page.evaluate(() => window.readRefreshes()), 1);
        console.log(language + ': persisted custom, repeated apply, outside focus, preset, select dismissal, refresh PASS');
      }
      assert.deepEqual(errors, [], 'Browser errors');
      assert.deepEqual(external, [], 'Unexpected non-fixture requests');
    } finally {
      await context.close();
    }
  }
  console.log('UI-52-02 isolated browser regression PASS');
} finally {
  await browser?.close();
  await server?.close();
  await rm(fixture, { recursive: true, force: true });
}
