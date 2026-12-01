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
import { fetchHistoryMetrics, historyMetricsFilter } from '@/features/dashboard/queries';
import { useAuthStore } from '@/stores/authStore';
useAuthStore.getState().setSession({ fixture: { name: 'Fixture', isPersonal: true, hasManagement: true } }, 'fixture', '/jmap');
useAuthStore.setState({ accessToken: 'fixture-token', refreshToken: null, tokenExpiresAt: null });
let changes = 0;
let refreshes = 0;
useDashboardStore.subscribe((state, previous) => { if (state.period !== previous.period) changes++; });
Object.assign(window, {
  readPeriod: () => JSON.parse(JSON.stringify(useDashboardStore.getState().period)),
  readChanges: () => changes,
  readFilter: async () => {
    const ids = new Set(['raw-test']);
    const { window } = await fetchHistoryMetrics(useDashboardStore.getState().period, ids, null);
    return historyMetricsFilter(window, ids, null);
  },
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
    // Isolated fixture must not inherit the project's developer API URL.
    mode: 'webuiRu-browser-fixture',
    define: { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify('') },
    server: { host: '127.0.0.1', port: 0, strictPort: true, hmr: false, ws: false },
  });
  await server.listen();
  const address = server.httpServer.address();
  const origin = `http://127.0.0.1:${address.port}`;
  browser = await chromium.launch({ executablePath, headless: true, args: ['--disable-dev-shm-usage'] });
  console.log('Browser:', browser.version());

  for (const [language, timezoneId] of [['ru', 'Asia/Tomsk'], ['en', 'UTC'], ['en', 'America/New_York']]) {
    const catalog = JSON.parse(await readFile(path.join(root, 'src/i18n', language + '.json'), 'utf8'));
    const t = catalog.dashboard;
    const utc = (local) => new Date(local + ({ 'Asia/Tomsk': '+07:00', UTC: 'Z', 'America/New_York': '-05:00' }[timezoneId])).toISOString();
    const expected = { kind: 'custom', from: utc(start), to: utc(end) };
    const minDate = timezoneId === 'America/New_York' ? '2021-09-21' : '2021-09-22';
    const beforeMin = timezoneId === 'America/New_York' ? '2021-09-20' : '2021-09-21';
    const minLabel = new Intl.DateTimeFormat(language, { timeZone: timezoneId,
      year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date('2021-09-22T03:06:40Z'));
    const context = await browser.newContext({ timezoneId, locale: language, viewport: { width: 1024, height: 768 }, serviceWorkers: 'block' });
    const external = [];
    const errors = [];
    const wireFilters = [];
    let serverDate = 'Tue, 01 Dec 2026 12:00:34 GMT';
    let clockMode = 'valid';
    try {
      await context.route('**/*', async (route) => {
        const request = route.request();
        const url = new URL(request.url());
        if (url.origin === origin && request.method() === 'GET') return route.continue();
        if (url.origin === origin && url.pathname === '/jmap' && request.method() === 'POST') {
          assert.equal(request.headers()['authorization'], 'Bearer fixture-token');
          const body = request.postDataJSON();
          assert.equal(body.methodCalls.length, 1);
          const [method, args, id] = body.methodCalls[0];
          const headers = { 'Content-Type': 'application/json' };
          if (clockMode !== 'missing') headers.Date = clockMode === 'invalid' ? 'not a date' : serverDate;
          if (clockMode === 'cached') headers.Age = '5';
          if (method === 'Core/echo') {
            assert.deepEqual(body.using, ['urn:ietf:params:jmap:core']);
            assert.equal(id, 'clock');
            assert.equal(typeof args.webuiRuClock, 'string');
            if (clockMode === 'delay') await new Promise(resolve => setTimeout(resolve, 400));
            if (clockMode === 'redirect') return route.fulfill({ status: 302, headers: { Location: origin + '/not-a-clock' } });
            const result = clockMode === 'nonce' ? { webuiRuClock: 'not the nonce' } : args;
            return route.fulfill({ status: 200, headers, body: JSON.stringify({ methodResponses: [[method, result, id]] }) }).catch(() => {});
          }
          assert.equal(method, 'x:Metric/query');
          assert.equal(args.accountId, 'fixture');
          wireFilters.push(args.filter);
          return route.fulfill({ status: 200, headers, body: JSON.stringify({ methodResponses: [[method, { ids: [] }, id]] }) });
        }
        external.push(request.url());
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
      page.setDefaultTimeout(10000);
      await page.clock.setFixedTime(new Date('2042-08-19T12:00:34.567Z'));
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
      const fromTime = page.locator('#custom-from-time');
      const toTime = page.locator('#custom-to-time');
      const status = page.locator('#custom-period-status');
      const messages = catalog.webuiRu.dashboardPeriod;
      const clearFrom = page.getByRole('button', { name: messages.clearFromTime, exact: true });
      const clearTo = page.getByRole('button', { name: messages.clearToTime, exact: true });
      const apply = page.getByRole('button', { name: catalog.common.apply, exact: true });
      const outside = page.locator('#outside');
      const read = () => page.evaluate(() => window.readPeriod());
      const changes = () => page.evaluate(() => window.readChanges());
      const visibleStable = async (label) => {
        // Wait past both Radix close/unmount animation and focus restoration,
        // not just a transient visible frame.
        await from.waitFor({ state: 'visible' });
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
      const setRange = async (a, b) => {
        await from.fill(a.slice(0, 10)); await fromTime.fill(a.slice(11));
        await to.fill(b.slice(0, 10)); await toTime.fill(b.slice(11));
      };
      const expectError = async (key) => {
        assert.equal(await apply.isEnabled(), false, key + ' allowed');
        assert.equal(await status.innerText(), messages[key].replace('{{date}}', minLabel));
        assert(await status.isVisible());
      };
      const expectUnchanged = async (period, count) => {
        assert.deepEqual(await read(), period);
        assert.equal(await changes(), count);
      };

      if (only !== 'repeat') {
        await openFixture(preset());
        // The browser's wall clock deliberately differs by almost 16 years.
        // Test the actual metrics wire request, not just the selector.
        const wire = await page.evaluate(() => window.readFilter());
        assert.deepEqual(wire, wireFilters.at(-1));
        assert(Date.parse(wire.timestampIsLessThanOrEqual) >= Date.parse(serverDate));
        assert(Date.parse(wire.timestampIsLessThanOrEqual) < Date.parse(serverDate) + 2000);
        assert.equal(Date.parse(wire.timestampIsLessThanOrEqual) - Date.parse(wire.timestampIsGreaterThanOrEqual), 86400000);
        for (const mode of ['missing', 'invalid', 'cached', 'nonce', 'redirect']) {
          clockMode = mode;
          const before = wireFilters.length;
          await assert.rejects(page.evaluate(() => window.readFilter()), /Dashboard server time unavailable/);
          assert.equal(wireFilters.length, before, mode + ' clock allowed a metrics query');
        }
        clockMode = 'missing';
        await trigger.click();
        await page.getByRole('option', { name: t.customEllipsis, exact: true }).click();
        await page.getByRole('alert').waitFor();
        assert((await page.getByRole('alert').innerText()).includes(messages.serverTimeUnavailable));
        assert.equal(await apply.count(), 0);
        await expectUnchanged(preset(), 0);
        clockMode = 'valid';
        await page.getByRole('button', { name: catalog.common.retry, exact: true }).click();
        await visibleStable('retry');
        await expectUnchanged(preset(), 0);
        assert.equal(await from.getAttribute('type'), 'date');
        assert.equal(await to.getAttribute('max'), '2026-12-01');
        assert.equal(await from.getAttribute('min'), minDate);
        assert.equal(await to.getAttribute('min'), minDate);
        assert.equal(await from.inputValue(), '2026-11-30');
        assert.equal(await to.inputValue(), '2026-12-01');
        assert.equal(await apply.isEnabled(), true, 'Active preset not initialized');
        await from.fill('');
        await expectError('missingDate');
        await setRange(end, start);
        await expectError('order');
        await setRange(start, start);
        await expectError('order');
        await setRange(start, end);
        assert.equal(await apply.isEnabled(), true, 'Valid range rejected');
        await from.fill('123456-01-01'); await expectError('invalidDate');
        await from.fill('9999-01-01'); await expectError('future');
        assert(await from.evaluate(el => el.validity.rangeOverflow));
        await from.fill(beforeMin); await expectError('bounds');
        assert(await from.evaluate(el => el.validity.rangeUnderflow));
        await setRange(minDate, minDate);
        assert(await apply.isEnabled(), 'Epoch calendar day rejected');
        await to.fill(beforeMin); await expectError('bounds');
        await setRange(start, end);
        await from.fill('1969-12-31'); await expectError('bounds');
        await from.fill('2026-12-02'); await expectError('future');
        await setRange(start, end);
        // Invalid edits are rejected, rather than truncated to a different valid time.
        for (const invalid of ['24:00', '444444444', '00000', '12:60', 'abc']) {
          await toTime.fill(invalid);
          assert.equal(await toTime.inputValue(), '15:45', 'Accepted invalid edit: ' + invalid);
        }
        await toTime.fill('12:'); await expectError('invalidTime');
        await clearTo.click();
        assert.equal(await toTime.inputValue(), '');
        assert.equal(await fromTime.inputValue(), '12:34');
        assert(await clearTo.isDisabled());
        assert(await toTime.evaluate(el => document.activeElement === el));
        assert(await dialog.isVisible());
        await toTime.pressSequentially('2359');
        assert.equal(await toTime.inputValue(), '23:59');
        await toTime.pressSequentially('00000');
        assert.equal(await toTime.inputValue(), '23:59');
        await clearFrom.click();
        assert.equal(await fromTime.inputValue(), '');
        assert.equal(await toTime.inputValue(), '23:59');
        assert(await clearFrom.isDisabled());
        assert(await fromTime.evaluate(el => document.activeElement === el));
        assert(await dialog.isVisible());
        await fromTime.pressSequentially('1234');
        assert.equal(await fromTime.inputValue(), '12:34');
        await clearFrom.click();
        await fromTime.pressSequentially('00000');
        assert.equal(await fromTime.inputValue(), '00:00');
        await expectUnchanged(preset(), 0);
        await setRange(start, end);
        if (timezoneId === 'America/New_York') {
          await from.fill('2026-03-08'); await fromTime.fill('02:30'); await expectError('invalidDate');
        }
        await setRange(start, end);
        await from.press('Escape');
        await closed(true);
        await expectUnchanged(preset(), 0);
        await openKeyboard();
        await setRange(start, end);
        clockMode = 'missing';
        await apply.click();
        await page.getByRole('alert').waitFor();
        assert((await page.getByRole('alert').innerText()).includes(messages.serverTimeUnavailable));
        assert(await dialog.isVisible());
        await expectUnchanged(preset(), 0);
        assert.equal(await from.inputValue(), start.slice(0, 10));
        clockMode = 'valid';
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
        await openMouse();
        await page.setViewportSize({ width: 360, height: 640 });
        const box = await dialog.boundingBox();
        assert(box.x >= 0 && box.x + box.width <= 360, 'Dialog overflows narrow viewport');
        await page.setViewportSize({ width: 1024, height: 768 });
        await setRange('2026-11-28T10:15', '2026-11-28T14:35');
        await clearFrom.click(); await clearTo.click();
        assert.equal(await fromTime.inputValue(), '');
        assert.equal(await toTime.inputValue(), '');
        assert.equal(await apply.isEnabled(), true, 'Whole calendar day rejected');
        await apply.click();
        await closed(true);
        const day = { kind: 'custom', from: utc('2026-11-28T00:00:00.000'), to: utc('2026-11-28T23:59:59.999') };
        await expectUnchanged(day, 2);
        assert.deepEqual(await page.evaluate(() => window.readFilter()), {
          timestampIsGreaterThanOrEqual: day.from, timestampIsLessThanOrEqual: day.to, metric: ['raw-test'],
        });
        await openMouse();
        assert.equal(await from.inputValue(), '2026-11-28');
        assert.equal(await to.inputValue(), '2026-11-28');
        assert.equal(await fromTime.inputValue(), '');
        assert.equal(await toTime.inputValue(), '');
        await setRange('2026-12-01', '2026-12-01');
        assert.equal(await apply.isEnabled(), true, 'Today date-only end rejected');
        await toTime.fill('23:59'); await expectError('future');
        await from.press('Escape'); await closed(true);
        await expectUnchanged(day, 2);
        await openMouse();
        await setRange(start, end);
        serverDate = 'Fri, 30 Oct 2026 12:00:34 GMT';
        await apply.click();
        await status.waitFor({ state: 'visible' });
        await expectError('future');
        await expectUnchanged(day, 2);
        await from.press('Escape'); await closed(true);
        serverDate = 'Tue, 01 Dec 2026 12:00:34 GMT';
        await openMouse();
        await setRange(start, end);
        clockMode = 'delay';
        await apply.click();
        await outside.click();
        await closed();
        await page.waitForTimeout(600);
        await expectUnchanged(day, 2);
        clockMode = 'valid';
        console.log(language + '/' + timezoneId + ': preset initialization, mouse/keyboard, localized validation, whole day, UTC filter, cancel, apply, re-open, outside click PASS');
      }

      if (only !== 'first') {
        // Independent negative control for persisted custom period: this must
        // work even when the first-open focus race is not exercised.
        const precise = timezoneId === 'America/New_York'
          ? { kind: 'custom', from: '2026-11-01T06:30:15.123Z', to: '2026-11-01T08:00:59.999Z' }
          : { ...expected, from: utc('2026-11-01T12:34:12.345'), to: utc('2026-11-02T15:45:56.789') };
        await openFixture(precise);
        await openMouse();
        await apply.click(); await closed(true);
        await expectUnchanged(precise, 1);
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
        await openMouse();
        assert.equal(await from.inputValue(), '2026-11-30');
        assert.equal(await to.inputValue(), '2026-12-01');
        await from.press('Escape'); await closed(true);
        console.log(language + '/' + timezoneId + ': exact persisted instant (including DST fold), repeated apply, outside focus, preset, select dismissal, refresh PASS');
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
