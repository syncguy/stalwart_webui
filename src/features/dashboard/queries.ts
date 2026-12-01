/*
 * SPDX-FileCopyrightText: 2020 Stalwart Labs LLC <hello@stalw.art>
 *
 * SPDX-License-Identifier: LicenseRef-SEL
 */

import { useQuery } from '@tanstack/react-query';
import { jmapKeys } from '@/data/keys';
import { getAccountId, jmapApiPath, jmapQueryAllAndGet } from '@/services/jmap/client';
import { apiFetch } from '@/services/api';
import { useAuthStore } from '@/stores/authStore';
import { webuiRuPeriodDraft, webuiRuValidatePeriod } from './webuiRuPeriodDraft';
import {
  WebuiRuServerClockError,
  WebuiRuSavedRangeError,
  webuiRuParseServerClock,
  webuiRuServerNow,
  type WebuiRuServerClock,
} from './webuiRuServerClock';
import { periodKey, periodWindow } from './helpers';
import type { ClusterNodeInfo, Metric, MetricId, Period } from './types/metrics';

const HISTORY_STALE_MS = 60_000;

export interface HistoryMetrics {
  metrics: Metric[];
  window: { from: Date; to: Date };
}

export function historyMetricsKey(period: Period, ids: Set<MetricId>, nodeId: number | null = null) {
  return [...jmapKeys.type('x:Metric'), 'history', periodKey(period), nodeId ?? 'all', Array.from(ids).sort()] as const;
}

export function historyMetricsFilter(
  window: { from: Date; to: Date },
  ids: Set<MetricId>,
  nodeId: number | null,
): Record<string, unknown> {
  const filter: Record<string, unknown> = {
    timestampIsGreaterThanOrEqual: window.from.toISOString(),
    timestampIsLessThanOrEqual: window.to.toISOString(),
    metric: Array.from(ids),
  };
  if (nodeId !== null) filter.nodeId = nodeId;
  return filter;
}

// Core/echo is read-only, needs no metric data and proves the authenticated
// JMAP response is fresh (not a cached response or a proxy HTML page).
export async function fetchDashboardServerClock(signal?: AbortSignal): Promise<WebuiRuServerClock> {
  try {
    const nonce = Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
    const response = await apiFetch(jmapApiPath(useAuthStore.getState().apiUrl), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        using: ['urn:ietf:params:jmap:core'],
        methodCalls: [['Core/echo', { webuiRuClock: nonce }, 'clock']],
      }),
      cache: 'no-store',
      redirect: 'error',
      signal,
    });
    const clock = webuiRuParseServerClock(response.headers.get('Date'), performance.now());
    const age = response.headers.get('Age');
    if (age !== null && age !== '0') throw new WebuiRuServerClockError();
    const data = await response.json();
    const echo = data?.methodResponses?.find(
      (entry: unknown) => Array.isArray(entry) && entry[0] === 'Core/echo' && entry[2] === 'clock',
    );
    if (echo?.[1]?.webuiRuClock !== nonce) throw new WebuiRuServerClockError();
    signal?.throwIfAborted();
    return clock;
  } catch {
    signal?.throwIfAborted();
    throw new WebuiRuServerClockError();
  }
}

export async function fetchHistoryMetrics(
  period: Period,
  ids: Set<MetricId>,
  nodeId: number | null,
  signal?: AbortSignal,
): Promise<HistoryMetrics> {
  // Preserve the account that owned this history request before awaiting
  // the new clock probe (do not resolve against a changed active account).
  const accountId = ids.size > 0 ? getAccountId('x:Metric') : undefined;
  const now = webuiRuServerNow(await fetchDashboardServerClock(signal));
  const window = periodWindow(period, now);
  if (period.kind === 'custom' && !webuiRuValidatePeriod(webuiRuPeriodDraft(window), now).ok) {
    throw new WebuiRuSavedRangeError();
  }
  if (ids.size === 0) return { metrics: [], window };
  const { list } = await jmapQueryAllAndGet(
    'x:Metric',
    { filter: historyMetricsFilter(window, ids, nodeId) },
    undefined,
    { accountId, signal },
  );
  return { metrics: list as unknown as Metric[], window };
}

export function useHistoryMetrics(period: Period, ids: Set<MetricId>, nodeId: number | null = null, enabled = true) {
  return useQuery({
    queryKey: historyMetricsKey(period, ids, nodeId),
    queryFn: ({ signal }) => fetchHistoryMetrics(period, ids, nodeId, signal),
    enabled,
    staleTime: HISTORY_STALE_MS,
    placeholderData: (previous) => previous,
  });
}

export function clusterNodesKey() {
  return [...jmapKeys.type('x:ClusterNode'), 'dashboardNodes'] as const;
}

export function parseClusterNodes(list: Record<string, unknown>[]): ClusterNodeInfo[] {
  const nodes: ClusterNodeInfo[] = [];
  for (const item of list) {
    const nodeId = item.nodeId;
    if (typeof nodeId !== 'number' || !Number.isInteger(nodeId)) continue;
    const hostname = typeof item.hostname === 'string' && item.hostname !== '' ? item.hostname : undefined;
    nodes.push({ nodeId, hostname });
  }
  return nodes.sort((a, b) => a.nodeId - b.nodeId);
}

export function useClusterNodes(enabled: boolean) {
  return useQuery({
    queryKey: clusterNodesKey(),
    queryFn: async ({ signal }) => {
      const { list } = await jmapQueryAllAndGet('x:ClusterNode', {}, ['nodeId', 'hostname'], { signal });
      return parseClusterNodes(list);
    },
    enabled,
    staleTime: HISTORY_STALE_MS,
  });
}
