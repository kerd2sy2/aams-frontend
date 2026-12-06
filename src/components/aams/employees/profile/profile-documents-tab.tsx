'use client';

import { motion } from 'motion/react';
import { ExternalLink, FileCheck } from 'lucide-react';
import { CARD_SURFACE } from '@/lib/aams/ui-constants';
import { cn } from '@/lib/utils';
import type { Employee } from '@/types/aams';
import { EmployeeDocImage, getExpiryMeta } from './profile-helpers';

interface ProfileDocumentsTabProps {
  employee: Employee;
  isDriver: boolean;
  onOpenLightbox: (src: string, alt: string) => void;
}

export function ProfileDocumentsTab({
  employee,
  isDriver,
  onOpenLightbox
}: ProfileDocumentsTabProps) {
  const iqamaMeta = getExpiryMeta(employee.iqama_expiration_date);
  const licenseMeta = getExpiryMeta(employee.license_expiration_date);

  const docs = [
    {
      key: 'nid',
      label: 'الهوية الوطنية / الإقامة',
      src: employee.national_id_image || '',
      expiry: employee.iqama_expiration_date?.slice(0, 10) || '',
      meta: iqamaMeta
    },
    ...(isDriver
      ? [
          {
            key: 'license',
            label: 'رخصة القيادة',
            src: employee.driving_license_image || '',
            expiry: employee.license_expiration_date?.slice(0, 10) || '',
            meta: licenseMeta
          }
        ]
      : [])
  ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className={cn(CARD_SURFACE, 'p-5')}
    >
      <div className='mb-4 flex items-center justify-between gap-3'>
        <div className='flex items-center gap-2.5'>
          <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f3e8ff] text-[#212121] dark:bg-purple-500/20 dark:text-[#f5f5f5]'>
            <FileCheck className='size-4' strokeWidth={2.2} />
          </div>
          <h2 className='text-[15px] font-extrabold text-foreground'>المستندات الرسمية</h2>
        </div>
        <span className='text-xs font-medium text-muted-foreground'>
          اضغط على أي مستند للتكبير بملء الشاشة
        </span>
      </div>

      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
        {docs.map((doc) => (
          <div
            key={doc.key}
            className='flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-muted/30'
          >
            {doc.src ? (
              <button
                type='button'
                onClick={() => onOpenLightbox(doc.src, doc.label)}
                className='group relative flex h-64 w-full cursor-pointer items-center justify-center overflow-hidden bg-background'
              >
                <EmployeeDocImage
                  src={doc.src}
                  alt={doc.label}
                  className='size-full object-contain p-3 transition-transform duration-200 group-hover:scale-105'
                />
                <div className='absolute inset-0 flex items-center justify-center gap-1.5 bg-black/45 text-xs font-bold text-white opacity-0 transition-opacity group-hover:opacity-100'>
                  <ExternalLink className='size-4' />
                  <span>تكبير الصورة</span>
                </div>
              </button>
            ) : (
              <div className='flex h-64 flex-col items-center justify-center gap-2 bg-background/60 text-xs text-muted-foreground'>
                <FileCheck className='size-8 opacity-30' />
                <span>لم يتم رفع الصورة</span>
              </div>
            )}

            <div className='flex items-center justify-between gap-2 border-t border-border/60 px-4 py-3.5'>
              <div>
                <p className='text-sm font-extrabold text-foreground'>{doc.label}</p>
                <p className='mt-0.5 font-mono text-xs text-muted-foreground'>
                  {doc.expiry ? `تاريخ الانتهاء: ${doc.expiry}` : 'تاريخ الانتهاء غير محدد'}
                </p>
              </div>
              <span
                className={cn(
                  'shrink-0 rounded-full px-3 py-1 text-xs font-bold',
                  doc.meta.badgeCls
                )}
              >
                {doc.meta.label}
              </span>
            </div>
          </div>
        ))}
      </div>
    </motion.section>
  );
}
