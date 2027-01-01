'use client';

import { useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Check, ChevronDown } from 'lucide-react';
import { TimeRange } from '@/types';
import { TIME_RANGE_OPTIONS, timeRangeLabel } from '@/lib/timeRanges';

interface TimeRangeToggleProps {
  value: TimeRange;
  onChange: (range: TimeRange) => void;
  disabled?: boolean;
  isLoading?: boolean;
  className?: string;
  compact?: boolean;
  /** Right half of an active source split button. */
  embedded?: boolean;
}

export default function TimeRangeToggle({
  value,
  onChange,
  disabled,
  isLoading,
  className = '',
  compact = false,
  embedded = false,
}: TimeRangeToggleProps) {
  const [open, setOpen] = useState(false);
  const label = timeRangeLabel(value);
  const locked = Boolean(disabled || isLoading);

  return (
    <div className={`flex items-center ${className}`}>
      {isLoading && !embedded && (
        <span className="flex items-center text-xs text-gray-400 mr-3">
          <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-green-400 mr-1"></span>
          Updating...
        </span>
      )}
      <DropdownMenu.Root open={open} onOpenChange={setOpen}>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            disabled={locked}
            aria-label={`Time range, ${label}`}
            className={`inline-flex items-center gap-1 font-medium transition-colors focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed ${
              embedded
                ? 'rounded-r-full py-1.5 pl-2 pr-2 text-xs text-white hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/70'
                : compact
                ? 'rounded-full bg-white/[0.03] px-2.5 py-1 text-[11px] text-white/70 hover:text-white focus-visible:ring-2 focus-visible:ring-green-400'
                : 'rounded-lg bg-gray-700/60 px-3 py-1.5 text-xs text-white hover:bg-gray-600 focus-visible:ring-2 focus-visible:ring-green-400 sm:py-2 sm:text-sm'
            }`}
          >
            <span className={embedded ? 'max-w-[5.75rem] truncate sm:max-w-none' : undefined}>{label}</span>
            <ChevronDown className={`shrink-0 transition-[rotate] duration-200 ${embedded ? 'h-3 w-3 text-white/80' : compact ? 'h-3 w-3 text-gray-400' : 'h-3.5 w-3.5 text-gray-400'} ${open ? 'rotate-180' : ''}`} />
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={8}
            className="z-50 min-w-[10.5rem] rounded-lg border border-gray-700 bg-gray-800 py-1 shadow-xl"
          >
            <DropdownMenu.RadioGroup
              value={value}
              onValueChange={next => onChange(next as TimeRange)}
            >
              {TIME_RANGE_OPTIONS.map((opt, index) => (
                <div key={opt.value}>
                  {index === 1 && <DropdownMenu.Separator className="my-1 h-px bg-gray-700" />}
                  <DropdownMenu.RadioItem
                    value={opt.value}
                    disabled={locked}
                    className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm text-gray-200 outline-none data-[highlighted]:bg-gray-700 data-[highlighted]:text-white data-[state=checked]:text-white"
                  >
                    {opt.label}
                    <DropdownMenu.ItemIndicator>
                      <Check className="h-3.5 w-3.5 text-green-400" />
                    </DropdownMenu.ItemIndicator>
                  </DropdownMenu.RadioItem>
                </div>
              ))}
            </DropdownMenu.RadioGroup>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  );
}
