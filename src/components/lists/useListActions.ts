/*
 * SPDX-FileCopyrightText: 2020 Stalwart Labs LLC <hello@stalw.art>
 *
 * SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-SEL
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useJmapBulkSet, useJmapSet, type BulkTarget } from '@/data/mutations';
import { toast } from '@/hooks/use-toast';
import { resolveAccountId } from '@/services/jmap/client';
import { useAuthStore } from '@/stores/authStore';
import {
  bulkResultSummary,
  destroyedOutcome,
  errorMessage,
  friendlySetError,
  updatedOutcome,
  type SetOutcome,
} from '@/lib/jmapErrors';
import type { JmapSetError } from '@/types/jmap';
import type { ItemAction } from '@/types/schema';
import type { RunnableMassAction } from './MassActionBar';

type MutationItemAction = Extract<ItemAction, { type: 'delete' | 'setProperty' }>;

export interface MassActionTarget {
  ids: string[];
  allMatching: boolean;
  filter: Record<string, unknown> | undefined;
  sort: Record<string, unknown>[] | undefined;
}

export interface ListActions {
  error: string | null;
  pending: boolean;
  clearError: () => void;
  runItemAction: (
    action: MutationItemAction,
    id: string,
    displayActionLabel: string,
    outcome?: (updated: Readonly<Record<string, unknown>> | null) => string,
    notice?: (failure: JmapSetError) => string | null,
  ) => Promise<boolean>;
  runMassAction: (action: RunnableMassAction, target: MassActionTarget) => Promise<boolean>;
}

function reportOutcome(outcome: SetOutcome, kind: 'delete' | 'update') {
  const failures = Object.keys(outcome.failed).length > 0 ? outcome.failed : null;
  const summary = bulkResultSummary(outcome.succeeded.length, failures, kind);
  if (summary) toast({ title: summary.title, description: summary.description, variant: summary.variant });
}

export function useListActions(objectName: string | undefined): ListActions {
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);
  const setMutation = useJmapSet(objectName);
  const bulkMutation = useJmapBulkSet(objectName);
  const accountId = useAuthStore((state) => objectName ? resolveAccountId(objectName, state) : null);
  const activeAccountId = useAuthStore((state) => state.activeAccountId);
  const bookingAccountId = useAuthStore((state) => state.bookingAccountId);
  const isCurrentContext = () => {
    const state = useAuthStore.getState();
    return Boolean(objectName && accountId && state.activeAccountId === activeAccountId &&
      state.bookingAccountId === bookingAccountId && resolveAccountId(objectName, state) === accountId);
  };

  const runItemAction = async (
    action: MutationItemAction,
    id: string,
    displayActionLabel: string,
    outcome?: (updated: Readonly<Record<string, unknown>> | null) => string,
    notice?: (failure: JmapSetError) => string | null,
  ): Promise<boolean> => {
    if (!accountId || !isCurrentContext() || !id) return false;
    setError(null);
    try {
      if (action.type === 'delete') {
        const response = await setMutation.mutateAsync({ destroy: [id], accountId });
        if (!isCurrentContext()) return false;
        const outcome = destroyedOutcome(response);
        const failure = outcome.failed[id];
        if (failure) {
          setError(friendlySetError(failure));
          return false;
        }
        if (!outcome.succeeded.includes(id)) {
          setError(t('list.deleteNotConfirmed', 'Delete failed: item was not confirmed as destroyed by the server.'));
          return false;
        }
        reportOutcome(outcome, 'delete');
        return true;
      }
      const response = await setMutation.mutateAsync({ update: { [id]: action.properties }, accountId });
      // The mutation has already settled and invalidated its cache. Publish only
      // into the account context that initiated the action; never repeat it.
      if (!isCurrentContext()) return false;
      const result = updatedOutcome(response);
      const failure = Object.hasOwn(result.failed, id) ? result.failed[id] : undefined;
      const info = failure ? notice?.(failure) : null;
      if (info) {
        toast({ title: info, variant: 'destructive' });
        return true;
      }
      if (failure) {
        setError(
          t('list.actionFailed', '{{action}} failed: {{reason}}', {
            action: displayActionLabel,
            reason: friendlySetError(failure),
          }),
        );
        return false;
      }
      // A single-item update is successful only when this exact item was confirmed.
      // An ambiguous reply must not prompt an automatic repeat (e.g. regenerate).
      if (Object.hasOwn(result.failed, id) || !result.succeeded.includes(id)) {
        setError(t(
          'webuiRu.actions.updateNotConfirmed',
          'The server did not confirm "{{action}}" for this item. Refresh the list before trying again.',
          { action: displayActionLabel },
        ));
        return false;
      }
      if (outcome) {
        toast({ title: outcome(response.updated?.[id] ?? null), variant: 'success' });
        return true;
      }
      reportOutcome({ succeeded: [id], failed: {} }, 'update');
      return true;
    } catch (err) {
      if (isCurrentContext()) setError(errorMessage(err));
      return false;
    }
  };

  const runMassAction = async (action: RunnableMassAction, target: MassActionTarget): Promise<boolean> => {
    if (!accountId || !isCurrentContext() || (!target.allMatching && !target.ids.length)) return false;
    setError(null);
    const bulkTarget: BulkTarget = target.allMatching
      ? { query: { filter: target.filter, sort: target.sort } }
      : { ids: target.ids };
    try {
      const outcome =
        action.type === 'delete'
          ? await bulkMutation.mutateAsync({ ...bulkTarget, action: 'destroy', accountId })
          : await bulkMutation.mutateAsync({ ...bulkTarget, action: 'update', patch: action.properties, accountId });
      if (!isCurrentContext()) return false;
      reportOutcome(outcome, action.type === 'delete' ? 'delete' : 'update');
      return Object.keys(outcome.failed).length === 0;
    } catch (err) {
      if (isCurrentContext()) setError(errorMessage(err));
      return false;
    }
  };

  return {
    error,
    pending: setMutation.isPending || bulkMutation.isPending,
    clearError: () => setError(null),
    runItemAction,
    runMassAction,
  };
}
