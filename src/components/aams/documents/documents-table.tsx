'use client';

import React from 'react';
import { DashboardLink } from '@/components/aams/dashboard-link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Icons } from '@/components/icons';
import { formatRiyadhDate } from '@/lib/aams/riyadh-time';
import type { EmployeeDocument } from '@/types/aams';
import { DOC_TYPES } from './document-types';

interface DocumentsTableProps {
  loading: boolean;
  documents: EmployeeDocument[];
  today: Date;
  thirtyDaysLater: Date;
  onEdit: (doc: EmployeeDocument) => void;
  onDelete: (id: string) => void;
}

export function DocumentsTable({
  loading,
  documents,
  today,
  thirtyDaysLater,
  onEdit,
  onDelete
}: DocumentsTableProps) {
  return (
    <Card className='py-0'>
      <CardContent className='p-0'>
        <div className='overflow-x-auto'>
          <Table>
            <TableHeader>
              <TableRow className='bg-slate-50/75 dark:bg-slate-900/50'>
                <TableHead className='text-right'>نوع الوثيقة</TableHead>
                <TableHead className='text-right'>عنوان الوثيقة</TableHead>
                <TableHead className='text-right'>المندوب المعني</TableHead>
                <TableHead className='text-right'>رقم الوثيقة</TableHead>
                <TableHead className='text-right'>تاريخ الإصدار</TableHead>
                <TableHead className='text-right'>تاريخ الانتهاء</TableHead>
                <TableHead className='text-right'>الحالة</TableHead>
                <TableHead className='text-right'>الملف</TableHead>
                <TableHead className='text-center'>إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} className='h-32 text-center text-slate-500'>
                    <Icons.spinner className='h-6 w-6 animate-spin mx-auto mb-2 text-emerald-600' />
                    جارٍ تحميل الوثائق والمستندات...
                  </TableCell>
                </TableRow>
              ) : documents.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className='h-32 text-center text-slate-500'>
                    لا توجد وثائق مطابقة
                  </TableCell>
                </TableRow>
              ) : (
                documents.map((doc) => {
                  const docTypeInfo = DOC_TYPES[doc.doc_type] || {
                    label: doc.doc_type,
                    icon: 'fileText'
                  };

                  let statusBadge = <Badge variant='default'>ساري</Badge>;
                  if (doc.expiry_date) {
                    const exp = new Date(doc.expiry_date);
                    if (exp < today) {
                      statusBadge = <Badge variant='destructive'>منتهي</Badge>;
                    } else if (exp <= thirtyDaysLater) {
                      statusBadge = (
                        <Badge
                          variant='secondary'
                          className='bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        >
                          ينتهي قريباً
                        </Badge>
                      );
                    }
                  }

                  return (
                    <TableRow
                      key={doc.id}
                      className='hover:bg-slate-50/50 dark:hover:bg-slate-900/50'
                    >
                      <TableCell>
                        <Badge variant='outline' className='gap-1 font-normal'>
                          {docTypeInfo.label}
                        </Badge>
                      </TableCell>
                      <TableCell className='font-semibold text-slate-900 dark:text-slate-100'>
                        <DashboardLink
                          href={`/dashboard/documents/${doc.id}`}
                          className='hover:underline hover:text-emerald-600 transition-colors'
                        >
                          {doc.title}
                        </DashboardLink>
                      </TableCell>
                      <TableCell>
                        {doc.employee ? (
                          <div className='flex items-center gap-2'>
                            <span className='font-medium'>{doc.employee.name}</span>
                            {doc.employee.key_number && (
                              <Badge variant='outline' className='text-xs'>
                                #{doc.employee.key_number}
                              </Badge>
                            )}
                          </div>
                        ) : (
                          <span className='text-slate-400'>-</span>
                        )}
                      </TableCell>
                      <TableCell className='font-mono'>{doc.doc_number || '-'}</TableCell>
                      <TableCell className='whitespace-nowrap'>
                        {doc.issue_date ? formatRiyadhDate(doc.issue_date) : '-'}
                      </TableCell>
                      <TableCell className='whitespace-nowrap font-medium'>
                        {doc.expiry_date ? formatRiyadhDate(doc.expiry_date) : 'غير محدد'}
                      </TableCell>
                      <TableCell>{statusBadge}</TableCell>
                      <TableCell>
                        <DashboardLink
                          href={`/dashboard/documents/${doc.id}`}
                          className='inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:underline bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-md transition-colors'
                        >
                          <Icons.eye className='h-3.5 w-3.5' />
                          استعراض
                        </DashboardLink>
                      </TableCell>
                      <TableCell className='text-center'>
                        <div className='flex items-center justify-center gap-1'>
                          <Button
                            variant='ghost'
                            size='icon'
                            onClick={() => onEdit(doc)}
                            className='h-8 w-8 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30'
                          >
                            <Icons.edit className='h-4 w-4' />
                          </Button>
                          <Button
                            variant='ghost'
                            size='icon'
                            onClick={() => onDelete(doc.id)}
                            className='h-8 w-8 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                          >
                            <Icons.trash className='h-4 w-4' />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
