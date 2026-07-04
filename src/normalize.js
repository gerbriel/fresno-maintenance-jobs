// Turns raw listings from any source into one common shape, and figures out
// the hourly wage (converting annual salaries to hourly at 2080 hrs/year).

const HOURS_PER_YEAR = 2080;

/** @typedef {Object} Job
 * @property {string} id
 * @property {string} title
 * @property {string} company
 * @property {string} location
 * @property {string} url
 * @property {string} source
 * @property {string=} postedAt        ISO date
 * @property {string} description       short snippet
 * @property {string=} salaryText       raw pay string if any
 * @property {number|null} hourlyMin
 * @property {number|null} hourlyMax
 * @property {boolean} wageKnown
 * @property {boolean} remote
 */

const round2 = (n) => Math.round(n * 100) / 100;

// Pull dollar amounts out of a free-text pay string and normalize to hourly.
// Handles "$25/hr", "$25 - $30 per hour", "$52,000/year", "$52k-$60k",
// "compensation: 60000 annually", "DOE".
export function parseSalaryText(text) {
  if (!text) return { hourlyMin: null, hourlyMax: null, wageKnown: false };
  const raw = String(text).toLowerCase();

  // Grab numbers like 25, 25.50, 52,000, 52k
  const nums = [];
  const re = /\$?\s*([0-9][0-9,]*(?:\.[0-9]+)?)\s*(k)?/g;
  let m;
  while ((m = re.exec(raw)) !== null) {
    let n = parseFloat(m[1].replace(/,/g, ''));
    if (m[2] === 'k') n *= 1000;
    if (!Number.isNaN(n) && n > 0) nums.push(n);
  }
  if (nums.length === 0) return { hourlyMin: null, hourlyMax: null, wageKnown: false };

  const isHourly = /(per\s*hour|\/\s*hr|\bhourly\b|\/hour|an hour|hr\b)/.test(raw);
  const isAnnual = /(per\s*year|\/\s*yr|\byear\b|annual|annually|\/year|salary)/.test(raw);

  const toHourly = (n) => {
    if (isHourly) return n;
    if (isAnnual) return n / HOURS_PER_YEAR;
    // No explicit period: infer from magnitude.
    return n >= 1000 ? n / HOURS_PER_YEAR : n;
  };

  const hourly = nums.map(toHourly).filter((n) => n > 0 && n < 500);
  if (hourly.length === 0) return { hourlyMin: null, hourlyMax: null, wageKnown: false };
  return {
    hourlyMin: round2(Math.min(...hourly)),
    hourlyMax: round2(Math.max(...hourly)),
    wageKnown: true,
  };
}

// For sources that give a numeric min/max plus a pay period (HOUR/WEEK/
// MONTH/YEAR), e.g. JSearch and NEOGOV. Normalizes everything to hourly.
export function hourlyFromPeriod(min, max, period) {
  if (!min && !max) return { hourlyMin: null, hourlyMax: null, wageKnown: false };
  const lo = min || max;
  const hi = max || min;
  switch (String(period || '').toUpperCase()) {
    case 'HOUR':
    case 'HOURLY':
      return parseSalaryText(`$${lo}-$${hi} per hour`);
    case 'DAY':
    case 'DAILY':
      return hourlyFromAnnual(lo * 260, hi * 260);
    case 'WEEK':
    case 'WEEKLY':
      return hourlyFromAnnual(lo * 52, hi * 52);
    case 'MONTH':
    case 'MONTHLY':
      return hourlyFromAnnual(lo * 12, hi * 12);
    default: // YEAR / annual / unspecified — hourlyFromAnnual infers by magnitude
      return hourlyFromAnnual(lo, hi);
  }
}

// For sources that give numeric annual min/max (e.g. Adzuna).
export function hourlyFromAnnual(min, max) {
  const vals = [min, max].filter((n) => typeof n === 'number' && n > 0);
  if (vals.length === 0) return { hourlyMin: null, hourlyMax: null, wageKnown: false };
  const toH = (n) => (n >= 1000 ? n / HOURS_PER_YEAR : n); // some feeds already send hourly
  return {
    hourlyMin: round2(Math.min(...vals.map(toH))),
    hourlyMax: round2(Math.max(...vals.map(toH))),
    wageKnown: true,
  };
}

export function stableId(source, url, title) {
  const basis = `${source}::${url || title}`;
  let h = 0;
  for (let i = 0; i < basis.length; i++) {
    h = (h * 31 + basis.charCodeAt(i)) | 0;
  }
  return `${source.toLowerCase()}-${(h >>> 0).toString(36)}`;
}

export function snippet(text, len = 220) {
  if (!text) return '';
  const clean = String(text).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return clean.length > len ? clean.slice(0, len - 1).trimEnd() + '…' : clean;
}
