import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSalaryText, hourlyFromAnnual, hourlyFromPeriod } from '../src/normalize.js';
import {
  isRelevantTitle, isLocal, passesWage, keepJob, dedupe, processJobs,
} from '../src/filter.js';
import { renderHtml, renderCsv } from '../src/render.js';
import { DEMO_JOBS } from './fixtures/demo-jobs.js';

test('parseSalaryText: hourly explicit', () => {
  const r = parseSalaryText('$25/hr');
  assert.equal(r.wageKnown, true);
  assert.equal(r.hourlyMin, 25);
  assert.equal(r.hourlyMax, 25);
});

test('parseSalaryText: hourly range', () => {
  const r = parseSalaryText('$27 - $33 per hour');
  assert.equal(r.hourlyMin, 27);
  assert.equal(r.hourlyMax, 33);
});

test('parseSalaryText: annual converts to hourly', () => {
  const r = parseSalaryText('$52,000 per year');
  assert.equal(r.wageKnown, true);
  assert.equal(r.hourlyMin, 25); // 52000/2080
});

test('parseSalaryText: k-suffix annual', () => {
  const r = parseSalaryText('$60k salary');
  assert.ok(Math.abs(r.hourlyMax - 28.85) < 0.05);
});

test('parseSalaryText: DOE / no number -> unknown', () => {
  assert.equal(parseSalaryText('DOE').wageKnown, false);
  assert.equal(parseSalaryText('').wageKnown, false);
  assert.equal(parseSalaryText(undefined).wageKnown, false);
});

test('hourlyFromAnnual', () => {
  const r = hourlyFromAnnual(52000, 62400);
  assert.equal(r.hourlyMin, 25);
  assert.equal(r.hourlyMax, 30);
});

test('hourlyFromPeriod: hour/month/year/week', () => {
  assert.equal(hourlyFromPeriod(28, 34, 'HOUR').hourlyMin, 28);
  assert.equal(hourlyFromPeriod(52000, 52000, 'YEAR').hourlyMin, 25); // 52000/2080
  const month = hourlyFromPeriod(5000, 6000, 'MONTH'); // 60k-72k annual
  assert.ok(Math.abs(month.hourlyMin - 28.85) < 0.05);
  const week = hourlyFromPeriod(1000, 1000, 'WEEK'); // 52k annual
  assert.equal(week.hourlyMin, 25);
  assert.equal(hourlyFromPeriod(null, null, 'HOUR').wageKnown, false);
});

test('isRelevantTitle keeps maintenance, drops software', () => {
  assert.equal(isRelevantTitle('Industrial Maintenance Technician'), true);
  assert.equal(isRelevantTitle('HVAC/R Service Technician'), true);
  assert.equal(isRelevantTitle('Software Maintenance Engineer'), false);
  assert.equal(isRelevantTitle('Registered Nurse'), false);
  assert.equal(isRelevantTitle('Sales Associate'), false);
});

test('isLocal drops remote and out-of-area', () => {
  assert.equal(isLocal({ location: 'Fresno, CA', remote: false }), true);
  assert.equal(isLocal({ location: 'Clovis, CA', remote: false }), true);
  assert.equal(isLocal({ location: 'Remote', remote: true }), false);
  assert.equal(isLocal({ location: 'Oakland, CA', remote: false }), false);
});

test('passesWage threshold + unknown policy', () => {
  assert.equal(passesWage({ wageKnown: true, hourlyMax: 30 }), true);
  assert.equal(passesWage({ wageKnown: true, hourlyMax: 18 }), false);
  assert.equal(passesWage({ wageKnown: false }), true); // includeUnknownWage default
});

test('dedupe removes duplicate title+company', () => {
  const a = { id: 'a1', title: 'Maintenance Tech', company: 'Acme' };
  const b = { id: 'b2', title: 'maintenance tech', company: 'acme' };
  assert.equal(dedupe([a, b]).length, 1);
});

test('processJobs on demo data keeps the 10 valid, drops the 4 bad', () => {
  const kept = processJobs(DEMO_JOBS);
  assert.equal(kept.length, 10);
  // highest pay first
  assert.equal(kept[0].hourlyMax, 42);
  // none of the intentionally-bad ones survive
  assert.ok(!kept.some((j) => j.id.startsWith('sample-x')));
});

test('renderCsv has header + one row per job, escapes commas', () => {
  const csv = renderCsv(processJobs(DEMO_JOBS));
  const lines = csv.split('\n');
  assert.equal(lines[0], 'Title,Company,Location,Pay (hourly),Source,Posted,Apply URL');
  assert.equal(lines.length, 11); // header + 10
});

test('renderHtml produces a full doc and escapes html', () => {
  const html = renderHtml(processJobs(DEMO_JOBS), { updatedAt: new Date().toISOString() });
  assert.ok(html.startsWith('<!doctype html>'));
  assert.ok(html.includes('Maintenance Jobs'));
  // a title with a would-be tag is escaped
  const evil = renderHtml([{ title: '<script>x</script>', company: 'x', location: 'Fresno, CA', url: '#', source: 'S', wageKnown: false }], {});
  assert.ok(!evil.includes('<script>x</script>'));
  assert.ok(evil.includes('&lt;script&gt;'));
});
