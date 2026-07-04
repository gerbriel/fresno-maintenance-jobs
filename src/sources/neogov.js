// NEOGOV / GovernmentJobs.com — the platform most Central Valley public
// agencies use for hiring. High-value, very in-person, good pay + pension:
// City of Fresno, City of Clovis, and Fresno County all post maintenance,
// facilities, custodial, and equipment-operator roles here.
//
// No official API, so this is a best-effort scrape of each agency's public
// careers page. It parses embedded JSON-LD JobPosting data first, then falls
// back to job links in the markup. Fails silently per-agency (bad slug -> 404
// -> skipped) so the overall run always continues.
//
// If an agency's slug is wrong or its page is fully client-rendered, that
// agency yields nothing — check the Actions log line "NEOGOV: N raw listings"
// and adjust AGENCIES below.

import { get } from '../http.js';
import { hourlyFromPeriod, parseSalaryText, stableId, snippet } from '../normalize.js';

const BASE = 'https://www.governmentjobs.com/careers';

// slug = the path used at governmentjobs.com/careers/<slug>
const AGENCIES = [
  { slug: 'fresno', name: 'City of Fresno', city: 'Fresno' },
  { slug: 'clovis', name: 'City of Clovis', city: 'Clovis' },
  { slug: 'fresnocountyca', name: 'Fresno County', city: 'Fresno' },
];

export const name = 'NEOGOV';

export function enabled() {
  return true; // no credentials required
}

function wageFromJsonLd(baseSalary) {
  if (!baseSalary) return { wageKnown: false, hourlyMin: null, hourlyMax: null };
  const v = baseSalary.value || {};
  const min = parseFloat(v.minValue ?? v.value);
  const max = parseFloat(v.maxValue ?? v.value);
  const unit = v.unitText || baseSalary.unitText;
  if (Number.isNaN(min) && Number.isNaN(max)) {
    return parseSalaryText(String(v.value ?? ''));
  }
  return hourlyFromPeriod(min, max, unit);
}

function parseAgency(html, agency) {
  const jobs = [];

  // Preferred: JSON-LD JobPosting blocks.
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    let data;
    try {
      data = JSON.parse(m[1].trim());
    } catch {
      continue;
    }
    for (const it of Array.isArray(data) ? data : [data]) {
      if (it['@type'] !== 'JobPosting' || !it.title) continue;
      const url = it.url && it.url.startsWith('http') ? it.url : `${BASE}/${agency.slug}`;
      jobs.push({
        id: stableId('neogov', url, `${agency.slug}:${it.title}`),
        title: it.title,
        company: agency.name,
        location: `${agency.city}, CA`,
        url,
        source: name,
        postedAt: it.datePosted || undefined,
        description: snippet(it.description),
        salaryText: undefined,
        remote: false,
        ...wageFromJsonLd(it.baseSalary),
      });
    }
  }
  if (jobs.length) return jobs;

  // Fallback: anchor links to individual postings.
  const linkRe = /<a[^>]+href=["']([^"']*\/careers\/[^"']*\/jobs\/\d+[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const seen = new Set();
  let a;
  while ((a = linkRe.exec(html)) !== null) {
    const href = a[1].startsWith('http') ? a[1] : `https://www.governmentjobs.com${a[1]}`;
    const title = a[2].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!title || seen.has(href)) continue;
    seen.add(href);
    jobs.push({
      id: stableId('neogov', href, `${agency.slug}:${title}`),
      title,
      company: agency.name,
      location: `${agency.city}, CA`,
      url: href,
      source: name,
      postedAt: undefined,
      description: '',
      salaryText: undefined,
      remote: false,
      wageKnown: false,
      hourlyMin: null,
      hourlyMax: null,
    });
  }
  return jobs;
}

export async function fetchJobs() {
  const all = [];
  for (const agency of AGENCIES) {
    const url = `${BASE}/${agency.slug}?keyword=maintenance`;
    let res;
    try {
      res = await get(url, { timeoutMs: 20000 });
    } catch (err) {
      console.warn(`  [NEOGOV] ${agency.name} failed: ${err.message}`);
      continue;
    }
    if (!res.ok) {
      console.warn(`  [NEOGOV] ${agency.name} HTTP ${res.status}`);
      continue;
    }
    all.push(...parseAgency(res.body, agency));
  }
  return all;
}
