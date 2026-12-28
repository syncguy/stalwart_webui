// Permanent mounted-DOM regression for the active-field Save ordering (#043/#044).
// Test the actual candidate components on loopback; never package or connect to Stalwart.
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { createServer } from 'vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';

const root = path.resolve(import.meta.dirname, '..');
const driver = process.env.WEBUI_RU_PLAYWRIGHT;
const executablePath = process.env.WEBUI_RU_CHROMIUM;
assert(driver && executablePath && path.isAbsolute(driver) && path.isAbsolute(executablePath),
  'Set absolute WEBUI_RU_PLAYWRIGHT and WEBUI_RU_CHROMIUM tool paths');
const hash = data => createHash('sha256').update(data).digest('hex');
const chromiumHash = hash(await readFile(executablePath));
assert.equal(chromiumHash, '1f698044a68e18c1ce0cce74be25413f176806f19f15a44de5bb02cd578996af', 'Pinned Chromium executable');
const { chromium } = await import(pathToFileURL(driver).href);
const read = file => readFile(path.join(root, file));
const manifest = JSON.parse(await read('scripts/data/webuiRu-1.4.0-schema-manifest.json'));
assert.equal(manifest.source, 'syncguy/stalwart@win2008r2:d831ce9e1f1357786f35139679bb006476c3ea60');
const catalogue = JSON.parse(await read('src/i18n/schema/webuiRu-current.json'));
const locales = Object.fromEntries(await Promise.all(['ru', 'en'].map(async lang => [lang, JSON.parse(await read('src/i18n/' + lang + '.json'))])));
const fixtures = new Map();
for (const pin of manifest.schemas) {
  const edition = pin.edition === 'enterprise' ? 'ee' : 'oss';
  const raw = Buffer.from((await read(pin.fixture)).toString().trim(), 'base64');
  assert.equal(hash(raw), pin.sha256Gzip);
  assert.equal(createHash('sha256').update(raw).digest('base64url'), pin.schemaHash);
  const data = JSON.parse(gunzipSync(raw));
  assert.equal(catalogue.hashes[edition], pin.schemaHash);
  fixtures.set(edition, { data, hash: pin.schemaHash });
}
assert.deepEqual([...fixtures.keys()], ['ee', 'oss']);
const fixture = await mkdtemp(path.join(root, '.webuiRu-save-browser-'));
const relative = path.basename(fixture);
const description = 'Изменено ё · X7';
const initial = { id: 'row1', name: 'q1', description: 'Before', threadsPerNode: 25 };
const using = [
  'urn:ietf:params:jmap:core', 'urn:stalwart:jmap', 'urn:ietf:params:jmap:blob',
  'urn:ietf:params:jmap:mail', 'urn:ietf:params:jmap:calendars',
  'urn:ietf:params:jmap:contacts', 'urn:ietf:params:jmap:principals',
  'urn:ietf:params:jmap:sieve', 'urn:ietf:params:jmap:vacationresponse',
];
const view = 'x:MtaVirtualQueue';
const rows = [];
let browser;
let server;
let mutations = 0;
function reorderSave() {
  const original = "if (active instanceof HTMLElement && fieldsRef.current?.contains(active)) flushSync(() => active.blur());\n    void saveRef.current();";
  const changed = "void saveRef.current();\n    if (active instanceof HTMLElement && fieldsRef.current?.contains(active)) flushSync(() => active.blur());";
  return {
    name: 'webuiRu-save-order-negative-control',
    enforce: 'pre',
    transform(code, id) {
      if (path.resolve(id.split('?')[0]) !== path.join(root, 'src/components/forms/DynamicForm.tsx')) return;
      assert.equal(code.split(original).length, 2, 'Expected one precise Save ordering control');
      mutations++;
      return code.replace(original, changed);
    },
  };
}
async function start(negative) {
  // Independent compiler pipeline with the same React/React Compiler transforms
  // as the product; no developer API URL, release plugin, or packaging.
  server = await createServer({
    root, configFile: false, mode: 'webuiRu-browser-fixture',
    plugins: [...(negative ? [reorderSave()] : []), react(), babel({ presets: [reactCompilerPreset()] })],
    resolve: { alias: { '@': path.join(root, 'src') } },
    // Avoid a development-server reload when the lazy BrandPreview opens.
    optimizeDeps: { noDiscovery: true, include: ["@daypicker/react","@dnd-kit/core","@dnd-kit/sortable","@dnd-kit/utilities","@radix-ui/react-alert-dialog","@radix-ui/react-checkbox","@radix-ui/react-collapsible","@radix-ui/react-dialog","@radix-ui/react-dropdown-menu","@radix-ui/react-label","@radix-ui/react-popover","@radix-ui/react-select","@radix-ui/react-slot","@radix-ui/react-switch","@radix-ui/react-tabs","@radix-ui/react-tooltip","@tanstack/react-query","class-variance-authority","clsx","cmdk","i18next","lucide-react","otpauth","qrcode","react","react-dom","react-dom/client","react/jsx-runtime","react/jsx-dev-runtime","react-i18next","react-markdown","react-router-dom","recharts","tailwind-merge","zustand","zustand/middleware"] },
    cacheDir: path.join(fixture, '.vite'),
    define: { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify('') },
    server: { host: '127.0.0.1', port: 0, strictPort: true, hmr: false, ws: false },
  });
  await server.listen();
  return 'http://127.0.0.1:' + server.httpServer.address().port;
}
function fieldLabel(edition, lang, data, key) {
  const raw = data.forms[view].sections.flatMap(s => s.fields).find(f => f.name === key).label;
  if (lang === 'en') return raw;
  const slot = 'form/' + view + '/field/' + key;
  const row = catalogue.both[slot] ?? catalogue[edition][slot];
  assert.equal(row[0], raw);
  return row[1];
}
try {
  await writeFile(path.join(fixture, 'index.html'), '<!doctype html><html><head><meta charset="UTF-8"></head><body><div id="root"></div><script type="module" src="./fixture.tsx"></script></body></html>');
  await writeFile(path.join(fixture, 'fixture.tsx'), `
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import i18n, { setLocale } from '@/i18n';
import { useSchemaStore } from '@/stores/schemaStore';
import { useAuthStore } from '@/stores/authStore';
import { useAccountStore } from '@/stores/accountStore';
import { DynamicForm } from '@/components/forms/DynamicForm';
import { BrandPreview } from '@/features/branding/BrandPreview';

async function init() {
  const params = new URLSearchParams(location.search);
  const edition = params.get('edition');
  const language = params.get('language');
  const pin = await (await fetch('./schema-' + edition + '.json')).json();
  setLocale(language!);
  await i18n.changeLanguage(language!);
  useSchemaStore.getState().setSchema(pin.data, pin.hash);
  useAuthStore.getState().setSession({
    fixture: { name: 'Fixture', isPersonal: true, hasManagement: true },
  }, 'fixture', '/jmap');
  useAuthStore.setState({ accessToken: 'fixture-token', refreshToken: null, tokenExpiresAt: null });
  const prefix = pin.data.objects['x:MtaVirtualQueue'].permissionPrefix;
  useAccountStore.getState().setAccountInfo([prefix + 'Get', prefix + 'Update', prefix + 'Query'],
    edition === 'ee' ? 'enterprise' : 'community', language === 'ru' ? 'ru-RU' : 'en-US');
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false }, mutations: { retry: false } },
  });
  const router = createMemoryRouter([
    { path: '/Settings/x:MtaVirtualQueue/row1', element: <DynamicForm viewName="x:MtaVirtualQueue" objectId="row1" /> },
    { path: '*', element: <div data-fixture-list>List</div> },
  ], { initialEntries: ['/Settings/x:MtaVirtualQueue/row1'] });
  createRoot(document.getElementById('root')!).render(
    <QueryClientProvider client={client}>
      <main style={{ padding: 24 }}>
        <RouterProvider router={router} />
        <BrandPreview draft={{ displayName: 'Fixture' }} />
      </main>
    </QueryClientProvider>
  );
}
void init();
`);
  for (const [edition, pin] of fixtures) {
    await writeFile(path.join(fixture, 'schema-' + edition + '.json'), JSON.stringify(pin));
  }
  browser = await chromium.launch({ executablePath, headless: true, args: ['--disable-dev-shm-usage'] });
  assert.equal(browser.version(), '158.0.8127.0', 'Pinned Chromium version');

  for (const negative of [false, true]) {
    const origin = await start(negative);
    for (const [edition, { data }] of fixtures) for (const lang of ['ru', 'en']) for (const scenario of ['description', 'description-and-number']) {
      const context = await browser.newContext({ locale: lang, timezoneId: 'UTC',
        viewport: { width: 1024, height: 768 }, serviceWorkers: 'block' });
      const wireSets = [];
      const wireGets = [];
      const unexpected = [];
      const pageErrors = [];
      const routeErrors = [];
      let record = { ...initial };
      const expectedPatch = scenario === 'description' ? { description } : { description, threadsPerNode: 42 };
      const expectedWire = patch => ({ using, methodCalls: [[view + '/set', { accountId: 'fixture', update: { row1: patch } }, 'set']] });
      const url = origin + '/' + relative + '/?edition=' + edition + '&language=' + lang;
      try {
        await context.route('**/*', async route => {
          const request = route.request(), target = new URL(request.url());
          try {
            if (target.origin === origin && request.method() === 'GET') return await route.continue();
            if (target.origin === origin && target.pathname === '/jmap' && request.method() === 'POST') {
              assert.equal(request.headers().authorization, 'Bearer fixture-token');
              const body = request.postDataJSON();
              assert.deepEqual(body.using, using);
              assert.equal(body.methodCalls.length, 1);
              const [method, args, call] = body.methodCalls[0];
              assert.equal(args.accountId, 'fixture');
              let result;
              if (method === view + '/get') {
                assert.deepEqual(args.ids, ['row1']);
                assert.equal(call, '0');
                assert.ok(args.properties.includes('description') && args.properties.includes('threadsPerNode'));
                wireGets.push({ request: body, returned: { ...record } });
                result = { accountId: 'fixture', state: 'fixture-state', list: [{ ...record }], notFound: [] };
              } else {
                assert.equal(method, view + '/set');
                assert.equal(call, 'set');
                wireSets.push(body);
                assert.deepEqual(Object.keys(args.update), ['row1']);
                record = { ...record, ...args.update.row1 };
                result = { accountId: 'fixture', oldState: 'fixture-state', newState: 'fixture-new-state', updated: { row1: null } };
              }
              return await route.fulfill({ status: 200, contentType: 'application/json',
                body: JSON.stringify({ methodResponses: [[method, result, call]] }) });
            }
            unexpected.push(request.url());
            await route.abort();
          } catch (error) {
            routeErrors.push(String(error));
            await route.abort().catch(() => {});
          }
        });
        await context.routeWebSocket('**/*', socket => {
          const target = new URL(socket.url());
          if (target.hostname !== '127.0.0.1') unexpected.push(socket.url());
          socket.close();
        });
        const open = async () => {
          const page = await context.newPage();
          page.setDefaultTimeout(30000);
          page.on('pageerror', error => pageErrors.push(error.message));
          await page.goto(url);
          const desc = page.getByRole('textbox', { name: fieldLabel(edition, lang, data, 'description') });
          const number = page.getByRole('spinbutton', { name: fieldLabel(edition, lang, data, 'threadsPerNode') });
          await desc.waitFor();
          await number.waitFor();
          return { page, desc, number };
        };
        const before = await open();
        assert.equal(await before.desc.inputValue(), initial.description);
        assert.equal(await before.number.inputValue(), '25');
        assert.ok(wireGets.length >= 1);
        const firstGets = wireGets.length;
        await before.desc.fill(description);
        if (scenario === 'description-and-number') await before.number.fill('42');
        const active = scenario === 'description' ? before.desc : before.number;
        const activeId = await active.getAttribute('id');
        assert.ok(activeId);
        assert.ok(await active.evaluate(el => el === document.activeElement), 'Buffered field initially focused');
        const save = before.page.getByRole('button', { name: locales[lang].common.save, exact: true });
        await save.waitFor();
        assert.ok(await save.isEnabled());
        await save.evaluate(el => {
          el.addEventListener('mousedown', event => event.preventDefault(), { once: true });
          el.addEventListener('click', () => {
            document.documentElement.dataset.fixtureActiveOnSave = document.activeElement?.id ?? '';
          }, { capture: true, once: true });
        });
        await save.click();
        assert.equal(await before.page.locator('html').getAttribute('data-fixture-active-on-save'), activeId,
          'Native click must retain focus until DynamicForm Save');
        if (!negative || scenario === 'description-and-number') {
          await before.page.locator('[data-fixture-list]').waitFor();
        } else {
          // Negative description-only Save sees no dirty patch; blur still commits
          // the UI field. Give any unintended request time to surface.
          assert.ok(!(await active.evaluate(el => el === document.activeElement)));
          await before.page.waitForTimeout(350);
        }
        const expectedActual = !negative ? expectedPatch : scenario === 'description' ? null : { description };
        assert.deepEqual(wireSets, expectedActual === null ? [] : [expectedWire(expectedActual)],
          edition + '/' + lang + '/' + scenario + ' exact wire');
        await before.page.close();
        const getsBeforeReadback = wireGets.length;
        const after = await open();
        assert.ok(wireGets.length > getsBeforeReadback && wireGets.length > firstGets, 'Fresh GET after reopening');
        const expectedRecord = { ...initial, ...(expectedActual ?? {}) };
        assert.deepEqual(wireGets.at(-1).returned, expectedRecord);
        assert.equal(await after.desc.inputValue(), expectedRecord.description, 'Description read back from fresh GET');
        assert.equal(await after.number.inputValue(), String(expectedRecord.threadsPerNode), 'Threads read back from fresh GET');

        let heading = null;
        if (!negative && scenario === 'description') {
          await after.page.getByRole('button', { name: locales[lang].brand.preview, exact: true }).click();
          const stage = after.page.locator('[data-slot="brand-preview-signin"]');
          try { await stage.waitFor(); } catch (error) { console.log({pageErrors,unexpected,routeErrors,body:(await after.page.locator('body').innerText()).slice(0,3000)}); throw error; }
          const expected = lang === 'ru' ? 'Вход' : 'Sign in';
          // The heading is a paragraph; the action caption can have identical text.
          const headingText = stage.locator('p').filter({ hasText: new RegExp('^' + expected + '$') });
          assert.equal(await headingText.count(), 1);
          assert.ok(await headingText.isVisible());
          heading = expected;
        }
        assert.deepEqual(wireSets, expectedActual === null ? [] : [expectedWire(expectedActual)], 'No duplicate write after readback');
        assert.deepEqual(unexpected, [], 'External network blocked');
        assert.deepEqual(routeErrors, [], 'Mock JMAP route errors');
        assert.deepEqual(pageErrors, [], 'Browser runtime errors');
        rows.push({ mode: negative ? 'reordered' : 'production', edition, language: lang, scenario, focusRetained: true,
          actualPatch: expectedActual, setCount: wireSets.length, freshGet: true, readback: expectedRecord, signInHeading: heading,
          result: negative ? 'EXPECTED_REGRESSION_DETECTED' : 'PASS' });
      } finally { await context.close(); }
    }
    await server.close(); server = undefined;
  }
  assert.ok(mutations > 0, 'Negative control was loaded by the browser');
  const expected = ['production', 'reordered'].flatMap(mode =>
    ['ee', 'oss'].flatMap(edition => ['ru', 'en'].flatMap(language => ['description', 'description-and-number']
      .map(scenario => [mode, edition, language, scenario].join('/'))))).sort();
  const actual = rows.map(r => [r.mode, r.edition, r.language, r.scenario].join('/')).sort();
  assert.deepEqual(actual, expected, 'No missing or duplicate browser scenarios');
  const report = { status: 'ISOLATED_MOUNTED_CHROMIUM_DOM_PASS', source: manifest.source,
    chromium: browser.version(), chromiumSha256: chromiumHash,
    positive: rows.filter(r => r.mode === 'production').length, negative: rows.filter(r => r.mode === 'reordered').length,
    signInHeadings: rows.filter(r => r.signInHeading !== null).length, rows,
    limitations: 'Actual browser, production React form/model/widgets/client, loopback mocked JMAP. No actual server, real server ACL, production CSS acceptance, package, Windows, or deployment.' };
  const out = path.join(root, '.artifacts/webuiRu-current-migration');
  await mkdir(out, { recursive: true });
  await writeFile(path.join(out, 'current-save-browser-summary.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: report.status, positive: report.positive, negative: report.negative, signInHeadings: report.signInHeadings,
    chromium: report.chromium, chromiumSha256: report.chromiumSha256 }, null, 2));
} finally {
  await browser?.close();
  await server?.close();
  await rm(fixture, { recursive: true, force: true });
}
