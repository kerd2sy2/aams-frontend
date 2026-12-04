'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import type { Employee } from '@/types/aams';
import { Search, X, Check, User, ChevronsUpDown, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface EmployeeSearchSelectProps {
  employees: Array<Pick<Employee, 'id' | 'name'> | Employee>;
  value: string; // selected employee ID
  onChange: (id: string, employee?: any) => void;
  placeholder?: string;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  allowAll?: boolean;
  allLabel?: string;
  allValue?: string;
}

export function normalizeArabic(text: string): string {
  if (!text) return '';
  return text
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '') // Remove tashkeel / diacritics
    .replace(/[أإآء]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

export const EmployeeSearchSelect: React.FC<EmployeeSearchSelectProps> = ({
  employees = [],
  value = '',
  onChange,
  placeholder = 'اختر المندوب (اكتب أول حرفين للبحث)...',
  disabled = false,
  loading = false,
  className,
  allowAll = false,
  allLabel = 'جميع المناديب',
  allValue = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setIsFocused(false);
        setSearchQuery('');
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedEmployee = useMemo(() => {
    if (!value || value === allValue) return null;
    return employees.find((e) => e.id === value) || null;
  }, [employees, value, allValue]);

  const isAllSelected = allowAll && (!value || value === allValue);

  // Filter employees by normalized search query
  const filteredEmployees = useMemo(() => {
    const q = normalizeArabic(searchQuery);
    if (!q) return employees;
    return employees.filter((e) => {
      const name = normalizeArabic(e.name || '');
      return name.includes(q);
    });
  }, [employees, searchQuery]);

  const handleSelect = (emp: any) => {
    onChange(emp.id, emp);
    setSearchQuery('');
    setIsOpen(false);
    setIsFocused(false);
  };

  const handleSelectAll = () => {
    onChange(allValue);
    setSearchQuery('');
    setIsOpen(false);
    setIsFocused(false);
  };

  const handleClear = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    onChange(allowAll ? allValue : '');
    setSearchQuery('');
    setIsOpen(false);
    if (inputRef.current) inputRef.current.focus();
  };

  const displayLabel = useMemo(() => {
    if (isAllSelected) return allLabel;
    if (selectedEmployee) return selectedEmployee.name;
    return '';
  }, [isAllSelected, allLabel, selectedEmployee]);

  return (
    <div ref={containerRef} className={cn('relative w-full', className)}>
      {/* Combobox Trigger & Search Input */}
      <div
        onClick={() => {
          if (!disabled) {
            inputRef.current?.focus();
          }
        }}
        className={cn(
          'flex h-10 w-full cursor-text items-center justify-between rounded-xl border bg-background px-3 text-sm transition-all',
          isOpen || isFocused
            ? 'border-[#e15200] ring-2 ring-[#e15200]/15'
            : 'border-input hover:border-foreground/25',
          disabled && 'cursor-not-allowed opacity-60'
        )}
      >
        <div className='flex min-w-0 flex-1 items-center gap-2 pe-1'>
          <User className='size-4 shrink-0 text-muted-foreground' />
          <input
            ref={inputRef}
            type='text'
            disabled={disabled}
            value={isFocused || isOpen ? searchQuery : displayLabel}
            onFocus={() => {
              setIsFocused(true);
            }}
            onBlur={() => {
              // Keep focused state if dropdown is open (clicking an item)
              if (!isOpen) setIsFocused(false);
            }}
            onChange={(e) => {
              const nextVal = e.target.value;
              setSearchQuery(nextVal);
              setIsOpen(nextVal.trim().length > 0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && isOpen) {
                e.preventDefault();
                e.stopPropagation();
                setIsOpen(false);
                setSearchQuery('');
              }
            }}
            placeholder={displayLabel || placeholder}
            className='w-full truncate border-0 bg-transparent text-sm font-medium text-foreground outline-none placeholder:text-muted-foreground'
          />
        </div>

        <div className='flex shrink-0 items-center gap-1 text-muted-foreground'>
          {loading && <Loader2 className='size-4 animate-spin text-[#e15200]' />}
          {(value && value !== allValue) || searchQuery ? (
            <Button
              type='button'
              variant='ghost'
              size='icon'
              onClick={handleClear}
              className='size-7 rounded-lg text-muted-foreground hover:text-destructive'
              title='مسح الاختيار'
            >
              <X className='size-3.5' />
            </Button>
          ) : null}
          <Button
            type='button'
            variant='ghost'
            size='icon'
            onClick={(e) => {
              e.stopPropagation();
              if (disabled) return;
              const next = !isOpen;
              setIsOpen(next);
              if (next) inputRef.current?.focus();
            }}
            className='size-7 rounded-lg text-muted-foreground hover:text-foreground'
            title='عرض القائمة'
          >
            <ChevronsUpDown className='size-4 opacity-60' />
          </Button>
        </div>
      </div>

      {/* Dropdown Popover List */}
      {isOpen && (
        <div className='animate-in fade-in-0 zoom-in-95 absolute left-0 right-0 top-full z-50 mt-1.5 flex max-h-64 flex-col overflow-hidden rounded-xl border border-border/80 bg-popover shadow-xl duration-100'>
          {/* Header indicator */}
          <div className='px-3 py-1.5 border-b border-border/60 bg-muted/30 flex items-center justify-between text-xs text-muted-foreground shrink-0'>
            <span>
              النتائج:{' '}
              <strong className='text-foreground font-semibold'>{filteredEmployees.length}</strong>
            </span>
            {searchQuery && (
              <span className='text-[11px] truncate max-w-[150px]'>
                بحث عن: <strong className='text-primary'>{searchQuery}</strong>
              </span>
            )}
          </div>

          {/* List items */}
          <div className='overflow-y-auto p-1 space-y-0.5 flex-1 divide-y divide-border/20'>
            {allowAll && !searchQuery && (
              <button
                type='button'
                onClick={handleSelectAll}
                className={cn(
                  'w-full flex items-center justify-between px-3 py-2 rounded-sm text-sm text-right transition-colors hover:bg-accent hover:text-accent-foreground',
                  isAllSelected ? 'bg-primary/10 text-primary font-bold' : 'text-foreground'
                )}
              >
                <span>{allLabel}</span>
                {isAllSelected && <Check className='size-4 text-primary shrink-0' />}
              </button>
            )}

            {filteredEmployees.length > 0 ? (
              filteredEmployees.map((emp) => {
                const isSelected = value === emp.id;
                return (
                  <button
                    key={emp.id}
                    type='button'
                    onClick={() => handleSelect(emp)}
                    className={cn(
                      'w-full flex items-center justify-between px-3 py-2 rounded-sm text-sm text-right transition-colors hover:bg-accent hover:text-accent-foreground',
                      isSelected ? 'bg-primary/10 text-primary font-bold' : 'text-foreground'
                    )}
                  >
                    {/* Clean employee name ONLY */}
                    <span className='truncate'>{emp.name}</span>
                    {isSelected && <Check className='size-4 text-primary shrink-0 mr-2' />}
                  </button>
                );
              })
            ) : (
              <div className='p-4 text-center text-xs text-muted-foreground flex flex-col items-center gap-1.5'>
                <Search className='size-5 opacity-40' />
                <span>لا يوجد مندوب مطابق لـ &quot;{searchQuery}&quot;</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
