'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Building2,
  CheckCircle2,
  Globe,
  Image as ImageIcon,
  Link2,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Trash2,
  Users
} from 'lucide-react';
import PageContainer from '@/components/layout/page-container';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { Icons } from '@/components/icons';
import { ImageUploader } from '@/components/aams/image-uploader';
import { getAdminUser } from '@/lib/aams/auth';
import { hasPermission, isExecutiveAdmin } from '@/lib/aams/permissions';
import { branchApi, settingsApi } from '@/lib/aams/services';
import type { AppSettings, Branch } from '@/types/aams';

const DEFAULT_SETTINGS: AppSettings = {
  site_name: 'نظام إدارة التوصيل AAMS',
  logo_url: ''
};

function getErrorMessage(err: unknown): string {
  const e = err as {
    response?: { data?: { error?: string; details?: string } };
    message?: string;
  };
  return (
    e?.response?.data?.error || e?.response?.data?.details || e?.message || 'حدث خطأ غير متوقع'
  );
}

export default function SettingsPage() {
  const queryClient = useQueryClient();

  const [mounted, setMounted] = useState(false);
  const [siteName, setSiteName] = useState(DEFAULT_SETTINGS.site_name);
  const [logoUrl, setLogoUrl] = useState(DEFAULT_SETTINGS.logo_url);
  const [appDownloadUrl, setAppDownloadUrl] = useState('');

  const [addBranchOpen, setAddBranchOpen] = useState(false);
  const [editBranchOpen, setEditBranchOpen] = useState(false);
  const [deletingBranch, setDeletingBranch] = useState<Branch | null>(null);
  const [newBranchName, setNewBranchName] = useState('');
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const admin = getAdminUser();
  const isSuperOrAdmin = isExecutiveAdmin(admin);
  const isGeneralMgr = isSuperOrAdmin || hasPermission('settings.manage', admin);
  const canManageSettings = mounted && isGeneralMgr;

  const { data: settings } = useQuery({
    queryKey: ['app-settings'],
    queryFn: () => settingsApi.get(),
    enabled: mounted
  });

  useEffect(() => {
    if (!settings) return;
    setSiteName(settings.site_name || DEFAULT_SETTINGS.site_name);
    setLogoUrl(settings.logo_url || '');
    setAppDownloadUrl(
      settings.app_download_url || 'https://play.google.com/store/apps/details?id=com.aams.app'
    );
  }, [settings]);

  const { data: branches = [], isLoading: branchesLoading } = useQuery({
    queryKey: ['branches'],
    queryFn: () => branchApi.getAll(),
    enabled: canManageSettings
  });

  const saveSettingsMutation = useMutation({
    mutationFn: (payload: Partial<AppSettings>) => settingsApi.update(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['app-settings'] });
      await queryClient.invalidateQueries({ queryKey: ['public-settings'] });
      toast.success('تم حفظ الإعدادات وتحديث الشعار في النظام بالكامل');
    },
    onError: (err) => toast.error(getErrorMessage(err))
  });

  const createBranchMutation = useMutation({
    mutationFn: (name: string) => branchApi.create(name),
    onSuccess: async (branch) => {
      await queryClient.invalidateQueries({ queryKey: ['branches'] });
      toast.success(`تم إنشاء الفرع: ${branch.name}`);
      setAddBranchOpen(false);
      setNewBranchName('');
    },
    onError: (err) => toast.error(getErrorMessage(err))
  });

  const updateBranchMutation = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => branchApi.update(id, name),
    onSuccess: async (branch) => {
      await queryClient.invalidateQueries({ queryKey: ['branches'] });
      toast.success(`تم تعديل الفرع إلى: ${branch.name}`);
      setEditBranchOpen(false);
      setEditingBranch(null);
    },
    onError: (err) => toast.error(getErrorMessage(err))
  });

  const deleteBranchMutation = useMutation({
    mutationFn: (id: string) => branchApi.remove(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['branches'] });
      toast.success('تم حذف الفرع بنجاح');
      setDeletingBranch(null);
    },
    onError: (err) => toast.error(getErrorMessage(err))
  });

  const handleSaveSettings = () => {
    if (!siteName.trim()) {
      toast.error('اسم الموقع مطلوب');
      return;
    }
    saveSettingsMutation.mutate({
      site_name: siteName.trim(),
      logo_url: logoUrl,
      app_download_url: appDownloadUrl.trim()
    });
  };

  const handleResetChanges = () => {
    setSiteName(settings?.site_name || DEFAULT_SETTINGS.site_name);
    setLogoUrl(settings?.logo_url || '');
    setAppDownloadUrl(
      settings?.app_download_url || 'https://play.google.com/store/apps/details?id=com.aams.app'
    );
  };

  const isDirty = useMemo(() => {
    const savedName = settings?.site_name || DEFAULT_SETTINGS.site_name;
    const savedLogo = settings?.logo_url || '';
    const savedAppUrl =
      settings?.app_download_url || 'https://play.google.com/store/apps/details?id=com.aams.app';
    return (
      siteName.trim() !== savedName.trim() ||
      logoUrl !== savedLogo ||
      appDownloadUrl.trim() !== savedAppUrl.trim()
    );
  }, [siteName, logoUrl, appDownloadUrl, settings]);

  const effectiveLogo = logoUrl || '/logo.png';
  const effectiveName = siteName.trim() || DEFAULT_SETTINGS.site_name;

  return (
    <PageContainer isLoading={!mounted}>
      <div className='flex flex-col gap-5 pb-10' dir='rtl'>
        {/* Clean Minimal Single-Row Header */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <h1 className='text-lg font-black tracking-tight text-foreground'>الإعدادات العامة</h1>
            <p className='text-xs font-medium text-muted-foreground'>
              تخصيص الشعار والهوية البصرية للداشبورد وتطبيق الموبايل وإدارة الأفرع
            </p>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            {isDirty && (
              <>
                <Badge
                  variant='outline'
                  className='border-amber-300 bg-amber-50 text-xs font-bold text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300'
                >
                  تعديلات غير محفوظة
                </Badge>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={handleResetChanges}
                  disabled={saveSettingsMutation.isPending}
                  className='h-9 gap-1.5 rounded-xl text-xs font-bold'
                >
                  <RotateCcw className='size-3.5' />
                  تراجع
                </Button>
              </>
            )}
            <Button
              type='button'
              onClick={handleSaveSettings}
              disabled={!isDirty || saveSettingsMutation.isPending || !canManageSettings}
              className='h-9 gap-1.5 rounded-xl bg-[#e15200] px-4 text-xs font-extrabold text-white shadow-xs hover:bg-[#c84800]'
            >
              {saveSettingsMutation.isPending ? (
                <Icons.spinner className='size-4 animate-spin' />
              ) : (
                <Save className='size-4' />
              )}
              <span>{saveSettingsMutation.isPending ? 'جارٍ الحفظ...' : 'حفظ التغييرات'}</span>
            </Button>
          </div>
        </div>

        {!isGeneralMgr && (
          <div className='flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/60 dark:bg-amber-950/20'>
            <Icons.warning className='mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400' />
            <div>
              <h3 className='text-sm font-extrabold text-amber-900 dark:text-amber-200'>
                صلاحية العرض فقط
              </h3>
              <p className='mt-0.5 text-xs text-amber-800 dark:text-amber-300/90'>
                تعديل الإعدادات العامة والشعار والأفرع متاح للمدير العام فقط.
              </p>
            </div>
          </div>
        )}

        {/* 2-Column Corbel Bento Grid */}
        <div className='grid grid-cols-1 items-start gap-5 lg:grid-cols-12'>
          {/* Right Primary Column (7 cols): Brand Identity & Logo */}
          <div className='space-y-5 lg:col-span-7'>
            {/* Logo & Live Multi-Surface Preview Card */}
            <div className='overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_1px_3px_rgba(0,0,0,0.03)]'>
              <div className='flex items-center justify-between gap-3 border-b border-border/70 px-5 py-4'>
                <div className='flex items-center gap-2.5'>
                  <div className='flex size-9 items-center justify-center rounded-xl bg-[#e15200]/10 text-[#e15200] dark:text-[#ff8d4c]'>
                    <ImageIcon className='size-4' />
                  </div>
                  <div>
                    <h2 className='text-sm font-extrabold text-foreground'>
                      الشعار والهوية البصرية
                    </h2>
                    <p className='text-[11px] text-muted-foreground'>
                      ينعكس تلقائياً في الداشبورد، صفحة الدخول، البطاقات، التقارير، وتطبيق الموبايل
                    </p>
                  </div>
                </div>
                {logoUrl && (
                  <Badge
                    variant='outline'
                    className='gap-1 border-emerald-200 bg-emerald-50 text-[11px] font-bold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                  >
                    <CheckCircle2 className='size-3' />
                    شعار مخصص
                  </Badge>
                )}
              </div>

              <div className='space-y-5 p-5'>
                <ImageUploader
                  label='رفع شعار جديد (PNG / WEBP بخلفية شفافة)'
                  category='logo'
                  value={logoUrl}
                  onChange={setLogoUrl}
                  description='يُفضّل صورة مربعة أو أفقية بخلفية شفافة (PNG / WEBP) بوضوح عالٍ.'
                />

                {/* Live 3-Context Preview */}
                <div className='space-y-2'>
                  <span className='block text-xs font-bold text-muted-foreground'>
                    معاينة مباشرة في النظام وتطبيق الموبايل
                  </span>
                  <div className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
                    {/* 1. Dark Header / Print Banner Preview */}
                    <div className='flex flex-col items-center justify-center gap-2 rounded-xl border border-border/60 bg-[#212121] p-4 text-white'>
                      <img
                        src={effectiveLogo}
                        alt='Dark preview'
                        className='h-11 max-w-[110px] object-contain'
                      />
                      <span className='max-w-full truncate text-[11px] font-bold text-white/85'>
                        {effectiveName}
                      </span>
                      <span className='text-[10px] text-white/50'>التقارير والطباعة</span>
                    </div>

                    {/* 2. Light Login / Dashboard Preview */}
                    <div className='flex flex-col items-center justify-center gap-2 rounded-xl border border-border/80 bg-muted/30 p-4'>
                      <img
                        src={effectiveLogo}
                        alt='Light preview'
                        className='h-11 max-w-[110px] object-contain'
                      />
                      <span className='max-w-full truncate text-[11px] font-bold text-foreground'>
                        {effectiveName}
                      </span>
                      <span className='text-[10px] text-muted-foreground'>صفحة الدخول</span>
                    </div>

                    {/* 3. Mobile App Preview */}
                    <div className='flex flex-col items-center justify-center gap-2 rounded-xl border border-[#e15200]/25 bg-gradient-to-br from-[#e15200]/10 to-transparent p-4'>
                      <div className='flex size-11 items-center justify-center rounded-xl bg-white p-1.5 shadow-xs'>
                        <img
                          src={effectiveLogo}
                          alt='Mobile preview'
                          className='size-full object-contain'
                        />
                      </div>
                      <span className='inline-flex items-center gap-1 text-[11px] font-bold text-foreground'>
                        <Smartphone className='size-3 text-[#e15200]' />
                        تطبيق المندوب
                      </span>
                      <span className='text-[10px] text-muted-foreground'>شاشة الدخول والـ QR</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* General Site Info Card */}
            <div className='overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_1px_3px_rgba(0,0,0,0.03)]'>
              <div className='flex items-center gap-2.5 border-b border-border/70 px-5 py-4'>
                <div className='flex size-9 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400'>
                  <Globe className='size-4' />
                </div>
                <div>
                  <h2 className='text-sm font-extrabold text-foreground'>بيانات النظام والرابط</h2>
                  <p className='text-[11px] text-muted-foreground'>
                    الاسم الرسمي للمؤسسة ورابط تحميل التطبيق على المتجر
                  </p>
                </div>
              </div>

              <div className='space-y-4 p-5'>
                <div className='space-y-1.5'>
                  <Label className='text-xs font-bold text-muted-foreground'>
                    اسم الموقع / المؤسسة
                  </Label>
                  <Input
                    value={siteName}
                    onChange={(e) => setSiteName(e.target.value)}
                    placeholder='مثال: نظام إدارة التوصيل AAMS'
                    className='h-10 rounded-xl text-sm font-semibold'
                    disabled={!canManageSettings}
                  />
                </div>

                <div className='space-y-1.5'>
                  <Label className='flex items-center gap-1.5 text-xs font-bold text-muted-foreground'>
                    <Link2 className='size-3.5' />
                    رابط تحميل تطبيق المندوب (Google Play)
                  </Label>
                  <Input
                    value={appDownloadUrl}
                    onChange={(e) => setAppDownloadUrl(e.target.value)}
                    placeholder='https://play.google.com/store/apps/details?id=com.aams.app'
                    dir='ltr'
                    className='h-10 rounded-xl text-left font-mono text-xs'
                    disabled={!canManageSettings}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Left Secondary Column (5 cols): Branches Management */}
          <div className='overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_1px_3px_rgba(0,0,0,0.03)] lg:col-span-5'>
            <div className='flex items-center justify-between gap-2 border-b border-border/70 px-5 py-4'>
              <div className='flex items-center gap-2.5'>
                <div className='flex size-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'>
                  <Building2 className='size-4' />
                </div>
                <div>
                  <div className='flex items-center gap-2'>
                    <h2 className='text-sm font-extrabold text-foreground'>إدارة الأفرع</h2>
                    <Badge variant='secondary' className='font-mono text-[11px] font-bold'>
                      {branches.length}
                    </Badge>
                  </div>
                  <p className='text-[11px] text-muted-foreground'>
                    فروع التشغيل المرتبطة بالمناديب والمشرفين
                  </p>
                </div>
              </div>

              <Button
                type='button'
                size='sm'
                onClick={() => setAddBranchOpen(true)}
                disabled={!canManageSettings}
                className='h-8 gap-1 rounded-xl bg-[#212121] px-3 text-xs font-bold text-white hover:bg-[#e15200] dark:bg-muted dark:text-foreground dark:hover:bg-[#e15200] dark:hover:text-white'
              >
                <Plus className='size-3.5' />
                إضافة فرع
              </Button>
            </div>

            <div className='p-3'>
              {branchesLoading ? (
                <div className='space-y-2 p-2'>
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className='h-14 animate-pulse rounded-xl bg-muted' />
                  ))}
                </div>
              ) : branches.length === 0 ? (
                <div className='flex flex-col items-center justify-center gap-2 py-12 text-center'>
                  <Building2 className='size-9 text-muted-foreground/35' />
                  <p className='text-sm font-bold text-foreground'>لا توجد أفرع مسجلة</p>
                  <Button
                    size='sm'
                    variant='outline'
                    onClick={() => setAddBranchOpen(true)}
                    disabled={!canManageSettings}
                    className='mt-1 h-8 gap-1 rounded-xl text-xs font-bold'
                  >
                    <Plus className='size-3.5' />
                    إضافة أول فرع
                  </Button>
                </div>
              ) : (
                <div className='divide-y divide-border/50'>
                  {branches.map((branch, idx) => (
                    <div
                      key={branch.id}
                      className='flex items-center justify-between gap-2 rounded-xl px-3 py-3 transition-colors hover:bg-muted/35'
                    >
                      <div className='flex min-w-0 items-center gap-2.5'>
                        <span className='flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted font-mono text-xs font-black text-muted-foreground'>
                          {idx + 1}
                        </span>
                        <div className='min-w-0'>
                          <p className='truncate text-sm font-extrabold text-foreground'>
                            {branch.name}
                          </p>
                          <span className='inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground'>
                            <Users className='size-3' />
                            {branch.employee_count ?? 0} موظف
                          </span>
                        </div>
                      </div>

                      <div className='flex shrink-0 items-center gap-1'>
                        <Button
                          type='button'
                          variant='ghost'
                          size='icon'
                          onClick={() => {
                            setEditingBranch({ ...branch });
                            setEditBranchOpen(true);
                          }}
                          disabled={!canManageSettings}
                          className='size-8 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground'
                          title='تعديل اسم الفرع'
                        >
                          <Pencil className='size-3.5' />
                        </Button>
                        <Button
                          type='button'
                          variant='ghost'
                          size='icon'
                          onClick={() => setDeletingBranch(branch)}
                          disabled={!canManageSettings}
                          className='size-8 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                          title='حذف الفرع'
                        >
                          <Trash2 className='size-3.5' />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add Branch Dialog */}
      <Dialog
        open={addBranchOpen}
        onOpenChange={(o) => !o && !createBranchMutation.isPending && setAddBranchOpen(o)}
      >
        <DialogContent dir='rtl'>
          <DialogHeader>
            <DialogTitle>إضافة فرع جديد</DialogTitle>
            <DialogDescription>أدخل اسم الفرع الذي تريد إضافته للنظام.</DialogDescription>
          </DialogHeader>
          <div className='space-y-2 py-2'>
            <Label className='text-xs font-bold text-muted-foreground'>اسم الفرع</Label>
            <Input
              value={newBranchName}
              onChange={(e) => setNewBranchName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !createBranchMutation.isPending && newBranchName.trim()) {
                  createBranchMutation.mutate(newBranchName.trim());
                }
              }}
              placeholder='مثال: فرع الخبر الشمالي'
              className='h-10 rounded-xl text-sm'
              autoFocus
            />
          </div>
          <DialogFooter className='gap-2'>
            <Button
              variant='outline'
              onClick={() => {
                setAddBranchOpen(false);
                setNewBranchName('');
              }}
              disabled={createBranchMutation.isPending}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => newBranchName.trim() && createBranchMutation.mutate(newBranchName.trim())}
              disabled={createBranchMutation.isPending || !newBranchName.trim()}
              className='bg-[#e15200] text-white hover:bg-[#c84800]'
            >
              {createBranchMutation.isPending ? 'جارٍ الإنشاء...' : 'حفظ الفرع'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Branch Dialog */}
      <Dialog
        open={editBranchOpen}
        onOpenChange={(o) => !o && !updateBranchMutation.isPending && setEditBranchOpen(o)}
      >
        <DialogContent dir='rtl'>
          <DialogHeader>
            <DialogTitle>تعديل اسم الفرع</DialogTitle>
            <DialogDescription>قم بتعديل اسم الفرع الحالي.</DialogDescription>
          </DialogHeader>
          <div className='space-y-2 py-2'>
            <Label className='text-xs font-bold text-muted-foreground'>اسم الفرع</Label>
            <Input
              value={editingBranch?.name || ''}
              onChange={(e) =>
                setEditingBranch((prev) => (prev ? { ...prev, name: e.target.value } : prev))
              }
              onKeyDown={(e) => {
                if (
                  e.key === 'Enter' &&
                  !updateBranchMutation.isPending &&
                  editingBranch?.name?.trim()
                ) {
                  updateBranchMutation.mutate({
                    id: editingBranch.id,
                    name: editingBranch.name.trim()
                  });
                }
              }}
              className='h-10 rounded-xl text-sm'
              autoFocus
            />
          </div>
          <DialogFooter className='gap-2'>
            <Button
              variant='outline'
              onClick={() => {
                setEditBranchOpen(false);
                setEditingBranch(null);
              }}
              disabled={updateBranchMutation.isPending}
            >
              إلغاء
            </Button>
            <Button
              onClick={() =>
                editingBranch?.name?.trim() &&
                updateBranchMutation.mutate({
                  id: editingBranch.id,
                  name: editingBranch.name.trim()
                })
              }
              disabled={updateBranchMutation.isPending || !editingBranch?.name?.trim()}
              className='bg-[#e15200] text-white hover:bg-[#c84800]'
            >
              {updateBranchMutation.isPending ? 'جارٍ الحفظ...' : 'حفظ التعديلات'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Branch AlertDialog */}
      <AlertDialog
        open={Boolean(deletingBranch)}
        onOpenChange={(o) => !o && !deleteBranchMutation.isPending && setDeletingBranch(null)}
      >
        <AlertDialogContent dir='rtl'>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف فرع &quot;{deletingBranch?.name}&quot;؟</AlertDialogTitle>
            <AlertDialogDescription>
              سيتم إزالة الفرع من القائمة. أي موظف مرتبط به سيبقى بياناته محفوظة بدون فرع حتى يتم
              إسناده لفرع آخر.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className='gap-2 sm:justify-start'>
            <AlertDialogAction
              disabled={deleteBranchMutation.isPending}
              onClick={() => deletingBranch && deleteBranchMutation.mutate(deletingBranch.id)}
              className='bg-rose-600 text-white hover:bg-rose-700'
            >
              {deleteBranchMutation.isPending ? 'جارٍ الحذف...' : 'نعم، احذف الفرع'}
            </AlertDialogAction>
            <AlertDialogCancel>تراجع</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageContainer>
  );
}
