import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { selectBabyProfile, babyProfileWriteTarget } from '../src/lib/babyProfile.ts';

test('read either profile ID and prefer the canonical document', () => {
  const legacy = { id: 'main', clothingSize: 'legacy' };
  const canonical = { id: 'current', clothingSize: 'canonical' };
  assert.equal(selectBabyProfile([]), null);
  assert.equal(selectBabyProfile([legacy]), legacy);
  assert.equal(selectBabyProfile([canonical]), canonical);
  assert.equal(selectBabyProfile([legacy, canonical]), canonical);
});

test('writes preserve existing IDs and refuse conflicting profiles', () => {
  assert.equal(babyProfileWriteTarget(false, false), 'current');
  assert.equal(babyProfileWriteTarget(true, false), 'current');
  assert.equal(babyProfileWriteTarget(false, true), 'main');
  assert.throws(() => babyProfileWriteTarget(true, true), /dois perfis/);
});

function worker() {
  const handlers = {};
  const precached = [];
  const deleted = [];
  const shell = { kind: 'offline shell' };
  const location = new URL('https://example.test');
  const cache = {
    addAll: async (requests) => { precached.push(...requests.map((r) => new URL(r.url).pathname)); },
    match: async (request) => request === '/' ? shell : undefined,
  };
  class LocalRequest {
    constructor(path) { this.url = new URL(path, location).href; }
  }
  runInNewContext(readFileSync('dist/sw.js', 'utf8'), {
    self: { location, addEventListener: (name, fn) => { handlers[name] = fn; },
      skipWaiting: async () => {}, clients: { claim: async () => {} } },
    caches: { open: async () => cache, keys: async () => ['other-app-cache', 'machados-family-old'],
      delete: async (key) => { deleted.push(key); } },
    Request: LocalRequest, URL, Response, fetch: async () => { throw new Error('offline'); },
  });
  async function lifecycle(name) {
    let task;
    handlers[name]({ waitUntil: (p) => { task = p; } });
    await task;
  }
  function request(path, method = 'GET', mode = 'navigate') {
    let result;
    handlers.fetch({ request: { url: new URL(path, location).href, method, mode },
      respondWith: (p) => { result = p; } });
    return result;
  }
  return { lifecycle, request, precached, deleted, shell };
}

test('built PWA precaches shell, icons and all index assets', async () => {
  const w = worker();
  await w.lifecycle('install');
  const html = readFileSync('dist/index.html', 'utf8');
  const indexAssets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(indexAssets.length >= 2);
  assert.ok(w.precached.includes('/'));
  for (const asset of indexAssets) assert.ok(w.precached.includes(asset), asset);
  for (const path of w.precached) {
    assert.ok(existsSync(path === '/' ? 'dist/index.html' : 'dist' + path), path);
  }
  assert.doesNotMatch(readFileSync('dist/sw.js', 'utf8'), /__BUILD_VERSION__/);
});

test('cache cleanup and offline navigation do not intercept private API or auth traffic', async () => {
  const w = worker();
  await w.lifecycle('activate');
  assert.deepEqual(w.deleted, ['machados-family-old']);
  assert.equal(await w.request('/dashboard'), w.shell);
  assert.equal(w.request('/api/private'), undefined);
  assert.equal(w.request('/__/auth/handler'), undefined);
  assert.equal(w.request('https://other.example.test/data'), undefined);
  assert.equal(w.request('/dashboard', 'POST'), undefined);
  assert.equal(w.request('/private.json', 'GET', 'cors'), undefined);
});
