// Builds the outputs your brother actually uses:
//   public/index.html  — a clean, phone-friendly job board (tap to apply)
//   public/jobs.csv    — spreadsheet version
//   public/jobs.json   — raw data (for debugging / reuse)

import { CONFIG } from './config.js';

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

function wageBadge(job) {
  if (!job.wageKnown) return { text: 'Pay not listed', cls: 'wage-unknown' };
  const lo = job.hourlyMin, hi = job.hourlyMax;
  const text =
    lo && hi && lo !== hi
      ? `$${lo.toFixed(0)}–$${hi.toFixed(0)}/hr`
      : `$${(hi ?? lo).toFixed(0)}/hr`;
  const good = (hi ?? lo) >= CONFIG.minHourly;
  return { text, cls: good ? 'wage-good' : 'wage-low' };
}

function timeAgo(iso) {
  if (!iso) return '';
  const then = Date.parse(iso);
  if (!then) return '';
  const days = Math.floor((Date.now() - then) / 86400000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days} days ago`;
  return new Date(then).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function renderCsv(jobs) {
  const cols = ['Title', 'Company', 'Location', 'Pay (hourly)', 'Source', 'Posted', 'Apply URL'];
  const cell = (v) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = jobs.map((j) => {
    const w = wageBadge(j);
    return [j.title, j.company, j.location, w.text, j.source, j.postedAt || '', j.url]
      .map(cell)
      .join(',');
  });
  return [cols.join(','), ...rows].join('\n');
}

export function renderHtml(jobs, meta = {}) {
  const updated = meta.updatedAt || new Date().toISOString();
  const updatedLabel = new Date(updated).toLocaleString('en-US', {
    timeZone: 'America/Los_Angeles',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const sourceCounts = jobs.reduce((acc, j) => {
    acc[j.source] = (acc[j.source] || 0) + 1;
    return acc;
  }, {});
  const sourceLine = Object.entries(sourceCounts)
    .map(([s, n]) => `${esc(s)}: ${n}`)
    .join(' · ');

  const cards = jobs
    .map((j, i) => {
      const w = wageBadge(j);
      const posted = timeAgo(j.postedAt);
      const searchBlob = esc(`${j.title} ${j.company} ${j.location} ${j.source}`.toLowerCase());
      return `
    <article class="card" data-i="${i}" data-search="${searchBlob}" data-wage="${
        j.wageKnown ? (j.hourlyMax ?? j.hourlyMin ?? 0) : -1
      }" data-known="${j.wageKnown ? 1 : 0}">
      <div class="card-top">
        <span class="badge ${w.cls}">${esc(w.text)}</span>
        <span class="src">${esc(j.source)}</span>
      </div>
      <h2 class="title">${esc(j.title)}</h2>
      <div class="meta">
        <span class="company">${esc(j.company)}</span>
        <span class="dot">•</span>
        <span class="loc">${esc(j.location)}</span>
        ${posted ? `<span class="dot">•</span><span class="posted">${esc(posted)}</span>` : ''}
      </div>
      ${j.description ? `<p class="desc">${esc(j.description)}</p>` : ''}
      <a class="apply" href="${esc(j.url)}" target="_blank" rel="noopener">View &amp; Apply →</a>
    </article>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="light dark" />
