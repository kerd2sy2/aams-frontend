'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { RotateCcw, Save } from 'lucide-react';
import PageContainer from '@/components/layout/page-container';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { getAdminUser } from '@/lib/aams/auth';
import { hasPermission, isExecutiveAdmin } from '@/lib/aams/permissions';
import { branchApi, settingsApi } from '@/lib/aams/services';
import type { AppSettings, Branch } from '@/types/aams';
import { BrandingSettingsCards } from '@/components/aams/settings/branding-settings-cards';
import { BranchesSection } from '@/components/aams/settings/branches-section';
import { BranchDialogs } from '@/components/aams/settings/branch-dialogs';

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
      <div className='flex flex-1 flex-col gap-5' dir='rtl'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <h1 className='text-lg font-black tracking-tight text-foreground'>إعدادات النظام</h1>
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

        <BrandingSettingsCards
          logoUrl={logoUrl}
          onLogoUrlChange={setLogoUrl}
          effectiveLogo={effectiveLogo}
          siteName={siteName}
          onSiteNameChange={setSiteName}
          effectiveName={effectiveName}
          appDownloadUrl={appDownloadUrl}
          onAppDownloadUrlChange={setAppDownloadUrl}
          canManageSettings={canManageSettings}
        />

        <BranchesSection
          branches={branches}
          branchesLoading={branchesLoading}
          canManageSettings={canManageSettings}
          onAddBranch={() => setAddBranchOpen(true)}
          onEditBranch={(branch) => {
            setEditingBranch({ ...branch });
            setEditBranchOpen(true);
          }}
          onDeleteBranch={setDeletingBranch}
        />
      </div>

      <BranchDialogs
        addBranchOpen={addBranchOpen}
        onAddBranchOpenChange={setAddBranchOpen}
        newBranchName={newBranchName}
        onNewBranchNameChange={setNewBranchName}
        isCreating={createBranchMutation.isPending}
        onCreateBranch={(name) => createBranchMutation.mutate(name)}
        editBranchOpen={editBranchOpen}
        onEditBranchOpenChange={setEditBranchOpen}
        editingBranch={editingBranch}
        onEditingBranchChange={setEditingBranch}
        isUpdating={updateBranchMutation.isPending}
        onUpdateBranch={(payload) => updateBranchMutation.mutate(payload)}
        deletingBranch={deletingBranch}
        onDeletingBranchChange={setDeletingBranch}
        isDeleting={deleteBranchMutation.isPending}
        onDeleteBranch={(id) => deleteBranchMutation.mutate(id)}
      />
    </PageContainer>
  );
}
