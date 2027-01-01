'use client';

import { useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Check, ChevronDown } from 'lucide-react';
import { PLAY_LIMIT_OPTIONS, playWindowLabel, type PlayWindow } from '@/lib/timeRanges';

interface PlayWindowToggleProps {
  value: PlayWindow;
  onChange: (window: PlayWindow) => void;
  disabled?: boolean;
  /** Right half of an active source split button. */
  embedded?: boolean;
}

export default function PlayWindowToggle({ value, onChange, disabled, embedded = false }: PlayWindowToggleProps) {
  const [open, setOpen] = useState(false);
  const label = playWindowLabel(value);

  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-label={`Recent plays, ${label}`}
          className={embedded
            ? 'inline-flex items-center gap-0.5 rounded-r-full py-1.5 pl-2 pr-2 text-xs font-medium text-white transition-colors hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:cursor-not-allowed disabled:opacity-60'
            : 'inline-flex items-center gap-1 rounded-full bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-white/70 transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-green-400 disabled:cursor-not-allowed disabled:opacity-60'}
        >
          <span>{label}</span>
          <ChevronDown className={`h-3 w-3 shrink-0 transition-[rotate] duration-200 ${embedded ? 'text-white/80' : 'text-gray-400'} ${open ? 'rotate-180' : ''}`} />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-[10.5rem] rounded-lg border border-gray-700 bg-gray-800 py-1 shadow-xl"
        >
          <DropdownMenu.RadioGroup
            value={String(value)}
            onValueChange={next => onChange(next === 'all' ? 'all' : Number(next) as PlayWindow)}
          >
            <DropdownMenu.RadioItem
              value="all"
              disabled={disabled}
              className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm text-gray-200 outline-none data-[highlighted]:bg-gray-700 data-[highlighted]:text-white data-[state=checked]:text-white"
            >
              All Time
              <DropdownMenu.ItemIndicator>
                <Check className="h-3.5 w-3.5 text-green-400" />
              </DropdownMenu.ItemIndicator>
            </DropdownMenu.RadioItem>
            <DropdownMenu.Separator className="my-1 h-px bg-gray-700" />
            {PLAY_LIMIT_OPTIONS.map(limit => (
              <DropdownMenu.RadioItem
                key={limit}
                value={String(limit)}
                disabled={disabled}
                className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm text-gray-200 outline-none data-[highlighted]:bg-gray-700 data-[highlighted]:text-white data-[state=checked]:text-white"
              >
                {limit}
                <DropdownMenu.ItemIndicator>
                  <Check className="h-3.5 w-3.5 text-green-400" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
