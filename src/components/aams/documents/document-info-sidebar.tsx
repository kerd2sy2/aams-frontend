'use client';

import { DashboardLink } from '@/components/aams/dashboard-link';
import { QRCodeImage } from '@/components/aams/employee-codes';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatRiyadhDate } from '@/lib/aams/riyadh-time';
import { cn, getWhatsAppURL } from '@/lib/utils';
import type { EmployeeDocument } from '@/types/aams';
import { Download, ExternalLink, QrCode, ShieldCheck } from 'lucide-react';
import type { DocTypeConfig, ExpiryStatus } from './document-detail-utils';

interface DocumentInfoSidebarProps {
  doc: EmployeeDocument;
  origin: string;
  typeConfig: DocTypeConfig;
  expiryStatus: ExpiryStatus;
  hasValidUrl: boolean;
  fullFileUrl: string;
  fileName: string;
  onCopy: (text: string, fieldName: string) => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function DocumentInfoSidebar({
  doc,
  origin,
  typeConfig,
  expiryStatus,
  hasValidUrl,
  fullFileUrl,
  fileName,
  onCopy,
  onEdit,
  onDelete
}: DocumentInfoSidebarProps) {
  const TypeIcon = Icons[typeConfig.icon] || Icons.page;
  const waUrl = doc.employee?.employee_number ? getWhatsAppURL(doc.employee.employee_number) : null;
  const qrValue = origin
    ? `${origin}/dashboard/documents/${doc.id}`
    : `/dashboard/documents/${doc.id}`;

  return (
    <div className='lg:col-span-4 space-y-6'>
      {/* Scannable Document QR Code Card */}
      <Card className='shadow-xs border-primary/20 bg-gradient-to-b from-primary/5 to-transparent'>
        <CardHeader className='pb-2 border-b'>
          <CardTitle className='text-sm font-black flex items-center justify-between'>
            <span className='flex items-center gap-1.5'>
              <QrCode className='size-4 text-primary' />
              الرمز الرقمي للمستند (QR Code)
            </span>
            <Badge
              variant='outline'
              className='text-[10px] text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300'
            >
              <ShieldCheck className='size-3 mr-1 inline' />
              معتمد
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className='pt-4 flex flex-col items-center justify-center text-center gap-2.5'>
          <div className='bg-white p-2.5 rounded-xl border border-slate-200 shadow-xs'>
            <QRCodeImage value={qrValue} size={110} />
          </div>
          <div className='space-y-0.5'>
            <p className='text-xs font-bold text-foreground'>امسح بالهاتف لفتح المستند فوراً</p>
            <p className='text-[11px] text-muted-foreground font-mono truncate max-w-[220px]'>
              ID: {doc.id}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Document Information Card */}
      <Card className='shadow-xs'>
        <CardHeader className='pb-3 border-b'>
          <CardTitle className='text-base font-bold flex items-center gap-2'>
            <Icons.fileText className='size-4 text-primary' />
            بيانات الوثيقة
          </CardTitle>
        </CardHeader>
        <CardContent className='pt-4 space-y-4'>
          <div className='space-y-3 divide-y divide-border text-sm'>
            <div className='flex items-center justify-between pb-2'>
              <span className='text-muted-foreground'>نوع الوثيقة:</span>
              <span className='font-semibold text-foreground flex items-center gap-1.5'>
                <TypeIcon className='size-4 text-primary' />
                {typeConfig.label}
              </span>
            </div>

            {doc.doc_number && (
              <div className='flex items-center justify-between py-2'>
                <span className='text-muted-foreground'>رقم الوثيقة / السجل:</span>
                <div className='flex items-center gap-1.5'>
                  <span className='font-mono font-bold text-foreground'>{doc.doc_number}</span>
                  <button
                    onClick={() => onCopy(doc.doc_number!, 'رقم الوثيقة')}
                    className='text-muted-foreground hover:text-primary p-0.5 rounded'
                    title='نسخ'
                  >
                    <Icons.copy className='size-3.5' />
                  </button>
                </div>
              </div>
            )}

            <div className='flex items-center justify-between py-2'>
              <span className='text-muted-foreground'>حالة الوثيقة:</span>
              <span className='font-bold'>
                {doc.status === 'VALID'
                  ? 'سارية'
                  : doc.status === 'EXPIRED'
                    ? 'منتهية'
                    : doc.status === 'REVOKED'
                      ? 'ملغية'
                      : doc.status}
              </span>
            </div>

            {doc.issue_date && (
              <div className='flex items-center justify-between py-2'>
                <span className='text-muted-foreground'>تاريخ الإصدار:</span>
                <span className='font-medium text-foreground'>
                  {formatRiyadhDate(doc.issue_date)}
                </span>
              </div>
            )}

            <div className='flex items-center justify-between py-2'>
              <span className='text-muted-foreground'>تاريخ الانتهاء:</span>
              <div className='text-left'>
                <p
                  className={cn(
                    'font-bold',
                    expiryStatus.isExpired ? 'text-destructive' : 'text-foreground'
                  )}
                >
                  {doc.expiry_date ? formatRiyadhDate(doc.expiry_date) : 'غير محدد'}
                </p>
                {expiryStatus.daysText && (
                  <p className='text-xs text-muted-foreground'>{expiryStatus.daysText}</p>
                )}
              </div>
            </div>

            {doc.created_at && (
              <div className='flex items-center justify-between py-2 text-xs'>
                <span className='text-muted-foreground'>تاريخ التسجيل في النظام:</span>
                <span className='font-mono text-muted-foreground'>
                  {formatRiyadhDate(doc.created_at)}
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Employee Information Card */}
      {doc.employee ? (
        <Card className='shadow-xs'>
          <CardHeader className='pb-3 border-b'>
            <div className='flex items-center justify-between'>
              <CardTitle className='text-base font-bold flex items-center gap-2'>
                <Icons.user className='size-4 text-primary' />
                المندوب / الموظف المعني
              </CardTitle>
              <DashboardLink
                href={`/dashboard/employees/${doc.employee.id}`}
                className='text-xs text-primary hover:underline font-bold flex items-center gap-1'
              >
                الملف الشخصي
                <ExternalLink className='size-3' />
              </DashboardLink>
            </div>
          </CardHeader>
          <CardContent className='pt-4 space-y-4'>
            <div className='flex items-center gap-3'>
              <div className='size-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-lg border'>
                {doc.employee.name?.charAt(0) || 'م'}
              </div>
              <div className='space-y-0.5'>
                <h4 className='font-bold text-base text-foreground'>{doc.employee.name}</h4>
                <p className='text-xs text-muted-foreground'>
                  {doc.employee.job_role === 'SUPERVISOR'
                    ? 'مشرف'
                    : doc.employee.job_role === 'MANAGEMENT'
                      ? 'إدارة'
                      : 'مندوب توصيل'}
                </p>
              </div>
            </div>

            <div className='space-y-2.5 divide-y divide-border text-sm pt-1'>
              {doc.employee.key_number && (
                <div className='flex items-center justify-between pt-2'>
                  <span className='text-muted-foreground text-xs'>رقم المفتاح / الكود:</span>
                  <Badge variant='outline' className='font-mono font-bold'>
                    #{doc.employee.key_number}
                  </Badge>
                </div>
              )}

              {doc.employee.employee_number && (
                <div className='flex items-center justify-between pt-2'>
                  <span className='text-muted-foreground text-xs'>رقم الجوال:</span>
                  <div className='flex items-center gap-2'>
                    <span className='font-mono text-xs font-semibold' dir='ltr'>
                      {doc.employee.employee_number}
                    </span>
                    {waUrl && (
                      <a
                        href={waUrl}
                        target='_blank'
                        rel='noopener noreferrer'
                        className='text-emerald-600 hover:text-emerald-700'
                        title='محادثة واتساب'
                      >
                        <Icons.whatsapp className='size-4' />
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>

            <DashboardLink
              href={`/dashboard/employees/${doc.employee.id}`}
              className={cn(
                buttonVariants({ variant: 'outline', size: 'sm' }),
                'w-full gap-2 mt-2 font-semibold'
              )}
            >
              <Icons.user className='size-4' />
              عرض كافة بيانات الموظف
            </DashboardLink>
          </CardContent>
        </Card>
      ) : (
        <Card className='shadow-xs'>
          <CardContent className='p-6 text-center space-y-2 text-muted-foreground'>
            <Icons.user className='size-8 mx-auto text-muted-foreground/50' />
            <p className='text-sm'>لم يتم ربط هذا المستند بمندوب محدد.</p>
            <Button onClick={onEdit} variant='outline' size='sm' className='gap-1.5 font-semibold'>
              <Icons.userPlus className='size-3.5' />
              ربط بمندوب الآن
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Quick Actions Card */}
      <Card className='shadow-xs bg-muted/20'>
        <CardHeader className='pb-3 border-b'>
          <CardTitle className='text-sm font-bold'>إجراءات سريعة</CardTitle>
        </CardHeader>
        <CardContent className='pt-4 space-y-2'>
          <Button
            onClick={onEdit}
            variant='outline'
            className='w-full justify-start gap-2 font-semibold'
          >
            <Icons.edit className='size-4 text-blue-600' />
            تعديل بيانات وتواريخ المستند
          </Button>
          {hasValidUrl && (
            <Button
              onClick={() => {
                const link = document.createElement('a');
                link.href = fullFileUrl;
                link.download = fileName;
                link.click();
              }}
              variant='outline'
              className='w-full justify-start gap-2 font-semibold'
            >
              <Download className='size-4 text-emerald-600' />
              تحميل الملف المرفق
            </Button>
          )}
          <Button
            onClick={onDelete}
            variant='outline'
            className='w-full justify-start gap-2 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/30 font-semibold'
          >
            <Icons.trash className='size-4' />
            حذف المستند نهائياً
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
