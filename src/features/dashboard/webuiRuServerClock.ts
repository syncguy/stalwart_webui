// A Dashboard clock must originate in a fresh Stalwart HTTP response.
// The browser's wall clock is never used to establish the current instant.
import { WEBUI_RU_METRIC_EPOCH_MS } from './webuiRuPeriodDraft.ts';

export class WebuiRuServerClockError extends Error {
  constructor() {
    super('Dashboard server time unavailable');
    this.name = 'WebuiRuServerClockError';
  }
}

export class WebuiRuSavedRangeError extends Error {
  constructor() {
    super('Dashboard saved range invalid for server time');
    this.name = 'WebuiRuSavedRangeError';
  }
}

export interface WebuiRuServerClock {
  utcMs: number;
  receivedAt: number;
}

export function webuiRuParseServerClock(header: string | null, receivedAt: number): WebuiRuServerClock {
  // HTTP Date is IMF-fixdate in GMT, to whole seconds. Reject invalid,
  // missing or noncanonical values rather than falling back to Date.now().
  const utcMs = header ? Date.parse(header) : NaN;
  if (
    !Number.isFinite(utcMs) ||
    new Date(utcMs).getTime() < WEBUI_RU_METRIC_EPOCH_MS ||
    new Date(utcMs).getUTCFullYear() > 3000 ||
    new Date(utcMs).toUTCString() !== header ||
    !Number.isFinite(receivedAt)
  ) {
    throw new WebuiRuServerClockError();
  }
  return { utcMs, receivedAt };
}

export function webuiRuServerNow(clock: WebuiRuServerClock, monotonicNow = performance.now()): Date {
  // Estimate elapsed time since receipt, not the computer's date/time.
  // Opening and applying the selector and fetching metrics take fresh samples.
  return new Date(clock.utcMs + Math.max(0, monotonicNow - clock.receivedAt));
}
