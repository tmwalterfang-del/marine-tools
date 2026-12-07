// Integration coverage only: the existing Node suite owns Polar activation,
// throttling, licence validation and the complete pass-format matrix.
import { createHmac } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { env, SELF } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EARLY_ACCESS } from '../../worker/supporter.js';

const API = 'https://api.marinetools.app';
const ORIGIN = 'https://www.marinetools.app';
// Freeze time before the real release dates, so CI keeps exercising the gate
// after these parts become public. Never mutate the production release table.
const NOW = Date.parse('2026-12-04T12:00:00Z');
const PARTS = Object.entries(EARLY_ACCESS);
const LANGUAGES = ['en', 'nb'];
const MARKER = 'runtime-fixture';

function html(part, lang) {
  const text = lang === 'nb' ? 'Sj\u00f8 og str\u00f8m' : 'Sea and current';
  return `<!doctype html><html lang="${lang}"><title>${part}</title><p>${MARKER}:${part}:${lang} ${text}</p></html>`;
}

// Sign independently of supporter.signPass(). The Worker must verify this with
// workerd's real crypto.subtle, including the invalid-signature cases below.
function pass({ exp = NOW + 60_000, key = env.SUPPORTER_SIGNING_KEY } = {}) {
  const body = Buffer.from(JSON.stringify({ v: 1, exp, fp: 'runtime-test-only' })).toString('base64url');
  const signature = createHmac('sha256', key).update(body).digest('base64url');
  return `${body}.${signature}`;
}

function get(path, token) {
  const headers = new Headers({ origin: ORIGIN });
  if (token !== undefined) headers.set('authorization', `Bearer ${token}`);
  // Request, Headers, Response, KV and Web Crypto are supplied by workerd.
  return SELF.fetch(new Request(`${API}${path}`, { method: 'GET', headers }));
}

function content(part, lang = 'en', token) {
  return get(`/api/supporter/content/${part}?lang=${lang}`, token);
}

function jsonHeaders(response) {
  expect(response.headers.get('content-type')).toBe('application/json;charset=utf-8');
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(response.headers.get('vary')).toBe('Origin');
  expect(response.headers.get('access-control-allow-origin')).toBe(ORIGIN);
}

async function denied(response, freeFrom) {
  expect(response.status).toBe(403);
  jsonHeaders(response);
  const body = await response.text();
  expect(body).not.toContain(MARKER);
  expect(JSON.parse(body)).toMatchObject({ code: 'supporter_only', freeFrom });
}

async function served(response, part, lang) {
  expect(response.status).toBe(200);
  expect(response.headers.get('content-type')).toBe('text/html;charset=utf-8');
  expect(response.headers.get('content-language')).toBe(lang);
  expect(response.headers.get('cache-control')).toBe('private, no-store');
  expect(response.headers.get('vary')).toBe('Origin, Authorization');
  expect(response.headers.get('access-control-allow-origin')).toBe(ORIGIN);
  expect(response.headers.get('x-content-type-options')).toBe('nosniff');
  expect(await response.text()).toBe(html(part, lang));
}

beforeEach(() => {
  // Mock only Date: KV/service-binding I/O still needs real timers. SELF runs
  // in this isolate, so the actual fetch handler sees this clock as well.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  // No Polar, weather, AIS or analytics network traffic belongs in this suite.
  vi.spyOn(globalThis, 'fetch').mockImplementation(() => {
    throw new Error('Unexpected outbound fetch in Worker runtime tests');
  });
});

afterEach(() => {
  try {
    expect(globalThis.fetch).not.toHaveBeenCalled();
  } finally {
    vi.restoreAllMocks();
    vi.useRealTimers();
  }
});

it('discovers early-access parts from the production catalogue', () => {
  expect(PARTS.length).toBeGreaterThan(0);
  for (const [, info] of PARTS) {
    if (info.freeFrom !== null) expect(Date.parse(info.freeFrom)).toBeGreaterThan(NOW);
  }
});

