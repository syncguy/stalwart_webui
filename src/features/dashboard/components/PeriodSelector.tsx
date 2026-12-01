/*
 * SPDX-FileCopyrightText: 2020 Stalwart Labs LLC <hello@stalw.art>
 *
 * SPDX-License-Identifier: LicenseRef-SEL
 */

import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, CalendarClock, RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { useDashboardStore } from '../stores/dashboardStore';
import type { PresetKey } from '../types/metrics';
import { presetLabel, PRESET_KEYS } from '../types/metrics';
import { periodWindow } from '../helpers';
import { fetchDashboardServerClock } from '../queries';
import { webuiRuServerNow, type WebuiRuServerClock } from '../webuiRuServerClock';
import {
  WEBUI_RU_METRIC_EPOCH_MS,
  webuiRuFormatTimeInput,
  webuiRuLocalDate,
  webuiRuMinPeriodDate,
  webuiRuPeriodDraft,
  webuiRuValidatePeriod,
} from '../webuiRuPeriodDraft';
import type { WebuiRuPeriodDraft } from '../webuiRuPeriodDraft';

interface PeriodSelectorProps {
  onRefresh: () => void;
  loading?: boolean;
}

export function PeriodSelector({ onRefresh, loading }: PeriodSelectorProps) {
  const { t, i18n } = useTranslation();
  const period = useDashboardStore((s) => s.period);
  const setPreset = useDashboardStore((s) => s.setPreset);
  const setPeriod = useDashboardStore((s) => s.setPeriod);
  const [customOpen, setCustomOpen] = useState(false);
  const [editor, setEditor] = useState<{ draft: WebuiRuPeriodDraft; now: Date; clock: WebuiRuServerClock } | null>(null);
  const [clockStatus, setClockStatus] = useState<'loading' | 'ready' | 'applying' | 'error'>('loading');
  const requestRef = useRef<AbortController | null>(null);
  useEffect(() => () => requestRef.current?.abort(), []);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const timeInputs = useRef<Record<'from' | 'to', HTMLInputElement | null>>({ from: null, to: null });
  const selectOpen = useRef(false);
  const pendingCustom = useRef(false);
  const restoreTriggerFocus = useRef(false);

  // Custom is an action, not a preset: the same action must be selectable
  // again after a custom range has been applied.
  const currentValue = period.kind === 'preset' ? period.preset : '';
  const customLabel = (
    <span className="flex items-center gap-2">
      <Calendar aria-hidden="true" className="h-3.5 w-3.5" />
      {t('dashboard.customEllipsis', 'Custom...')}
    </span>
  );

  const startClockRequest = () => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    return controller;
  };

  const loadEditor = async () => {
    const controller = startClockRequest();
    setClockStatus('loading');
    setEditor(null);
    try {
      const clock = await fetchDashboardServerClock(controller.signal);
      if (controller.signal.aborted) return;
      const now = webuiRuServerNow(clock);
      const window = periodWindow(useDashboardStore.getState().period, now);
      setEditor({ draft: webuiRuPeriodDraft(window), now, clock });
      setClockStatus('ready');
    } catch {
      if (!controller.signal.aborted) setClockStatus('error');
    }
  };

  const openCustom = () => {
    setCustomOpen(true);
    void loadEditor();
  };

  const changeCustomOpen = (open: boolean) => {
    if (!open) requestRef.current?.abort();
    setCustomOpen(open);
  };

  const handleSelectChange = (value: string) => {
    if (value === 'custom') {
      // Selecting an item closes Radix Select. Wait until its focus scope
      // is removed, otherwise focus restoration dismisses the new popover.
      if (selectOpen.current) {
        pendingCustom.current = true;
      } else {
        // Closed-trigger keyboard typeahead has no closing focus scope.
        openCustom();
      }
    } else {
      setPreset(value as PresetKey);
    }
  };

  const handleSelectCloseAutoFocus = (event: Event) => {
    if (pendingCustom.current) {
      pendingCustom.current = false;
      event.preventDefault();
      openCustom();
    }
  };

  const updateBoundary = (edge: 'from' | 'to', field: 'date' | 'time', value: string) => {
    // If an edit races a pending Apply, abort that request rather than apply
    // an older draft. An edit can only advance the sampled server clock.
    requestRef.current?.abort();
    if (clockStatus === 'applying') setClockStatus('ready');
    const now = editor ? webuiRuServerNow(editor.clock) : null;
    setEditor(
      (previous) =>
        previous && {
          draft: {
            ...previous.draft,
            [edge]: { ...previous.draft[edge], [field]: value },
          },
          now: now ?? previous.now,
          clock: previous.clock,
        },
    );
  };

  const validation = editor && webuiRuValidatePeriod(editor.draft, editor.now);
  const error = validation && !validation.ok ? validation : null;
  const messages = {
    missingDate: t('webuiRu.dashboardPeriod.missingDate', 'Enter both dates.'),
    invalidDate: t('webuiRu.dashboardPeriod.invalidDate', 'Enter a valid local date and time.'),
    invalidTime: t('webuiRu.dashboardPeriod.invalidTime', 'Enter time as HH:MM (00:00–23:59), or leave it empty.'),
    bounds: t(
      'webuiRu.dashboardPeriod.bounds',
      'The earliest date is {{date}}.',
      {
        date: new Date(WEBUI_RU_METRIC_EPOCH_MS).toLocaleDateString(i18n.resolvedLanguage, {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }),
      },
    ),
    future: t('webuiRu.dashboardPeriod.future', 'Dates and explicit times cannot be in the future.'),
    order: t('webuiRu.dashboardPeriod.order', 'Start must be earlier than end.'),
  };
  const handleApplyCustom = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editor || clockStatus === 'applying') return;
    const controller = startClockRequest();
    setClockStatus('applying');
    try {
      const clock = await fetchDashboardServerClock(controller.signal);
      if (controller.signal.aborted) return;
      const now = webuiRuServerNow(clock);
      const result = webuiRuValidatePeriod(editor.draft, now);
      setEditor({ ...editor, now, clock });
      setClockStatus('ready');
      if (!result.ok) return;
      setPeriod({ kind: 'custom', from: result.from, to: result.to });
      restoreTriggerFocus.current = true;
      changeCustomOpen(false);
    } catch {
      if (!controller.signal.aborted) setClockStatus('error');
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Popover open={customOpen} onOpenChange={changeCustomOpen}>
        <PopoverAnchor>
          <Select
            value={currentValue}
            onValueChange={handleSelectChange}
            onOpenChange={(open) => {
              selectOpen.current = open;
            }}
          >
            <SelectTrigger ref={triggerRef} variant="pill" aria-label={t('dashboard.period', 'Period')}>
              <CalendarClock aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
              <SelectValue placeholder={customLabel} />
            </SelectTrigger>
            <SelectContent onCloseAutoFocus={handleSelectCloseAutoFocus}>
              {PRESET_KEYS.map((key) => (
                <SelectItem key={key} value={key}>
                  {presetLabel(t, key)}
                </SelectItem>
              ))}
              <SelectItem value="custom">{customLabel}</SelectItem>
            </SelectContent>
          </Select>
        </PopoverAnchor>

        <PopoverContent
          className="w-80 max-w-[calc(100vw-1rem)] p-4"
          align="end"
          aria-labelledby="custom-period-title"
          onEscapeKeyDown={() => {
            restoreTriggerFocus.current = true;
          }}
          onCloseAutoFocus={(event) => {
            if (restoreTriggerFocus.current) {
              restoreTriggerFocus.current = false;
              event.preventDefault();
              // No PopoverTrigger is mounted: restore focus after Apply/Escape,
              // but do not steal focus from a later outside interaction.
              if (document.activeElement === document.body) {
                triggerRef.current?.focus({ preventScroll: true });
              }
            }
          }}
        >
          <h4 id="custom-period-title" className="section-title mb-3 text-sm">
            {t('dashboard.customRange', 'Custom range')}
          </h4>
          {clockStatus === 'loading' && (
            <p role="status" className="text-xs text-muted-foreground">
              {t('webuiRu.dashboardPeriod.serverTimeLoading', 'Obtaining server time…')}
            </p>
          )}
          {clockStatus === 'error' && (
            <div role="alert" className="mb-3 space-y-2 text-xs text-destructive">
              <p>{t('webuiRu.dashboardPeriod.serverTimeUnavailable', 'Could not obtain server time. Try again.')}</p>
              {!editor && (
                <Button type="button" size="sm" onClick={() => void loadEditor()}>
                  {t('common.retry', 'Retry')}
                </Button>
              )}
            </div>
          )}
          {editor && (
            <form className="space-y-3" onSubmit={handleApplyCustom}>
              {(['from', 'to'] as const).map((edge) => {
                const isFrom = edge === 'from';
                const invalid = error?.edge === edge || error?.edge === 'both';
                const clearTimeLabel = isFrom
                  ? t('webuiRu.dashboardPeriod.clearFromTime', 'Clear start time')
                  : t('webuiRu.dashboardPeriod.clearToTime', 'Clear end time');
                return (
                  <div key={edge} className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2">
                    <div className="min-w-0 space-y-2">
                      <Label htmlFor={`custom-${edge}`} className="text-xs">
                        {isFrom ? t('dashboard.from', 'From') : t('dashboard.to', 'To')}
                      </Label>
                      <Input
                        id={`custom-${edge}`}
                        autoFocus={isFrom}
                        type="date"
                        required
                        min={webuiRuMinPeriodDate()}
                        max={webuiRuLocalDate(editor.now)}
                        value={editor.draft[edge].date}
                        onChange={(e) => updateBoundary(edge, 'date', e.target.value)}
                        aria-invalid={invalid && error?.reason !== 'invalidTime'}
                        aria-describedby="custom-period-help custom-period-status"
                        className="min-w-0"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`custom-${edge}-time`} className="text-xs">
                        {isFrom
                          ? t('webuiRu.dashboardPeriod.fromTime', 'Start time')
                          : t('webuiRu.dashboardPeriod.toTime', 'End time')}
                      </Label>
                      <div className="relative">
                        <Input
                          ref={(element) => { timeInputs.current[edge] = element; }}
                          id={`custom-${edge}-time`}
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          spellCheck={false}
                          placeholder={isFrom ? '00:00' : '23:59'}
                          value={editor.draft[edge].time}
                          onChange={(e) => {
                            const formatted = webuiRuFormatTimeInput(e.target.value);
                            if (formatted !== null) updateBoundary(edge, 'time', formatted);
                          }}
                          aria-invalid={invalid && error?.reason !== 'missingDate' && error?.reason !== 'bounds'}
                          aria-describedby="custom-period-help custom-period-status"
                          className="pr-8"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="absolute right-1 top-1/2 size-6 -translate-y-1/2"
                          aria-label={clearTimeLabel}
                          title={clearTimeLabel}
                          disabled={!editor.draft[edge].time}
                          onClick={() => {
                            timeInputs.current[edge]?.focus();
                            updateBoundary(edge, 'time', '');
                          }}
                        >
                          <X aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
              <p id="custom-period-help" className="text-xs text-muted-foreground">
                {t(
                  'webuiRu.dashboardPeriod.help',
                  'Local time ({{zone}}). Time is optional: defaults to 00:00 and 23:59 (inclusive).',
                  {
                    zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                  },
                )}
              </p>
              <p id="custom-period-status" role="status" className="text-xs text-destructive" hidden={!error}>
                {error && messages[error.reason]}
              </p>
              <Button
                type="submit"
                size="sm"
                className="w-full"
                disabled={!validation?.ok || clockStatus === 'applying'}
                aria-describedby="custom-period-status"
              >
                {t('common.apply', 'Apply')}
              </Button>
            </form>
          )}
        </PopoverContent>
      </Popover>

      <Button
        variant="outline"
        size="icon"
        onClick={onRefresh}
        disabled={loading}
        className="size-8"
        aria-label={t('dashboard.refresh', 'Refresh')}
      >
        <RefreshCw aria-hidden="true" className={cn('size-4', loading && 'animate-spin')} />
      </Button>
    </div>
  );
}
