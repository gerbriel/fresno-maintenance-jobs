// Orchestrator: run every enabled source, filter/dedupe/rank the results,
// and write the web page + CSV + JSON into public/.
//
//   node src/index.js         # real run (uses whatever API keys are set)
//   node src/index.js --demo  # offline run with sample data (no network)

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CONFIG } from './config.js';
import { processJobs } from './filter.js';
import { renderHtml, renderCsv } from './render.js';
import * as adzuna from './sources/adzuna.js';
import * as jsearch from './sources/jsearch.js';
import * as usajobs from './sources/usajobs.js';
import * as edjoin from './sources/edjoin.js';
import * as neogov from './sources/neogov.js';
import { DEMO_JOBS } from '../test/fixtures/demo-jobs.js';

const SOURCES = [adzuna, jsearch, usajobs, edjoin, neogov];

async function collect() {
  const raw = [];
  for (const source of SOURCES) {
    if (!source.enabled()) {
      console.log(`• ${source.name}: skipped (no API key set)`);
      continue;
    }
    try {
      const jobs = await source.fetchJobs();
      console.log(`• ${source.name}: ${jobs.length} raw listings`);
      raw.push(...jobs);
    } catch (err) {
      console.warn(`• ${source.name}: failed — ${err.message}`);
    }
  }
  return raw;
}

async function main() {
  const demo = process.argv.includes('--demo');
  console.log(`\n🔧 Fresno/Clovis maintenance-job scraper ${demo ? '(DEMO)' : ''}\n`);

  const raw = demo ? DEMO_JOBS : await collect();
  const jobs = processJobs(raw);

  console.log(`\n→ ${raw.length} collected, ${jobs.length} kept after filtering.\n`);

  const outDir = CONFIG.outDir;
  await mkdir(outDir, { recursive: true });
  const meta = { updatedAt: new Date().toISOString() };
  await writeFile(join(outDir, 'index.html'), renderHtml(jobs, meta));
  await writeFile(join(outDir, 'jobs.csv'), renderCsv(jobs));
  await writeFile(join(outDir, 'jobs.json'), JSON.stringify({ meta, jobs }, null, 2));

  console.log(`Wrote ${outDir}/index.html, jobs.csv, jobs.json`);

  if (!demo && jobs.length === 0) {
    console.log(
      '\n⚠️  No jobs found. Set ADZUNA_APP_ID / ADZUNA_APP_KEY (free) for reliable results.',
    );
  }
}

main().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
