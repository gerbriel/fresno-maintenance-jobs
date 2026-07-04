// USAJobs is a stable, free government API. Good for steady, well-paying
// in-person federal maintenance roles in the Fresno area (VA hospital,
// federal buildings, USDA facilities, etc.).
//
// Get a free API key at https://developer.usajobs.gov/APIRequest and set:
//   USAJOBS_EMAIL   (the email you registered)
//   USAJOBS_KEY     (the Authorization-Key they email you)
// Missing keys -> source skipped.

import { CONFIG } from '../config.js';
import { getJson } from '../http.js';
import { hourlyFromAnnual, parseSalaryText, stableId, snippet } from '../normalize.js';

const BASE = 'https://data.usajobs.gov/api/search';

export const name = 'USAJobs';

export function enabled() {
  return Boolean(process.env.USAJOBS_EMAIL && process.env.USAJOBS_KEY);
}

export async function fetchJobs() {
  const headers = {
    Host: 'data.usajobs.gov',
    'User-Agent': process.env.USAJOBS_EMAIL,
    'Authorization-Key': process.env.USAJOBS_KEY,
  };
  const all = [];

  for (const term of ['maintenance', 'facilities', 'mechanic', 'custodian']) {
    const params = new URLSearchParams({
      Keyword: term,
      LocationName: 'Fresno, California',
      Radius: String(CONFIG.location.distanceMiles),
      ResultsPerPage: '50',
    });
    let data;
    try {
      data = await getJson(`${BASE}?${params.toString()}`, { headers });
    } catch (err) {
      console.warn(`  [USAJobs] "${term}" failed: ${err.message}`);
      continue;
    }
    const items = data.SearchResult?.SearchResultItems || [];
    for (const item of items) {
      const d = item.MatchedObjectDescriptor || {};
      const pay = (d.PositionRemuneration || [])[0] || {};
      const min = parseFloat(pay.MinimumRange);
      const max = parseFloat(pay.MaximumRange);
      const perHour = /hour/i.test(pay.RateIntervalCode || '');
      const wage = perHour
        ? parseSalaryText(`$${min}-$${max} per hour`)
        : hourlyFromAnnual(min, max);
      const location =
        (d.PositionLocationDisplay || (d.PositionLocation || [])[0]?.LocationName) || 'Fresno, CA';
      all.push({
        id: stableId('usajobs', d.PositionURI, d.PositionTitle),
        title: d.PositionTitle || '',
        company: d.OrganizationName || d.DepartmentName || 'Federal Government',
        location,
        url: d.PositionURI || d.ApplyURI?.[0] || '',
        source: name,
        postedAt: d.PublicationStartDate || undefined,
        description: snippet(d.UserArea?.Details?.JobSummary || d.QualificationSummary),
        salaryText: pay.Description || undefined,
        ...wage,
        remote: /remote|telework/i.test(location),
      });
    }
  }
  return all;
}