<title>Maintenance Jobs — ${esc(CONFIG.areaLabel)}</title>
<style>
  :root {
    --bg:#f4f6f9; --card:#fff; --ink:#1a2230; --muted:#5b6675; --line:#e4e8ee;
    --brand:#2563eb; --brand-ink:#fff; --good:#166534; --good-bg:#dcfce7;
    --low:#9a3412; --low-bg:#ffedd5; --unk:#475569; --unk-bg:#e9edf2;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg:#0f141b; --card:#171e28; --ink:#eaf0f7; --muted:#9aa7b8; --line:#26313f;
      --brand:#3b82f6; --good:#86efac; --good-bg:#14351f; --low:#fdba74; --low-bg:#3a2410;
      --unk:#a8b3c2; --unk-bg:#222c38;
    }
  }
  * { box-sizing:border-box; }
  body { margin:0; background:var(--bg); color:var(--ink);
    font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif; }
  header { position:sticky; top:0; z-index:10; background:var(--brand); color:var(--brand-ink);
    padding:16px 18px 14px; box-shadow:0 2px 10px rgba(0,0,0,.12); }
  header h1 { margin:0 0 2px; font-size:19px; font-weight:700; }
  header .sub { font-size:13px; opacity:.92; }
  .wrap { max-width:720px; margin:0 auto; padding:14px 14px 60px; }
  .controls { display:flex; gap:8px; flex-wrap:wrap; margin:14px 0 6px; }
  .controls input, .controls select {
    font-size:15px; padding:10px 12px; border:1px solid var(--line); border-radius:10px;
    background:var(--card); color:var(--ink); }
  .controls input { flex:1 1 180px; }
  .count { color:var(--muted); font-size:13px; margin:4px 2px 12px; }
  .card { background:var(--card); border:1px solid var(--line); border-radius:14px;
    padding:14px 15px; margin-bottom:12px; box-shadow:0 1px 2px rgba(0,0,0,.04); }
  .card-top { display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; gap:8px; }
  .badge { font-size:13px; font-weight:700; padding:4px 9px; border-radius:999px; white-space:nowrap; }
  .wage-good { color:var(--good); background:var(--good-bg); }
  .wage-low  { color:var(--low);  background:var(--low-bg); }
  .wage-unknown { color:var(--unk); background:var(--unk-bg); }
  .src { font-size:12px; color:var(--muted); text-transform:uppercase; letter-spacing:.04em; }
  .title { font-size:17px; margin:2px 0 6px; line-height:1.3; }
  .meta { font-size:13.5px; color:var(--muted); display:flex; flex-wrap:wrap; gap:6px; align-items:center; }
  .dot { opacity:.5; }
  .desc { font-size:14px; color:var(--muted); margin:10px 0 0; }
  .apply { display:inline-block; margin-top:12px; background:var(--brand); color:#fff;
    text-decoration:none; font-weight:600; font-size:15px; padding:11px 16px; border-radius:10px; }
  .apply:active { transform:translateY(1px); }
  .empty { text-align:center; color:var(--muted); padding:40px 10px; }
  footer { text-align:center; color:var(--muted); font-size:12px; padding:24px 10px; }
  a.link { color:var(--brand); }
</style>
</head>
<body>
<header>
  <h1>🔧 Maintenance Jobs — ${esc(CONFIG.areaLabel)}</h1>
  <div class="sub">In-person roles, $${esc(CONFIG.minHourly)}/hr and up · for ${esc(
    CONFIG.candidateName,
  )}</div>
</header>
<div class="wrap">
  <div class="controls">
    <input id="q" type="search" placeholder="Filter by keyword, company, city…" autocomplete="off" />
    <select id="sort">
      <option value="wage">Sort: Highest pay</option>
      <option value="recent">Sort: Most recent</option>
    </select>
    <select id="paid">
      <option value="all">All jobs</option>
      <option value="known">Pay listed only</option>
    </select>
  </div>
  <div class="count" id="count"></div>
  <div id="list">
    ${jobs.length ? cards : '<div class="empty">No matching jobs right now. Check back tomorrow — this updates daily.</div>'}
  </div>
</div>
<footer>
  Updated ${esc(updatedLabel)} (Pacific) · ${jobs.length} listings · ${esc(sourceLine)}<br />
  <a class="link" href="jobs.csv">Download spreadsheet (CSV)</a>
  &nbsp;·&nbsp; Always verify the job and never pay to apply.
</footer>
<script>
  const list = document.getElementById('list');
  const cards = Array.from(list.querySelectorAll('.card'));
  const q = document.getElementById('q');
  const sortSel = document.getElementById('sort');
  const paidSel = document.getElementById('paid');
  const count = document.getElementById('count');

  function apply() {
    const term = q.value.trim().toLowerCase();
    const paidOnly = paidSel.value === 'known';
    let visible = 0;
    cards.forEach((c) => {
      const matches = !term || c.dataset.search.includes(term);
      const paidOk = !paidOnly || c.dataset.known === '1';
      const show = matches && paidOk;
      c.style.display = show ? '' : 'none';
      if (show) visible++;
    });
    const sorted = cards.slice().sort((a, b) => {
      if (sortSel.value === 'wage') return (b.dataset.wage - a.dataset.wage);
      return (b.dataset.i - a.dataset.i) * -1; // keep server order (already recent-ish)
    });
    sorted.forEach((c) => list.appendChild(c));
    count.textContent = visible + ' of ' + cards.length + ' jobs shown';
  }
  q.addEventListener('input', apply);
  sortSel.addEventListener('change', apply);
  paidSel.addEventListener('change', apply);
  apply();
</script>
</body>
</html>`;
}
