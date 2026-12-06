'use client';

import { DashboardLink } from '@/components/aams/dashboard-link';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { formatRiyadhDate } from '@/lib/aams/riyadh-time';
import { cn } from '@/lib/utils';
import type { EmployeeDocument } from '@/types/aams';
import { Download, ExternalLink, Printer } from 'lucide-react';
import type { DocTypeConfig, ExpiryStatus } from './document-detail-utils';

interface DocumentDetailHeaderProps {
  doc: EmployeeDocument;
  typeConfig: DocTypeConfig;
  expiryStatus: ExpiryStatus;
  hasValidUrl: boolean;
  fullFileUrl: string;
  fileName: string;
  onEdit: () => void;
  onDelete: () => void;
}

export function DocumentDetailHeader({
  doc,
  typeConfig,
  expiryStatus,
  hasValidUrl,
  fullFileUrl,
  fileName,
  onEdit,
  onDelete
}: DocumentDetailHeaderProps) {
  const TypeIcon = Icons[typeConfig.icon] || Icons.page;

  return (
    <>
      {/* Top Action Bar */}
      <div className='flex flex-wrap items-center justify-between gap-4 pb-1'>
        <DashboardLink
          href='/dashboard/documents'
          className={cn(
            buttonVariants({ variant: 'ghost', size: 'sm' }),
            'gap-1.5 text-muted-foreground hover:text-foreground font-semibold'
          )}
        >
          <Icons.arrowRight className='size-4' />
          العودة للمستندات
        </DashboardLink>

        <div className='flex items-center gap-2'>
          <Button
            variant='outline'
            size='sm'
            onClick={() => setTimeout(() => window.print(), 10)}
            className='hidden sm:inline-flex gap-1.5'
          >
            <Printer className='size-4' />
            طباعة
          </Button>
          <Button
            variant='outline'
            size='sm'
            onClick={onEdit}
            className='text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/30 gap-1.5 font-semibold'
          >
            <Icons.edit className='size-4' />
            تعديل
          </Button>
          <Button
            variant='outline'
            size='sm'
            onClick={onDelete}
            className='text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 gap-1.5 font-semibold'
          >
            <Icons.trash className='size-4' />
            حذف
          </Button>
        </div>
      </div>

      {/* Document Header Banner */}
      <div className='rounded-2xl border bg-card p-6 shadow-xs'>
        <div className='flex flex-col md:flex-row md:items-center justify-between gap-6'>
          <div className='flex items-start gap-4'>
            <div className='size-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 text-primary shadow-inner'>
              <TypeIcon className='size-7' />
            </div>
            <div className='space-y-1.5'>
              <div className='flex flex-wrap items-center gap-2'>
                <h1 className='text-2xl font-bold tracking-tight text-foreground'>{doc.title}</h1>
                <Badge
                  variant='outline'
                  className={cn('font-bold text-xs px-2.5 py-0.5 border', typeConfig.color)}
                >
                  {typeConfig.label}
                </Badge>
                <Badge
                  variant={expiryStatus.badgeVariant}
                  className='text-xs px-2.5 py-0.5 font-bold'
                >
                  {expiryStatus.label}
                </Badge>
                {expiryStatus.daysText && (
                  <span className='text-xs font-semibold px-2 py-0.5 rounded-full bg-muted text-muted-foreground'>
                    {expiryStatus.daysText}
                  </span>
                )}
              </div>
              <p className='text-sm text-muted-foreground flex flex-wrap items-center gap-3'>
                {doc.doc_number && (
                  <span className='font-mono flex items-center gap-1 font-bold text-foreground'>
                    <Icons.hash className='size-3.5 text-primary' />
                    رقم الوثيقة: {doc.doc_number}
                  </span>
                )}
                {doc.issue_date && (
                  <span className='flex items-center gap-1'>
                    <Icons.calendar className='size-3.5' />
                    تاريخ الإصدار: {formatRiyadhDate(doc.issue_date)}
                  </span>
                )}
                {doc.expiry_date && (
                  <span className='flex items-center gap-1 font-semibold'>
                    <Icons.clock className='size-3.5' />
                    تاريخ الانتهاء: {formatRiyadhDate(doc.expiry_date)}
                  </span>
                )}
              </p>
            </div>
          </div>

          {hasValidUrl && (
            <div className='flex flex-wrap items-center gap-2 shrink-0'>
              <a
                href={fullFileUrl}
                target='_blank'
                rel='noopener noreferrer'
                className={cn(
                  buttonVariants({ variant: 'default', size: 'sm' }),
                  'gap-1.5 font-bold shadow-xs'
                )}
              >
                <ExternalLink className='size-4' />
                فتح الملف المرفق
              </a>
              <a
                href={fullFileUrl}
                download={fileName}
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  'gap-1.5 font-semibold'
                )}
              >
                <Download className='size-4' />
                تحميل
              </a>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
