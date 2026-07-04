// Adzuna is the primary source: a free, stable JSON job-search API that
// aggregates listings from many boards and — crucially — supports a salary
// filter, which is exactly what we need for the "$25/hr and up" requirement.
//
// Get free credentials in ~2 minutes at https://developer.adzuna.com/ and set:
//   ADZUNA_APP_ID, ADZUNA_APP_KEY
// If they're missing, this source is skipped (the run still works).

import { CONFIG } from '../config.js';
import { getJson } from '../http.js';
import { hourlyFromAnnual, stableId, snippet } from '../normalize.js';

const BASE = 'https://api.adzuna.com/v1/api/jobs/us/search';

export const name = 'Adzuna';

export function enabled() {
  return Boolean(process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY);
}

export async function fetchJobs() {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;
  const all = [];

  for (const term of CONFIG.searchTerms) {
    const params = new URLSearchParams({
      app_id: appId,
      app_key: appKey,
      results_per_page: '50',
      what: term,
      where: CONFIG.location.where,
      distance: String(Math.round(CONFIG.location.distanceMiles * 1.60934)), // km
      max_days_old: '30',
      sort_by: 'date',
      'content-type': 'application/json',
    });
    let data;
    try {
      data = await getJson(`${BASE}/1?${params.toString()}`);
    } catch (err) {
      console.warn(`  [Adzuna] "${term}" failed: ${err.message}`);
      continue;
    }
    for (const r of data.results || []) {
      const url = r.redirect_url || '';
      const wage = hourlyFromAnnual(r.salary_min, r.salary_max);
      const location = r.location?.display_name || CONFIG.location.where;
      all.push({
        id: stableId('adzuna', url, r.title),
        title: (r.title || '').replace(/<[^>]*>/g, '').trim(),
        company: r.company?.display_name || 'Company not listed',
        location,
        url,
        source: name,
        postedAt: r.created || undefined,
        description: snippet(r.description),
        salaryText:
          r.salary_min || r.salary_max
            ? `$${Math.round((r.salary_min || r.salary_max) / 2080)}–$${Math.round(
                (r.salary_max || r.salary_min) / 2080,
              )}/hr (est.)`
            : undefined,
        ...wage,
        remote: /remote/i.test(location) || Boolean(r.remote),
      });
    }
  }
  return all;
}
