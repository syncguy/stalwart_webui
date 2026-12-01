// Pure editor regression: real local Date behavior in three time zones.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { webuiRuParseServerClock, webuiRuServerNow, WebuiRuServerClockError } from '../src/features/dashboard/webuiRuServerClock.ts';
import { WEBUI_RU_METRIC_EPOCH_MS, webuiRuMinPeriodDate, webuiRuFormatTimeInput, webuiRuPeriodDraft, webuiRuValidatePeriod } from '../src/features/dashboard/webuiRuPeriodDraft.ts';

if (!process.argv.includes('--zone')) {
  for (const TZ of ['UTC', 'Asia/Tomsk', 'America/New_York']) {
    const r = spawnSync(process.execPath, [import.meta.filename, '--zone'], { env: { ...process.env, TZ }, stdio: 'inherit' });
    assert.equal(r.status, 0, TZ);
  }
} else {
  const now = new Date('2026-12-01T12:00:00');
  const original = { from: new Date('2026-11-28T10:11:12.345'), to: new Date('2026-11-29T16:17:18.678') };
  let count = 0;
  const draft = (from, to) => {
    const d = webuiRuPeriodDraft(original);
    for (const [edge, fields] of [['from', from], ['to', to]]) {
      if (fields) Object.assign(d[edge], { date: fields[0], time: fields[1] });
    }
    return d;
  };
  const valid = (d, from, to) => {
    const r = webuiRuValidatePeriod(d, now);
    assert.equal(r.ok, true, JSON.stringify(r));
    assert.equal(r.from.toISOString(), from.toISOString());
    assert.equal(r.to.toISOString(), to.toISOString());
    count++;
  };
  const invalid = (d, reason) => {
    const r = webuiRuValidatePeriod(d, now);
    assert.equal(r.ok, false, JSON.stringify(r));
    assert.equal(r.reason, reason, JSON.stringify(r));
    count++;
  };
  for (const [input, expected] of [
    ['', ''], ['0', '0'], ['2', '2'], ['09', '09'], ['12:', '12:'],
    ['123', '12:3'], ['1234', '12:34'], ['0000', '00:00'], ['2359', '23:59'],
    ['23:5', '23:5'], ['23:59', '23:59'], ['444444444', null], ['00000', null],
    ['3', null], ['24', null], ['24:00', null], ['12:6', null], ['12:60', null],
    ['12:345', null], ['12::', null], ['12.34', null], ['ab', null], [' 1234', null],
  ]) {
    assert.equal(webuiRuFormatTimeInput(input), expected, JSON.stringify(input));
    count++;
  }
  const clock = webuiRuParseServerClock('Tue, 01 Dec 2026 12:00:34 GMT', 100);
  assert.equal(webuiRuServerNow(clock, 100).toISOString(), '2026-12-01T12:00:34.000Z');
  assert.equal(webuiRuServerNow(clock, 850).toISOString(), '2026-12-01T12:00:34.750Z');
  assert.equal(webuiRuServerNow(clock, 50).toISOString(), '2026-12-01T12:00:34.000Z');
  count += 3;
  for (const bad of [null, '', 'not a date', '2026-12-01T12:00:34Z',
    'Mon, 01 Dec 2026 12:00:34 GMT', 'Thu, 01 Jan 1970 00:00:00 GMT']) {
    assert.throws(() => webuiRuParseServerClock(bad, 100), WebuiRuServerClockError);
    count++;
  }
  assert.equal(new Date(WEBUI_RU_METRIC_EPOCH_MS).toISOString(), '2021-09-22T03:06:40.000Z');
  const minDate = process.env.TZ === 'America/New_York' ? '2021-09-21' : '2021-09-22';
  const beforeMin = process.env.TZ === 'America/New_York' ? '2021-09-20' : '2021-09-21';
  assert.equal(webuiRuMinPeriodDate(), minDate);
  valid(draft([minDate, ''], [minDate, '']), new Date(minDate + 'T00:00:00'), new Date(minDate + 'T23:59:59.999'));
  invalid(draft([beforeMin, '']), 'bounds');
  invalid(draft([minDate, ''], [beforeMin, '']), 'bounds');
  const nextYear = draft(['2027-01-01', ''], ['2027-01-01', '']);
  invalid(nextYear, 'future');
  assert.equal(webuiRuValidatePeriod(nextYear, new Date('2027-01-01T12:00:00')).ok, true);
  count += 3;
  valid(draft(), original.from, original.to);
  const day = draft(['2026-11-29', ''], ['2026-11-29', '']);
  const offsets = {
    UTC: ['2026-11-29T00:00:00.000Z', '2026-11-29T23:59:59.999Z'],
    'Asia/Tomsk': ['2026-11-28T17:00:00.000Z', '2026-11-29T16:59:59.999Z'],
    'America/New_York': ['2026-11-29T05:00:00.000Z', '2026-11-30T04:59:59.999Z'],
  }[process.env.TZ];
  valid(day, new Date(offsets[0]), new Date(offsets[1]));
  const saved = webuiRuValidatePeriod(day, now);
  const reopened = webuiRuPeriodDraft(saved);
  assert.equal(reopened.from.time, '');
  assert.equal(reopened.to.time, '');
  valid(reopened, saved.from, saved.to);
  valid(draft(['2026-11-29', '09:15'], ['2026-11-29', '']), new Date('2026-11-29T09:15:00'), saved.to);
  valid(draft(['2026-11-29', ''], ['2026-11-29', '15:30']), saved.from, new Date('2026-11-29T15:30:00'));
  valid(draft(['2026-12-01', ''], ['2026-12-01', '']), new Date('2026-12-01T00:00:00'), new Date('2026-12-01T23:59:59.999'));
  valid(draft(['2024-02-29', ''], ['2024-03-01', '']), new Date('2024-02-29T00:00:00'), new Date('2024-03-01T23:59:59.999'));
  for (const [date, time, reason] of [
    ['', '', 'missingDate'], ['123456-01-01', '', 'invalidDate'], ['9999-01-01', '', 'future'],
    ['1969-12-31', '', 'bounds'], ['2026-02-29', '', 'invalidDate'], ['2026-04-31', '', 'invalidDate'],
    ['2026-11-29', '09:', 'invalidTime'], ['2026-11-29', '24:00', 'invalidTime'],
    ['2026-11-29', '10:60', 'invalidTime'], ['2026-11-29', '10:10:10', 'invalidTime'],
    ['2026-12-02', '', 'future'], ['2026-12-01', '12:01', 'future'],
  ]) invalid(draft([date, time]), reason);
  invalid(draft(['2026-11-30', ''], ['2026-11-29', '']), 'order');
  invalid(draft(['2026-11-29', '10:00'], ['2026-11-29', '10:00']), 'order');
  invalid(draft(['2026-12-01', ''], ['2026-12-01', '12:01']), 'future');
  invalid(draft(null, ['2026-12-02', '']), 'future');
  invalid(draft(['1970-01-01', '']), 'bounds');
  if (process.env.TZ === 'America/New_York') {
    invalid(draft(['2026-03-08', '02:30']), 'invalidDate');
    valid(draft(['2026-03-08', ''], ['2026-03-08', '']), new Date('2026-03-08T05:00:00Z'), new Date('2026-03-09T03:59:59.999Z'));
    valid(draft(['2026-11-01', ''], ['2026-11-01', '']), new Date('2026-11-01T04:00:00Z'), new Date('2026-11-02T04:59:59.999Z'));
    const fold = { from: new Date('2026-11-01T06:30:15.123Z'), to: new Date('2026-11-01T08:00:59.999Z') };
    valid(webuiRuPeriodDraft(fold), fold.from, fold.to);
    const changed = webuiRuPeriodDraft(fold);
    changed.from.time = '01:31';
    valid(changed, new Date('2026-11-01T05:31:00Z'), fold.to);
  }
  console.log(process.env.TZ + ': ' + count + ' date/time cases PASS');
}