describe.each(PARTS)('supporter content: %s', (part, { freeFrom }) => {
  const keys = [`${part}/en.html`, `${part}/nb.html`, `${part}/index.html`];

  beforeEach(async () => {
    // Storage is shared within a file in pool 0.23. Seed and clean explicitly;
    // leaving index.html absent also makes the missing-entry test meaningful.
    await env.SUPPORTER_CONTENT.delete(keys[2]);
    for (const lang of LANGUAGES) await env.SUPPORTER_CONTENT.put(`${part}/${lang}.html`, html(part, lang));
  });

  afterEach(async () => {
    for (const key of keys) await env.SUPPORTER_CONTENT.delete(key);
  });

  it.each(LANGUAGES)('refuses anonymous %s access without leaking seeded HTML', async lang => {
    await denied(await content(part, lang), freeFrom);
  });

  it.each(LANGUAGES)('serves the %s KV entry with a valid signed pass', async lang => {
    await served(await content(part, lang, pass()), part, lang);
  });

  it.each(['expired', 'tampered', 'wrong-key'])('refuses a %s pass in the runtime', async kind => {
    let token;
    if (kind === 'expired') token = pass({ exp: NOW - 1 });
    else if (kind === 'wrong-key') token = pass({ key: 'wrong-test-only-key-never-use-in-production' });
    else {
      const [body, signature] = pass().split('.');
      // Change a real signature byte, avoiding base64url padding-bit aliases.
      token = `${body}.${signature[0] === 'A' ? 'B' : 'A'}${signature.slice(1)}`;
    }
    await denied(await content(part, 'en', token), freeFrom);
  });

  it.skipIf(freeFrom === null)('opens anonymous access at and after its actual UTC release boundary', async () => {
    const boundary = Date.parse(freeFrom);
    vi.setSystemTime(boundary - 1);
    await denied(await content(part), freeFrom);
    for (const now of [boundary, boundary + 1]) {
      vi.setSystemTime(now);
      for (const lang of LANGUAGES) await served(await content(part, lang), part, lang);
    }
  });

  it.each(LANGUAGES)('returns documented 503 not_available when %s and fallback entries are absent', async lang => {
    await env.SUPPORTER_CONTENT.delete(`${part}/${lang}.html`);
    const response = await content(part, lang, pass());
    expect(response.status).toBe(503);
    jsonHeaders(response);
    const body = await response.text();
    expect(body).not.toContain(MARKER);
    expect(JSON.parse(body)).toEqual({ error: 'This part is not available yet.', code: 'not_available' });
  });

  it('does not leak cached authorized content to a later anonymous request', async () => {
    await served(await content(part, 'en', pass()), part, 'en');
    await denied(await content(part, 'en'), freeFrom);
  });
});

describe('routing through the configured main Worker', () => {
  beforeEach(async () => {
    // A traversal must never expose existing protected or neighbouring KV data.
    await env.SUPPORTER_CONTENT.put('challenges/en.html', html('challenges', 'en'));
    await env.SUPPORTER_CONTENT.put('../en.html', `${MARKER}:outside`);
  });

  afterEach(async () => {
    await env.SUPPORTER_CONTENT.delete('challenges/en.html');
    await env.SUPPORTER_CONTENT.delete('../en.html');
  });

  it.each([
    'unknown-runtime-part',
    '../challenges',
    '%2e%2e/challenges',
    'challenges/../',
    '..%2fchallenges',
    'challenges%2f..%2f..%2fen.html',
  ])('rejects unknown/traversal part %s even with a valid pass', async part => {
    // The WHATWG URL parser normalizes literal and encoded dot segments before
    // routing; encoded slashes remain in the part name and cannot select KV.
    const response = await content(part, 'en', pass());
    expect([400, 404]).toContain(response.status);
    jsonHeaders(response);
    const body = await response.text();
    expect(body).not.toContain(MARKER);
    expect(JSON.parse(body)).toEqual({ error: 'Not found.' });
  });

  it('/api/health still answers from worker-v861-app-analytics', async () => {
    const response = await get('/api/health');
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('content-type')).toBe('application/json;charset=utf-8');
    expect(response.headers.get('x-marine-tools-worker')).toBe('worker-v861-app-analytics');
    expect(await response.json()).toMatchObject({
      status: 'ok',
      service: 'Marine Tools API',
      release: { worker: 'worker-v861-app-analytics' },
    });
  });
});
