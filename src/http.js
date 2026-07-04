// Tiny fetch wrapper: timeout, a browser-ish User-Agent, and JSON/text helpers.
// Uses Node 20+ global fetch — no dependencies.

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/120.0 Safari/537.36';

export async function get(url, { headers = {}, timeoutMs = 20000 } = {}) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: '*/*', ...headers },
      signal: ac.signal,
    });
    const body = await res.text();
    return { ok: res.ok, status: res.status, body };
  } finally {
    clearTimeout(timer);
  }
}

export async function getJson(url, opts) {
  const { ok, status, body } = await get(url, opts);
  if (!ok) throw new Error(`HTTP ${status} for ${url}`);
  try {
    return JSON.parse(body);
  } catch {
    throw new Error(`Bad JSON from ${url}`);
  }
}
