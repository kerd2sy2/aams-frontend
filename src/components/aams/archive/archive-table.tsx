'use client';

import React from 'react';
import { Card } from '@/components/ui/card';
import { Button, buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Archive, RotateCcw, Trash2, RefreshCw, CheckCircle2, Calendar, Eye } from 'lucide-react';
import type { ArchivedItem, ArchiveStats } from '@/types/aams';
import { cn } from '@/lib/utils';
import { ARCHIVE_CATEGORIES, TYPE_CONFIG } from './archive-constants';

interface ArchiveTableProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  stats: ArchiveStats;
  loading: boolean;
  items: ArchivedItem[];
  searchTerm: string;
  selectedIds: string[];
  isAllSelected: boolean;
  isActionLoading: boolean;
  onSelectAll: (checked: boolean) => void;
  onToggleSelect: (id: string) => void;
  onRestore: (item: ArchivedItem) => void;
  onRequestDelete: (item: ArchivedItem) => void;
}

export function ArchiveTable({
  activeTab,
  onTabChange,
  stats,
  loading,
  items,
  searchTerm,
  selectedIds,
  isAllSelected,
  isActionLoading,
  onSelectAll,
  onToggleSelect,
  onRestore,
  onRequestDelete
}: ArchiveTableProps) {
  return (
    <Tabs value={activeTab} onValueChange={onTabChange} className='space-y-4'>
      <TabsList className='bg-muted/60 p-1 rounded-2xl flex-wrap h-auto gap-1 border'>
        {ARCHIVE_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          return (
            <TabsTrigger
              key={cat.key}
              value={cat.key}
              className='rounded-xl text-xs font-bold gap-2 py-2 px-3'
            >
              <Icon className={cn('size-3.5', cat.tabIconClass)} />
              {cat.tabLabel}
              <Badge variant='secondary' className='text-[10px] px-1.5 py-0 h-4'>
                {cat.getCount(stats)}
              </Badge>
            </TabsTrigger>
          );
        })}
      </TabsList>

      <TabsContent value={activeTab} className='m-0'>
        <Card className='rounded-2xl shadow-xs overflow-hidden border'>
          {loading ? (
            <div className='flex flex-col items-center justify-center p-16 space-y-3'>
              <RefreshCw className='size-8 text-primary animate-spin' />
              <p className='text-sm font-semibold text-foreground'>جارٍ تحميل سجلات الأرشيف...</p>
            </div>
          ) : items.length === 0 ? (
            <div className='flex flex-col items-center justify-center p-16 text-center space-y-4'>
              <div className='size-16 rounded-2xl bg-muted flex items-center justify-center text-muted-foreground border'>
                <CheckCircle2 className='size-8 text-emerald-500' />
              </div>
              <div className='space-y-1'>
                <h3 className='text-base font-bold text-foreground'>لا توجد عناصر مؤرشفة حالياً</h3>
                <p className='text-xs text-muted-foreground max-w-sm'>
                  {searchTerm
                    ? 'لم يتم العثور على أي عناصر تطابق معايير البحث الخاصة بك'
                    : 'سجل الأرشيف نظيف تماماً، ولا توجد أي عناصر محذوفة في هذا القسم'}
                </p>
              </div>
            </div>
          ) : (
            <div className='overflow-x-auto'>
              <Table>
                <TableHeader className='bg-muted/40'>
                  <TableRow>
                    <TableHead className='w-12 text-center'>
                      <Checkbox
                        checked={isAllSelected}
                        onCheckedChange={(checked) => onSelectAll(Boolean(checked))}
                        aria-label='Select all'
                      />
                    </TableHead>
                    <TableHead className='text-right'>نوع العنصر</TableHead>
                    <TableHead className='text-right'>اسم / عنوان العنصر</TableHead>
                    <TableHead className='text-right'>البيانات والتفاصيل</TableHead>
                    <TableHead className='text-right'>الفرع</TableHead>
                    <TableHead className='text-right'>تاريخ الأرشفة</TableHead>
                    <TableHead className='text-center w-36'>الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => {
                    const typeInfo = TYPE_CONFIG[item.type] || {
                      label: item.type_name || item.type,
                      icon: Archive,
                      color: 'text-slate-600',
                      badgeClass: 'bg-slate-100 text-slate-700'
                    };
                    const IconComponent = typeInfo.icon;
                    const isSelected = selectedIds.includes(item.id);

                    return (
                      <TableRow
                        key={item.id}
                        className={cn(
                          'hover:bg-muted/30 transition-colors',
                          isSelected && 'bg-primary/5'
                        )}
                      >
                        <TableCell className='text-center'>
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => onToggleSelect(item.id)}
                            aria-label={`Select ${item.title}`}
                          />
                        </TableCell>

                        <TableCell>
                          <div className='inline-flex items-center gap-1.5'>
                            <Badge
                              variant='outline'
                              className={cn(
                                'text-[11px] font-semibold gap-1 py-1 px-2 border',
                                typeInfo.badgeClass
                              )}
                            >
                              <IconComponent className='size-3' />
                              {typeInfo.label}
                            </Badge>
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className='font-bold text-foreground text-sm flex items-center gap-2'>
                            {item.title}
                          </div>
                          {item.subtitle && (
                            <p className='text-xs text-muted-foreground line-clamp-1 mt-0.5'>
                              {item.subtitle}
                            </p>
                          )}
                        </TableCell>

                        <TableCell>
                          <div className='text-xs text-muted-foreground font-mono'>
                            {item.details || '—'}
                          </div>
                        </TableCell>

                        <TableCell>
                          {item.branch_name ? (
                            <Badge variant='secondary' className='text-[11px] font-semibold'>
                              {item.branch_name}
                            </Badge>
                          ) : (
                            <span className='text-xs text-muted-foreground'>الإدارة العامة</span>
                          )}
                        </TableCell>

                        <TableCell>
                          <div className='flex items-center gap-1 text-xs text-muted-foreground'>
                            <Calendar className='size-3.5' />
                            {item.archived_at
                              ? new Date(item.archived_at).toLocaleString('ar-SA', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })
                              : '—'}
                          </div>
                        </TableCell>

                        <TableCell className='text-center'>
                          <div className='flex items-center justify-center gap-1.5'>
                            {item.type === 'employees' && (
                              <a
                                href={`/dashboard/employees/${item.id}`}
                                className={cn(
                                  buttonVariants({ variant: 'outline', size: 'sm' }),
                                  'h-8 text-xs font-bold gap-1'
                                )}
                                title='عرض ملف المندوب وطلباته وسجلاته'
                              >
                                <Eye className='size-3.5' />
                                الملف والطلبات
                              </a>
                            )}
                            <Button
                              variant='outline'
                              size='sm'
                              onClick={() => onRestore(item)}
                              disabled={isActionLoading}
                              className='h-8 text-xs font-bold text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 gap-1 border-emerald-200 dark:border-emerald-800'
                              title='استرجاع العنصر إلى حالته النشطة'
                            >
                              <RotateCcw className='size-3.5' />
                              استرجاع
                            </Button>
                            <Button
                              variant='ghost'
                              size='sm'
                              onClick={() => onRequestDelete(item)}
                              disabled={isActionLoading}
                              className='h-8 text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 gap-1'
                              title='حذف نهائي من قاعدة البيانات'
                            >
                              <Trash2 className='size-3.5' />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </Card>
      </TabsContent>
    </Tabs>
  );
}
