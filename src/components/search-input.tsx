'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Icons } from '@/components/icons';
import { useLocale } from './layout/locale-provider';
import { useDashboardSearch } from './layout/dashboard-search-context';
import { navGroups } from '@/config/nav-config';
import { getNavItemTitle, resolveDashboardHref } from '@/config/page-titles';
import { smartMatch } from '@/lib/aams/smart-search';

export default function SearchInput() {
  const router = useRouter();
  const { locale } = useLocale();
  const { query, setQuery, placeholder, hasPageSearch } = useDashboardSearch();

  const [focused, setFocused] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  // Ctrl+K / Cmd+K focuses the header search input directly (works on Arabic 'ن' & English 'k')
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.code === 'KeyK' || e.key.toLowerCase() === 'k' || e.key === 'ن')
      ) {
        e.preventDefault();
        e.stopPropagation();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    document.addEventListener('keydown', onKeyDown, { capture: true });
    return () => document.removeEventListener('keydown', onKeyDown, { capture: true });
  }, []);

  // Close inline quick-jump dropdown on outside click
  React.useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  // Inline quick-jump suggestions when typing on pages without local table filtering
  const pageMatches = React.useMemo(() => {
    const q = query.trim();
    if (!q || hasPageSearch) return [];
    const results: Array<{ label: string; url: string }> = [];
    for (const group of navGroups) {
      for (const item of group.items) {
        if (item.items?.length) {
          for (const child of item.items) {
            const label = getNavItemTitle(child.url, child.title, locale);
            if (smartMatch(q, label, child.title, group.label)) {
              results.push({ label, url: child.url });
            }
          }
        } else if (item.url && item.url !== '#') {
          const label = getNavItemTitle(item.url, item.title, locale);
          if (smartMatch(q, label, item.title, group.label)) {
            results.push({ label, url: item.url });
          }
        }
      }
    }
    return results.slice(0, 6);
  }, [query, hasPageSearch, locale]);

  return (
    <div ref={containerRef} className='relative w-full'>
      <Icons.search className='pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground' />
      <input
        ref={inputRef}
        type='text'
        inputMode='search'
        enterKeyHint='search'
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => setFocused(true)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            if (query) {
              setQuery('');
            } else {
              inputRef.current?.blur();
              setFocused(false);
            }
          }
        }}
        placeholder={placeholder}
        aria-label={placeholder}
        className='h-9 w-full rounded-full border border-border/70 bg-muted/45 ps-9 pe-16 text-sm font-medium text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:border-[#212121]/35 focus:bg-background dark:focus:border-white/30'
      />
      <div className='absolute end-1.5 top-1/2 flex -translate-y-1/2 items-center'>
        {query ? (
          <button
            type='button'
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            aria-label='مسح البحث'
            className='flex size-6 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground'
          >
            <Icons.close className='size-3.5' />
          </button>
        ) : (
          <button
            type='button'
            onClick={() => inputRef.current?.focus()}
            tabIndex={-1}
            className='hidden h-6 cursor-pointer items-center rounded-full border border-border/80 bg-background px-2 font-mono text-[10px] font-bold text-muted-foreground sm:flex'
          >
            Ctrl+K
          </button>
        )}
      </div>

      {focused && pageMatches.length > 0 ? (
        <div className='absolute top-full z-40 mt-1.5 w-full overflow-hidden rounded-2xl border border-border bg-popover p-1.5 shadow-lg'>
          {pageMatches.map((m) => (
            <button
              key={m.url}
              type='button'
              onClick={() => {
                setFocused(false);
                setQuery('');
                router.push(resolveDashboardHref(m.url));
              }}
              className='flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-start text-xs font-semibold text-foreground transition-colors hover:bg-muted'
            >
              <span>{m.label}</span>
              <Icons.chevronLeft className='size-3.5 text-muted-foreground ltr:rotate-180' />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
