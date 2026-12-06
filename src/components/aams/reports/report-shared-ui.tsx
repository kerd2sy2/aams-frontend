'use client';

import { Clock, Search } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { isNumericOrIdOnly } from '@/lib/aams/captain-lookup';

export function ReportDateFilter({
  availableDates,
  selectedDateFilter,
  onChange
}: {
  availableDates: string[];
  selectedDateFilter: string;
  onChange: (val: string | null) => void;
}) {
  if (availableDates.length === 0) return null;
  return (
    <div className='flex items-center gap-1.5'>
      <Clock className='size-3.5 text-muted-foreground' />
      <Select value={selectedDateFilter || 'ALL'} onValueChange={onChange}>
        <SelectTrigger className='h-8 w-36 text-xs font-mono'>
          <SelectValue placeholder='تصفية باليوم' />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value='ALL'>أحدث تقرير</SelectItem>
          {availableDates.filter(Boolean).map((d) => (
            <SelectItem key={d} value={d} className='font-mono'>
              {d}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function ReportSearchInput({
  value,
  onChange,
  placeholder,
  className
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  className?: string;
}) {
  return (
    <div className={className || 'relative w-full sm:w-64'}>
      <Search className='text-muted-foreground pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2' />
      <Input
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className='h-8 ps-9 text-xs'
      />
    </div>
  );
}

export function CaptainIdentityCell({
  captainId,
  displayName,
  captainNameAr,
  captainNameEn,
  employeeName,
  mobile,
  avatar,
  avatarFallback,
  fallbackClassName,
  badgeText,
  compact = false
}: {
  captainId: string;
  displayName: string;
  captainNameAr?: string;
  captainNameEn?: string;
  employeeName?: string;
  mobile?: string;
  avatar?: string;
  avatarFallback: string;
  fallbackClassName?: string;
  badgeText?: string;
  compact?: boolean;
}) {
  return (
    <div className={`flex items-center ${compact ? 'gap-2' : 'gap-3'}`}>
      <Avatar
        className={`${compact ? 'size-7' : 'size-10'} rounded-full border border-border shadow-xs shrink-0`}
      >
        {avatar ? <AvatarImage src={avatar} alt={displayName} className='object-cover' /> : null}
        <AvatarFallback
          className={`${compact ? 'text-[10px]' : 'text-xs'} font-bold ${fallbackClassName || 'bg-amber-500/10 text-amber-700 dark:text-amber-400'}`}
        >
          {avatarFallback}
        </AvatarFallback>
      </Avatar>
      <div>
        <div
          className={`flex items-center gap-1.5 font-bold ${compact ? 'text-xs' : 'text-sm'} text-foreground`}
        >
          <span>{displayName}</span>
          {badgeText && (
            <Badge className='bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 text-[10px] px-1.5 py-0'>
              {badgeText}
            </Badge>
          )}
          {!compact && captainNameAr && captainNameEn && !isNumericOrIdOnly(captainNameEn) && (
            <span className='text-[11px] font-mono text-muted-foreground font-normal'>
              ({captainNameEn})
            </span>
          )}
        </div>
        {compact ? (
          <span className='font-mono text-[10px] text-muted-foreground'>ID: {captainId}</span>
        ) : (
          <div className='flex flex-wrap items-center gap-1.5 mt-0.5 text-xs text-muted-foreground'>
            <Badge variant='outline' className='font-mono text-[10px] py-0 px-1.5 bg-muted/40'>
              ID: {captainId}
            </Badge>
            {employeeName && captainNameAr !== employeeName && (
              <span className='text-[11px] text-muted-foreground'>· المندوب: {employeeName}</span>
            )}
            {mobile && <span>📱 {mobile}</span>}
          </div>
        )}
      </div>
    </div>
  );
}
