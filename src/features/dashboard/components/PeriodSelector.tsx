/*
 * SPDX-FileCopyrightText: 2020 Stalwart Labs LLC <hello@stalw.art>
 *
 * SPDX-License-Identifier: LicenseRef-SEL
 */

import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, CalendarClock, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { useDashboardStore } from '../stores/dashboardStore';
import type { PresetKey } from '../types/metrics';
import { presetLabel, PRESET_KEYS } from '../types/metrics';

interface PeriodSelectorProps {
  onRefresh: () => void;
  loading?: boolean;
}

export function PeriodSelector({ onRefresh, loading }: PeriodSelectorProps) {
  const { t } = useTranslation();
  const period = useDashboardStore((s) => s.period);
  const setPreset = useDashboardStore((s) => s.setPreset);
  const setPeriod = useDashboardStore((s) => s.setPeriod);
  const [customOpen, setCustomOpen] = useState(false);
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const triggerRef = useRef<HTMLButtonElement>(null);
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

  const handleSelectChange = (value: string) => {
    if (value === 'custom') {
      // Selecting an item closes Radix Select. Wait until its focus scope
      // is removed, otherwise focus restoration dismisses the new popover.
      if (selectOpen.current) {
        pendingCustom.current = true;
      } else {
        // Closed-trigger keyboard typeahead has no closing focus scope.
        setCustomOpen(true);
      }
    } else {
      setPreset(value as PresetKey);
    }
  };

  const handleSelectCloseAutoFocus = (event: Event) => {
    if (pendingCustom.current) {
      pendingCustom.current = false;
      event.preventDefault();
      setCustomOpen(true);
    }
  };

  const customValid = !!customFrom && !!customTo && new Date(customFrom) < new Date(customTo);

  const handleApplyCustom = () => {
    if (customValid) {
      setPeriod({
        kind: 'custom',
        from: new Date(customFrom),
        to: new Date(customTo),
      });
      restoreTriggerFocus.current = true;
      setCustomOpen(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Popover open={customOpen} onOpenChange={setCustomOpen}>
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
          className="w-72 p-4"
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
          <div className="space-y-3">
            <h4 id="custom-period-title" className="section-title text-sm">
              {t('dashboard.customRange', 'Custom range')}
            </h4>
            <div className="space-y-2">
              <Label htmlFor="custom-from" className="text-xs">
                {t('dashboard.from', 'From')}
              </Label>
              <Input
                id="custom-from"
                type="datetime-local"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="custom-to" className="text-xs">
                {t('dashboard.to', 'To')}
              </Label>
              <Input
                id="custom-to"
                type="datetime-local"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
              />
            </div>
            <Button size="sm" className="w-full" onClick={handleApplyCustom} disabled={!customValid}>
              {t('common.apply', 'Apply')}
            </Button>
          </div>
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
