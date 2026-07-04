// JSearch (via RapidAPI) — the widest-coverage source. It returns listings
// aggregated from Google for Jobs, which pulls in Indeed, LinkedIn,
// ZipRecruiter, Glassdoor, and company career pages. This is the sanctioned
// way to reach those boards (they have no open API of their own and forbid
// direct scraping).
//
// Get a free key: https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch
// then set:  JSEARCH_RAPIDAPI_KEY
// Missing key -> source skipped.

import { getJson } from '../http.js';
import { hourlyFromPeriod, stableId, snippet } from '../normalize.js';

const HOST = 'jsearch.p.rapidapi.com';
const BASE = `https://${HOST}/search`;

export const name = 'JSearch';

export function enabled() {
  return Boolean(process.env.JSEARCH_RAPIDAPI_KEY);
}

export async function fetchJobs() {
  const headers = {
    'X-RapidAPI-Key': process.env.JSEARCH_RAPIDAPI_KEY,
    'X-RapidAPI-Host': HOST,
  };
  const all = [];

  // Keep the query list short to respect the free-tier request quota.
  const queries = [
    'maintenance technician',
    'facilities maintenance',
    'industrial maintenance',
    'hvac technician',
    'custodian groundskeeper',
  ];

  for (const q of queries) {
    const params = new URLSearchParams({
      query: `${q} in Fresno, CA`,
      page: '1',
      num_pages: '1',
      date_posted: 'month',
      remote_jobs_only: 'false',
    });
    let data;
    try {
      data = await getJson(`${BASE}?${params.toString()}`, { headers });
    } catch (err) {
      console.warn(`  [JSearch] "${q}" failed: ${err.message}`);
      continue;
    }
    for (const r of data.data || []) {
      const url = r.job_apply_link || r.job_google_link || '';
      const city = r.job_city || 'Fresno';
      const state = r.job_state || 'CA';
      const location = `${city}, ${state}`;
      const wage = hourlyFromPeriod(r.job_min_salary, r.job_max_salary, r.job_salary_period);
      all.push({
        id: stableId('jsearch', r.job_id || url, r.job_title),
        title: r.job_title || '',
        company: r.employer_name || 'Company not listed',
        location,
        url,
        source: name,
        postedAt: r.job_posted_at_datetime_utc || undefined,
        description: snippet(r.job_description),
        salaryText: r.job_salary || undefined,
        ...wage,
        remote: Boolean(r.job_is_remote),
      });
    }
  }
  return all;
}
