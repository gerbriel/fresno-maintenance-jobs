// EdJoin — California K-12 & community-college job board. The single most
// relevant *local* source for a district maintenance hire: Fresno Unified,
// Clovis Unified, and State Center CCD post maintenance, custodial,
// groundskeeper, and HVAC roles here with good pay + benefits.
//
// No official API, so this is a best-effort HTML scrape scoped to Fresno
// County (countyID=10). It parses embedded JSON-LD first, then falls back to
// job-posting links in the markup. If EdJoin changes its markup or serves the
// results only via client-side JS, this source returns nothing and the run
// continues without it — check the Actions log and adjust the selectors below.

import { get } from '../http.js';
import { parseSalaryText, stableId } from '../normalize.js';

const SITE = 'https://www.edjoin.org';
const FRESNO_COUNTY_ID = 10;

export const name = 'EdJoin';

export function enabled() {
  return true; // no credentials required
}

function fromJsonLd(html) {
  const jobs = [];
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    let data;
    try {
      data = JSON.parse(m[1].trim());
    } catch {
      continue;
    }
    const items = Array.isArray(data) ? data : [data];
    for (const it of items) {
      if (it['@type'] !== 'JobPosting') continue;
      const title = it.title;
      const url = it.url || it.sameAs;
      if (!title || !url) continue;
      const org = it.hiringOrganization?.name || 'School District';
      const city = it.jobLocation?.address?.addressLocality;
      const wage = parseSalaryText(
        it.baseSalary?.value?.value || it.baseSalary?.value?.minValue || '',
      );
      jobs.push({
        title,
        url: url.startsWith('http') ? url : `${SITE}${url}`,
        company: org,
        location: city ? `${city}, CA` : 'Fresno County, CA',
        postedAt: it.datePosted || undefined,
        ...wage,
      });
    }
  }
  return jobs;
}

function fromLinks(html) {
  // Fallback: anchors that point at a job posting, e.g.
  // <a href="/Home/JobPosting/123456">Maintenance Worker I</a>
  const jobs = [];
  const re = /<a[^>]+href=["'](\/Home\/JobPosting\/\d+[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  const seen = new Set();
  while ((m = re.exec(html)) !== null) {
    const url = `${SITE}${m[1]}`;
    const title = m[2].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!title || seen.has(url)) continue;
    seen.add(url);
    jobs.push({
      title,
      url,
      company: 'School District (EdJoin)',
      location: 'Fresno County, CA',
      postedAt: undefined,
      wageKnown: false,
      hourlyMin: null,
      hourlyMax: null,
    });
  }
  return jobs;
}

export async function fetchJobs() {
  const all = [];
  for (const keyword of ['maintenance', 'custodian', 'groundskeeper']) {
    const url = `${SITE}/Home/Jobs?keywords=${encodeURIComponent(keyword)}&countyID=${FRESNO_COUNTY_ID}`;
    let res;
    try {
      res = await get(url, { timeoutMs: 20000 });
    } catch (err) {
      console.warn(`  [EdJoin] "${keyword}" failed: ${err.message}`);
      continue;
    }
    if (!res.ok) {
      console.warn(`  [EdJoin] "${keyword}" HTTP ${res.status}`);
      continue;
    }
    const parsed = fromJsonLd(res.body);
    const found = parsed.length ? parsed : fromLinks(res.body);
    for (const j of found) {
      all.push({
        id: stableId('edjoin', j.url, j.title),
        source: name,
        description: '',
        salaryText: undefined,
        remote: false,
        wageKnown: false,
        hourlyMin: null,
        hourlyMax: null,
        ...j,
      });
    }
  }
  return all;
}
