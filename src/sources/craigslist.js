// Craigslist Fresno — keyless bonus source (no signup required). Craigslist is
// where a lot of local, in-person, hands-on maintenance gigs get posted.
//
// Craigslist renders results client-side but embeds a JSON-LD ItemList in the
// page, which we parse. It's best-effort: Craigslist sometimes blocks
// datacenter IPs, so if it fails the run simply continues without it.

import { CONFIG } from '../config.js';
import { get } from '../http.js';
import { parseSalaryText, stableId } from '../normalize.js';

const SITE = 'https://fresno.craigslist.org';

export const name = 'Craigslist';

export function enabled() {
  return true; // no credentials needed
}

function extractJsonLd(html) {
  // Grab every <script type="application/ld+json"> ... </script> block.
  const blocks = [];
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    try {
      blocks.push(JSON.parse(m[1].trim()));
    } catch {
      /* ignore malformed block */
    }
  }
  return blocks;
}

export async function fetchJobs() {
  const all = [];
  // "jjj" is Craigslist's jobs category. Search a few of our terms.
  const terms = ['maintenance', 'facilities', 'janitorial', 'groundskeeper'];

  for (const term of terms) {
    const url = `${SITE}/search/jjj?query=${encodeURIComponent(term)}`;
    let res;
    try {
      res = await get(url, { timeoutMs: 20000 });
    } catch (err) {
      console.warn(`  [Craigslist] "${term}" failed: ${err.message}`);
      continue;
    }
    if (!res.ok) {
      console.warn(`  [Craigslist] "${term}" HTTP ${res.status}`);
      continue;
    }
    for (const block of extractJsonLd(res.body)) {
      const list = block?.itemListElement;
      if (!Array.isArray(list)) continue;
      for (const el of list) {
        const item = el.item || el;
        const title = item.name || item.title;
        const link = item.url || item['@id'];
        if (!title || !link) continue;
        const wage = parseSalaryText(item.baseSalary?.value?.value || title);
        all.push({
          id: stableId('craigslist', link, title),
          title: String(title).trim(),
          company: 'Craigslist post',
          location: item.jobLocation?.address?.addressLocality
            ? `${item.jobLocation.address.addressLocality}, CA`
            : 'Fresno, CA',
          url: link,
          source: name,
          postedAt: item.datePosted || undefined,
          description: '',
          salaryText: undefined,
          ...wage,
          remote: false,
        });
      }
    }
  }
  return all;
}
