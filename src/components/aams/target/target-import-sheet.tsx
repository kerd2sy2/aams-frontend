'use client';

import React, { useState, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription
} from '@/components/ui/sheet';
import { toast } from 'sonner';
import { apiClient } from '@/lib/aams/axios';
import { Icons } from '@/components/icons';
import { FileSpreadsheet, CheckCircle2, Calendar, ArrowRight } from 'lucide-react';
import type { DedupAction, ExcelImportPreview } from './target-import-types';
import { TargetImportPreview } from './target-import-preview';

interface TargetImportSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportSuccess?: () => void;
}

export function TargetImportSheet({ open, onOpenChange, onImportSuccess }: TargetImportSheetProps) {
  const [file, setFile] = useState<File | null>(null);
  const [customDate, setCustomDate] = useState<string>(
    () => new Date().toISOString().split('T')[0]
  );
  const [analyzing, setAnalyzing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [preview, setPreview] = useState<ExcelImportPreview | null>(null);
  const [dedupAction, setDedupAction] = useState<DedupAction>('IGNORE_DUPLICATES');
  const [importSuccess, setImportSuccess] = useState<any | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle Drag & Drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0];
      if (
        droppedFile.name.endsWith('.xlsx') ||
        droppedFile.name.endsWith('.xls') ||
        droppedFile.type.includes('spreadsheet')
      ) {
        setFile(droppedFile);
        setPreview(null);
        setImportSuccess(null);
      } else {
        toast.error('يرجى اختيار ملف إكسل بصيغة .xlsx أو .xls');
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selected = e.target.files[0];
      setFile(selected);
      setPreview(null);
      setImportSuccess(null);
    }
  };

  // Preview / Analyze
  const handleAnalyze = async () => {
    if (!file) {
      toast.error('يرجى اختيار ملف الإكسل أولاً');
      return;
    }

    setAnalyzing(true);
    setPreview(null);
    setImportSuccess(null);

    const formData = new FormData();
    formData.append('file', file);
    if (customDate) {
      formData.append('date', customDate);
    }

    try {
      const res = await apiClient.post('/admin/target/import/preview', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setPreview(res.data);
      toast.success(`تم تحليل الملف بنجاح (${res.data.total_rows} سجل)`);
    } catch (err: any) {
      const msg =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        err?.message ||
        'فشل في فحص ومعاينة ملف الإكسل';
      toast.error(msg);
    } finally {
      setAnalyzing(false);
    }
  };

  // Confirm Import
  const handleConfirm = async () => {
    if (!preview || !file) return;

    setImporting(true);
    try {
      const res = await apiClient.post('/admin/target/import/confirm', {
        file_name: preview.file_name,
        order_date: preview.order_date || customDate,
        deduplication_action: dedupAction,
        rows: preview.rows
      });

      setImportSuccess(res.data);
      toast.success(res.data.message || 'تم حفظ بيانات التارچت بنجاح في قاعدة البيانات!');
      if (onImportSuccess) {
        onImportSuccess();
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        err?.message ||
        'فشل في حفظ البيانات';
      toast.error(msg);
    } finally {
      setImporting(false);
    }
  };

  const resetAll = () => {
    setFile(null);
    setPreview(null);
    setImportSuccess(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Filter preview rows
  const filteredRows = (preview?.rows || []).filter((r) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      r.driver_name?.toLowerCase().includes(q) ||
      r.identifier_name?.toLowerCase().includes(q) ||
      r.identifier_code?.toLowerCase().includes(q) ||
      r.driver_id?.toLowerCase().includes(q)
    );
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='bg-background flex w-full flex-col p-0 sm:max-w-2xl'>
        {/* Header */}
        <SheetHeader className='p-6'>
          <div className='flex items-center justify-between gap-4'>
            <div className='flex items-center gap-3'>
              <div className='bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl'>
                <FileSpreadsheet className='size-5' />
              </div>
              <div className='min-w-0 flex-1'>
                <SheetTitle className='text-base font-bold'>استيراد إكسل التارچت اليومي</SheetTitle>
                <SheetDescription className='mt-0.5 text-xs'>
                  رفع وتدقيق إكسل طلبات اليوم واحتساب نسب إنجاز المعرفين والمناديب
                </SheetDescription>
              </div>
            </div>
            {preview && (
              <Button
                variant='outline'
                onClick={resetAll}
                size='sm'
                className='h-8 shrink-0 gap-1.5 text-xs'
              >
                <Icons.refresh className='size-3.5' />
                ملف جديد
              </Button>
            )}
          </div>
        </SheetHeader>

        {/* Body content with scroll */}
        <div className='flex-1 space-y-5 overflow-y-auto p-6'>
          {/* Success Banner */}
          {importSuccess && (
            <Card className='border-emerald-500/30 bg-emerald-500/10 shadow-xs'>
              <CardContent className='p-4'>
                <div className='flex flex-col gap-3'>
                  <div className='flex items-start gap-3'>
                    <div className='shrink-0 rounded-full bg-emerald-500/20 p-2 text-emerald-600 dark:text-emerald-400'>
                      <CheckCircle2 className='size-5' />
                    </div>
                    <div>
                      <h3 className='text-sm font-bold text-emerald-700 dark:text-emerald-300'>
                        تم حفظ واستيراد الملف بنجاح!
                      </h3>
                      <p className='mt-1 text-xs text-emerald-600/90 dark:text-emerald-400/90'>
                        {importSuccess.message}
                      </p>
                      <div className='mt-2.5 flex flex-wrap items-center gap-2 text-xs font-semibold'>
                        <span className='bg-background/80 rounded border px-2.5 py-1'>
                          الطلبات المعتمدة:{' '}
                          {importSuccess.imported_orders_count?.toLocaleString('en-US')}
                        </span>
                        {importSuccess.skipped_count > 0 && (
                          <span className='bg-background/80 rounded border px-2.5 py-1 text-amber-600'>
                            تم تخطي المكرر: {importSuccess.skipped_count}
                          </span>
                        )}
                        {importSuccess.replaced_count > 0 && (
                          <span className='bg-background/80 text-primary rounded border px-2.5 py-1'>
                            تم استبدال: {importSuccess.replaced_count}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className='flex gap-2 border-t border-emerald-500/20 pt-2'>
                    <Button
                      onClick={resetAll}
                      size='sm'
                      className='h-8 gap-1.5 bg-emerald-600 text-xs text-white hover:bg-emerald-700'
                    >
                      رفع ملف يوم آخر
                      <ArrowRight className='size-3.5' />
                    </Button>
                    <Button
                      variant='outline'
                      size='sm'
                      onClick={() => onOpenChange(false)}
                      className='h-8 text-xs'
                    >
                      إغلاق
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Upload & Date Section */}
          {!importSuccess && (
            <div className='space-y-4'>
              {/* Date Input */}
              <div className='bg-muted/40 space-y-2 rounded-xl border p-3.5'>
                <div className='text-foreground flex items-center gap-2 text-xs font-semibold'>
                  <Calendar className='text-primary size-4' />
                  <span>تاريخ استحقاق طلبات هذا الشيت (YYYY-MM-DD)</span>
                </div>
                <Input
                  type='date'
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  className='bg-background text-start font-mono text-sm'
                />
                <p className='text-muted-foreground text-[11px]'>
                  💡 سيتم ربط جميع طلبات الشيت بهذا التاريخ لاحتساب التارچت اليومي والشهري.
                </p>
              </div>

              {/* File Dropzone */}
              <Card className='border-2 border-dashed shadow-xs'>
                <CardContent className='pt-6'>
                  <input
                    type='file'
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept='.xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel'
                    className='hidden'
                  />

                  <div
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`cursor-pointer rounded-xl p-6 text-center transition-colors ${
                      file
                        ? 'border-primary/60 bg-primary/5'
                        : 'border-muted hover:border-primary/50 hover:bg-muted/30'
                    }`}
                  >
                    <div className='flex flex-col items-center justify-center gap-2.5'>
                      <div className='bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl'>
                        <FileSpreadsheet className='size-6' />
                      </div>
                      {file ? (
                        <div>
                          <p className='text-foreground text-sm font-bold'>{file.name}</p>
                          <p className='text-muted-foreground mt-0.5 font-mono text-xs'>
                            {(file.size / 1024).toFixed(1)} KB — انقر لتغيير الملف
                          </p>
                        </div>
                      ) : (
                        <div>
                          <p className='text-foreground text-sm font-semibold'>
                            اسحب وأفلت ملف الإكسل هنا، أو انقر للاختيار
                          </p>
                          <p className='text-muted-foreground mt-1 text-[11px]'>
                            الصيغ المدعومة: Microsoft Excel (.xlsx, .xls)
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <Button
                    onClick={handleAnalyze}
                    disabled={!file || analyzing}
                    className='mt-4 w-full gap-2'
                  >
                    {analyzing ? (
                      <>
                        <Icons.spinner className='size-4 animate-spin' />
                        جارٍ فحص وتحليل الإكسل...
                      </>
                    ) : (
                      <>
                        <Icons.check className='size-4' />
                        فحص ومعاينة البيانات
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Preview Results */}
          {preview && !importSuccess && (
            <TargetImportPreview
              preview={preview}
              filteredRows={filteredRows}
              dedupAction={dedupAction}
              onDedupActionChange={setDedupAction}
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
            />
          )}
        </div>

        {/* Footer actions */}
        {preview && !importSuccess && (
          <div className='bg-muted/20 flex items-center justify-end gap-2 border-t p-4'>
            <Button variant='outline' size='sm' onClick={resetAll} disabled={importing}>
              إلغاء
            </Button>
            <Button
              size='sm'
              onClick={handleConfirm}
              disabled={importing}
              className='gap-2 font-bold'
            >
              {importing ? (
                <>
                  <Icons.spinner className='size-3.5 animate-spin' />
                  جارٍ الحفظ...
                </>
              ) : (
                <>
                  <Icons.check className='size-3.5' />
                  تأكيد واستيراد {preview.total_orders.toLocaleString('en-US')} طلب
                </>
              )}
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
