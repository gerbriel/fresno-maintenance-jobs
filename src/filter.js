// Relevance + location + wage + remote filtering, plus de-duplication and
// ranking. All pure functions so they can be unit-tested without a network.

import { CONFIG } from './config.js';

const hasWord = (text, word) => {
  const w = word.toLowerCase().trim();
  if (!w) return false;
  // Word-ish boundary match; allows multi-word phrases.
  const re = new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`, 'i');
  return re.test(text);
};

export function isRelevantTitle(title) {
  const t = (title || '').toLowerCase();
  if (!t) return false;
  if (CONFIG.negativeKeywords.some((k) => hasWord(t, k))) return false;
  return CONFIG.relevanceKeywords.some((k) => hasWord(t, k));
}

export function isLocal(job) {
  if (job.remote) return false;
  const loc = (job.location || '').toLowerCase();
  if (!loc) return true; // unknown location — don't over-filter; source is already local-scoped
  // Must be California and ideally a known local city.
  const inCA = /\bca\b|california/.test(loc);
  const localCity = CONFIG.localCities.some((c) => loc.includes(c));
  if (localCity) return true;
  // If it names a city we don't recognize but claims CA, keep only if source is local-scoped.
  return inCA && CONFIG.localCities.some((c) => loc.includes(c));
}

export function passesWage(job) {
  if (!job.wageKnown) return CONFIG.includeUnknownWage;
  const top = job.hourlyMax ?? job.hourlyMin ?? 0;
  return top >= CONFIG.minHourly;
}

// Combined predicate.
export function keepJob(job) {
  return isRelevantTitle(job.title) && isLocal(job) && passesWage(job);
}

export function dedupe(jobs) {
  const seen = new Set();
  const out = [];
  for (const job of jobs) {
    const key = job.id || `${(job.title || '').toLowerCase()}|${(job.company || '').toLowerCase()}`;
    const key2 = `${(job.title || '').toLowerCase().trim()}|${(job.company || '').toLowerCase().trim()}`;
    if (seen.has(key) || seen.has(key2)) continue;
    seen.add(key);
    seen.add(key2);
    out.push(job);
  }
  return out;
}

// Rank: known good wage first (higher pay first), then unknown wage,
// then most recently posted.
export function rank(jobs) {
  const wageTop = (j) => (j.wageKnown ? (j.hourlyMax ?? j.hourlyMin ?? 0) : -1);
  const time = (j) => (j.postedAt ? Date.parse(j.postedAt) || 0 : 0);
  return [...jobs].sort((a, b) => {
    const aw = wageTop(a), bw = wageTop(b);
    if (aw !== bw) return bw - aw;
    return time(b) - time(a);
  });
}

export function processJobs(rawJobs) {
  const kept = rawJobs.filter(keepJob);
  const unique = dedupe(kept);
  const ranked = rank(unique);
  return ranked.slice(0, CONFIG.maxResults);
}
