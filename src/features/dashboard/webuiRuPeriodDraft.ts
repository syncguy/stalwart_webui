// Fork-owned editor logic. Local calendar values are not UTC strings.
type Edge = 'from' | 'to';

export interface WebuiRuPeriodBoundary {
  date: string;
  time: string;
  original: Date;
}

export interface WebuiRuPeriodDraft {
  from: WebuiRuPeriodBoundary;
  to: WebuiRuPeriodBoundary;
}

// Stalwart's Snowflake metric IDs count milliseconds from this epoch.
// Keep this distinct from the UTCDateTime parser's technical limits and actual retention.
export const WEBUI_RU_METRIC_EPOCH_MS = 1_632_280_000 * 1000;
const SERVER_MAX_UTC_YEAR = 3000;
const pad = (n: number, length = 2) => String(n).padStart(length, '0');

// Accept only valid prefixes of a 24-hour HH:MM value. A compact sequence
// of three or four digits acquires its colon; invalid edits are not accepted.
// Do not turn incomplete text into an empty optional boundary.
export function webuiRuFormatTimeInput(value: string): string | null {
  const formatted = /^\d{3,4}$/.test(value) ? value.slice(0, 2) + ':' + value.slice(2) : value;
  return /^(?:[0-2]?|(?:[01]\d|2[0-3])(?::(?:[0-5]\d?)?)?)$/.test(formatted) ? formatted : null;
}

export function webuiRuLocalDate(value: Date): string {
  return `${pad(value.getFullYear(), 4)}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
}

export function webuiRuMinPeriodDate(): string {
  // The day containing the epoch depends on the browser's local timezone.
  // Keep the entire first calendar day selectable (including date-only defaults).
  return webuiRuLocalDate(new Date(WEBUI_RU_METRIC_EPOCH_MS));
}

function localTime(value: Date): string {
  return `${pad(value.getHours())}:${pad(value.getMinutes())}`;
}

function boundaryFields(value: Date, edge: Edge): { date: string; time: string } {
  const time = localTime(value);
  const defaultTime =
    edge === 'from'
      ? time === '00:00' && value.getSeconds() === 0 && value.getMilliseconds() === 0
      : time === '23:59' && value.getSeconds() === 59 && value.getMilliseconds() === 999;
  return { date: webuiRuLocalDate(value), time: defaultTime ? '' : time };
}

export function webuiRuPeriodDraft(window: { from: Date; to: Date }): WebuiRuPeriodDraft {
  return {
    from: { ...boundaryFields(window.from, 'from'), original: window.from },
    to: { ...boundaryFields(window.to, 'to'), original: window.to },
  };
}

type Reason = 'missingDate' | 'invalidDate' | 'invalidTime' | 'bounds' | 'future' | 'order';
type Invalid = { ok: false; reason: Reason; edge: Edge | 'both' };
type Valid = { ok: true; from: Date; to: Date };
const invalid = (reason: Reason, edge: Edge | 'both'): Invalid => ({ ok: false, reason, edge });

function resolveBoundary(boundary: WebuiRuPeriodBoundary, edge: Edge, now: Date): Date | Invalid {
  const { date, time, original } = boundary;
  if (!date) return invalid('missingDate', edge);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return invalid('invalidDate', edge);
  if (date < webuiRuMinPeriodDate()) return invalid('bounds', edge);
  if (time && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return invalid('invalidTime', edge);
  const today = webuiRuLocalDate(now);
  if (date > today) return invalid('future', edge);

  const initial = boundaryFields(original, edge);
  let instant: Date;
  if (date === initial.date && time === initial.time) {
    // Keep seconds, milliseconds and the actual offset of a persisted DST fold.
    instant = original;
  } else {
    const minute = time || (edge === 'from' ? '00:00' : '23:59');
    // A date-only end includes the entire last minute. Explicit times denote
    // exact minute boundaries. Parse local time and reject calendar/DST rollover.
    instant = new Date(`${date}T${minute}:${!time && edge === 'to' ? '59.999' : '00.000'}`);
    if (!Number.isFinite(instant.getTime()) || webuiRuLocalDate(instant) !== date || localTime(instant) !== minute) {
      return invalid('invalidDate', edge);
    }
  }

  // The server parser accepts UTC years 1970..3000; check the actual instant,
  // not only the local calendar year near a timezone boundary.
  if (!Number.isFinite(instant.getTime()) || instant.getTime() < 0 || instant.getUTCFullYear() > SERVER_MAX_UTC_YEAR) {
    return invalid('invalidDate', edge);
  }
  // Today is a valid whole-day filter even before 23:59. Explicit future
  // times and future dates are invalid; only the empty end-time gets this exception.
  if (instant > now && !(edge === 'to' && !time && date === today)) return invalid('future', edge);
  return instant;
}

export function webuiRuValidatePeriod(draft: WebuiRuPeriodDraft, now: Date): Valid | Invalid {
  const from = resolveBoundary(draft.from, 'from', now);
  if (!(from instanceof Date)) return from;
  const to = resolveBoundary(draft.to, 'to', now);
  if (!(to instanceof Date)) return to;
  if (from >= to) return invalid('order', 'both');
  return { ok: true, from, to };
}
