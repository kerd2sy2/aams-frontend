'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { targetWebApi } from '@/lib/aams/target-api';
import { employeeApi } from '@/lib/aams/services';
import { isAbscondedOrResigned } from '@/lib/aams/employee-status';
import { useLocale } from '@/components/layout/locale-provider';
import { cn } from '@/lib/utils';
import { toEnglishDigits } from '@/lib/aams/plate-utils';
import type { IdentifierPerformance } from '@/types/target';
import type { Employee } from '@/types/aams';
import {
  type AppCategory,
  type StatusFilter,
  computeIdentifierCounts,
  filterIdentifiers,
  getAppMeta,
  hydrateIdentifiers
} from '@/components/aams/identifiers/identifier-types';
import { IdentifierCard } from '@/components/aams/identifiers/identifier-card';
import { IdentifierEditorSheet } from '@/components/aams/identifiers/identifier-editor-sheet';
import { LinkDelegateSheet } from '@/components/aams/identifiers/link-delegate-sheet';
import { Plus, RefreshCw } from 'lucide-react';

export default function IdentifiersPage() {
  const { dir } = useLocale();
  const [searchQuery] = usePageSearch('ابحث بالاسم، الكود، الجوال، المندوب، أو التطبيق...');

  const [identifiers, setIdentifiers] = useState<IdentifierPerformance[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [appFilter, setAppFilter] = useState<AppCategory>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ACTIVE');

  // Add / Edit Dialog state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<IdentifierPerformance | null>(null);
  const [saving, setSaving] = useState(false);
  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formAppPreset, setFormAppPreset] = useState<string>('NINJA');
  const [formCustomApp, setFormCustomApp] = useState('');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formBlocked, setFormBlocked] = useState(false);

  // Link Delegate Picker Dialog state
  const [linkTarget, setLinkTarget] = useState<IdentifierPerformance | null>(null);
  const [delegateSearch, setDelegateSearch] = useState('');
  const [linkingId, setLinkingId] = useState<string | null>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const [identsRes, empsRes] = await Promise.all([
        targetWebApi.listIdentifiers().catch(() => []),
        employeeApi
          .getAll({ limit: 500 })
          .then((res) => res.data || [])
          .catch(() => [])
      ]);

      const rawIdents = Array.isArray(identsRes) ? identsRes : [];
      const rawEmps = Array.isArray(empsRes) ? empsRes : [];

      setIdentifiers(hydrateIdentifiers(rawIdents, rawEmps));
      setEmployees(rawEmps);
    } catch {
      toast.error('فشل في جلب بيانات المعرّفات');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const counts = useMemo(() => computeIdentifierCounts(identifiers), [identifiers]);

  const filteredIdentifiers = useMemo(
    () => filterIdentifiers(identifiers, appFilter, statusFilter, searchQuery),
    [identifiers, appFilter, statusFilter, searchQuery]
  );

  const driversList = useMemo(() => {
    const alreadyLinkedIds = new Set(
      (linkTarget?.linked_employees || (linkTarget?.employee ? [linkTarget.employee] : [])).map(
        (e) => e.id
      )
    );
    const drivers = employees.filter(
      (e) =>
        (!e.job_role || e.job_role === 'DRIVER') &&
        !isAbscondedOrResigned(e) &&
        !alreadyLinkedIds.has(e.id)
    );
    const q = delegateSearch.trim();
    if (!q) return drivers;
    return drivers.filter((e) =>
      smartMatch(q, [e.name, e.key_number, e.national_id, e.phone, e.motorcycle_number])
    );
  }, [employees, delegateSearch, linkTarget]);

  const openCreateModal = () => {
    setEditingItem(null);
    setFormName('');
    setFormCode('');
    setFormAppPreset(appFilter !== 'ALL' && appFilter !== 'OTHER' ? appFilter : 'KEETA');
    setFormCustomApp('');
    setFormImageUrl('');
    setFormBlocked(false);
    setEditorOpen(true);
  };

  const openEditModal = (item: IdentifierPerformance) => {
    const meta = getAppMeta(item.app_name);
    const isPreset = ['NINJA', 'KEETA', 'HUNGER', 'TOYOU'].includes(meta.key);
    setEditingItem(item);
    setFormName(item.name_ar || item.name || '');
    setFormCode(item.code || item.ninja_id || '');
    setFormAppPreset(isPreset ? meta.key : 'OTHER');
    setFormCustomApp(isPreset ? '' : item.app_name || '');
    setFormImageUrl(item.avatar || (item as { image_url?: string }).image_url || '');
    setFormBlocked(Boolean(item.is_blocked));
    setEditorOpen(true);
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const url = await employeeApi.uploadImage(file, 'identifiers');
      setFormImageUrl(url);
      toast.success('تم رفع صورة المعرّف بنجاح');
    } catch {
      toast.error('تعذر رفع الصورة');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSaveIdentifier = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formName.trim();
    const cleanCode = toEnglishDigits(formCode.trim());
    const finalApp = formAppPreset === 'OTHER' ? formCustomApp.trim().toUpperCase() : formAppPreset;

    if (!cleanName) {
      toast.error('يرجى إدخال اسم الحساب');
      return;
    }
    if (!finalApp) {
      toast.error('يرجى تحديد اسم التطبيق');
      return;
    }

    setSaving(true);
    try {
      const cleanImage = formImageUrl.trim();
      const payload = {
        name: cleanName,
        name_ar: cleanName,
        code: cleanCode,
        ninja_id: cleanCode,
        app_name: finalApp,
        image_url: cleanImage || undefined,
        avatar: cleanImage || undefined,
        is_active: !formBlocked,
        is_blocked: formBlocked,
        blocked_reason: formBlocked ? 'محظور من الإدارة' : ''
      };

      if (editingItem) {
        await targetWebApi.updateIdentifier(editingItem.id, payload);
        toast.success('تم تحديث المعرّف بنجاح');
      } else {
        await targetWebApi.createIdentifier(payload);
        toast.success('تمت إضافة المعرّف بنجاح');
      }
      setEditorOpen(false);
      await loadData(true);
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { error?: string } }; message?: string };
      toast.error(errObj.response?.data?.error || errObj.message || 'تعذر حفظ المعرّف');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleBlock = async (item: IdentifierPerformance) => {
    const nextBlocked = !item.is_blocked;
    try {
      await targetWebApi.toggleBlockIdentifier(
        item.id,
        nextBlocked,
        nextBlocked ? 'تم الحظر بواسطة الإدارة' : ''
      );
      setIdentifiers((prev) =>
        prev.map((i) =>
          i.id === item.id
            ? {
                ...i,
                is_blocked: nextBlocked,
                is_active: !nextBlocked,
                blocked_reason: nextBlocked ? 'محظور' : ''
              }
            : i
        )
      );
      toast.success(nextBlocked ? 'تم حظر المعرّف' : 'تم تفعيل المعرّف بنجاح');
    } catch {
      toast.error('تعذر تحديث حالة المعرّف');
    }
  };

  const handleLinkDelegate = async (
    identifier: IdentifierPerformance,
    emp: Employee | null,
    mode: 'add' | 'remove' = 'add',
    removeEmployeeId?: string
  ) => {
    setLinkingId(identifier.id);
    try {
      const targetEmpId = mode === 'remove' ? removeEmployeeId || null : emp ? emp.id : null;
      await targetWebApi.linkIdentifierToEmployee(identifier.id, targetEmpId, mode);
      setIdentifiers((prev) =>
        prev.map((item) => {
          if (item.id !== identifier.id) return item;
          const currentLinked =
            item.linked_employees && item.linked_employees.length > 0
              ? [...item.linked_employees]
              : item.employee
                ? [item.employee]
                : [];
          let nextLinked = currentLinked;
          if (mode === 'remove' && targetEmpId) {
            nextLinked = currentLinked.filter((x) => x.id !== targetEmpId);
          } else if (mode === 'add' && emp) {
            if (!currentLinked.some((x) => x.id === emp.id)) {
              nextLinked = [
                ...currentLinked,
                {
                  id: emp.id,
                  name: emp.name,
                  key_number: emp.key_number,
                  phone: emp.phone
                }
              ];
            }
          }
          const primary = nextLinked[0] || null;
          return {
            ...item,
            employee_id: primary ? primary.id : null,
            employee: primary,
            linked_employees: nextLinked
          };
        })
      );
      toast.success(
        mode === 'remove'
          ? 'تم فك ربط المندوب عن المعرّف'
          : emp
            ? `تم إضافة ${emp.name} إلى المعرّف`
            : 'تم التحديث'
      );
      setLinkTarget(null);
      setDelegateSearch('');
    } catch {
      toast.error('تعذر تحديث ربط المندوب');
    } finally {
      setLinkingId(null);
    }
  };

  return (
    <PageContainer>
      <div className='flex flex-col gap-4' dir={dir}>
        {/* Header & Primary Action */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex items-center gap-2.5'>
            <h1 className='text-xl font-black tracking-tight text-foreground'>معرفات التطبيقات</h1>
            <Badge variant='secondary' className='rounded-full font-mono text-xs font-bold'>
              {statusFilter === 'BLOCKED'
                ? `${filteredIdentifiers.length} محظور`
                : `${filteredIdentifiers.length} / ${counts.active} نشط`}
            </Badge>
            {counts.blocked > 0 && statusFilter !== 'BLOCKED' && (
              <button
                type='button'
                onClick={() => setStatusFilter('BLOCKED')}
                className='cursor-pointer rounded-full border border-red-500/35 bg-red-500/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-red-700 transition-colors hover:bg-red-500/20 dark:text-red-300'
              >
                إجمالي المحظورين: {counts.blocked}
              </button>
            )}
          </div>

          <div className='flex items-center gap-2'>
            <Button
              type='button'
              variant='outline'
              size='icon'
              onClick={() => void loadData(true)}
              disabled={refreshing}
              className='size-10 rounded-xl'
              aria-label='تحديث'
            >
              <RefreshCw className={cn('size-4', refreshing && 'animate-spin')} />
            </Button>

            <Button
              type='button'
              onClick={openCreateModal}
              className='h-10 gap-1.5 rounded-xl bg-gradient-to-l from-[#e15200] to-[#ff8d4c] px-4 font-extrabold text-white hover:opacity-95'
            >
              <Plus className='size-4' />
              <span>إضافة معرّف</span>
            </Button>
          </div>
        </div>

        {/* Clean Single-Row App Filter Pills + Status Select */}
        <div className='flex flex-wrap items-center justify-between gap-2.5'>
          <div className='flex flex-wrap items-center gap-2'>
            {(
              [
                { key: 'ALL', label: `الكل (${counts.total})`, logo: '' },
                { key: 'KEETA', label: `كيتا (${counts.keeta})`, logo: '/keeta.png' },
                { key: 'NINJA', label: `نينجا (${counts.ninja})`, logo: '/ninja.png' },
                {
                  key: 'HUNGER',
                  label: `هنقرستيشن (${counts.hunger})`,
                  logo: '/hungerstation.png'
                },
                ...(counts.toyou > 0
                  ? [
                      {
                        key: 'TOYOU' as const,
                        label: `تو يو (${counts.toyou})`,
                        logo: '/toyou.png'
                      }
                    ]
                  : []),
                ...(counts.other > 0
                  ? [{ key: 'OTHER' as const, label: `أخرى (${counts.other})`, logo: '' }]
                  : [])
              ] as Array<{ key: AppCategory; label: string; logo: string }>
            ).map((tab) => {
              const active = appFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type='button'
                  onClick={() => setAppFilter(tab.key)}
                  className={cn(
                    'flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition-all active:scale-[0.98]',
                    active
                      ? 'border-[#e15200] bg-[#e15200] text-white'
                      : 'border-border bg-card text-foreground hover:bg-muted/60'
                  )}
                >
                  {tab.logo && (
                    <img
                      src={tab.logo}
                      alt=''
                      className='size-4 rounded-sm bg-white object-contain p-0.5'
                    />
                  )}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <select
            aria-label='الحالة'
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className='h-10 rounded-xl border border-input bg-card px-3 text-base font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring md:text-xs'
          >
            <option value='ACTIVE'>النشطة ({counts.active})</option>
            <option value='LINKED'>مرتبط بمندوب ({counts.linked})</option>
            <option value='UNLINKED'>فاضي / غير مرتبط ({counts.unlinked})</option>
            <option value='BLOCKED'>إجمالي المحظورين ({counts.blocked})</option>
          </select>
        </div>

        {/* Modern Cards Grid */}
        {loading ? (
          <div className='grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3'>
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className='h-[146px] animate-pulse rounded-2xl border border-border/70 bg-muted/40'
              />
            ))}
          </div>
        ) : filteredIdentifiers.length === 0 ? (
          <div className='flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card py-14 text-center'>
            <p className='text-sm font-bold text-muted-foreground'>
              لا توجد معرّفات مطابقة للفلتر أو البحث
            </p>
          </div>
        ) : (
          <div className='grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3'>
            {filteredIdentifiers.map((item) => (
              <IdentifierCard
                key={item.id}
                item={item}
                linkingId={linkingId}
                onToggleBlock={(it) => void handleToggleBlock(it)}
                onEdit={openEditModal}
                onOpenLink={(it) => {
                  setDelegateSearch('');
                  setLinkTarget(it);
                }}
                onUnlink={(it, empId) => void handleLinkDelegate(it, null, 'remove', empId)}
              />
            ))}
          </div>
        )}
      </div>

      <IdentifierEditorSheet
        open={editorOpen}
        onOpenChange={setEditorOpen}
        editingItem={editingItem}
        saving={saving}
        formName={formName}
        setFormName={setFormName}
        formCode={formCode}
        setFormCode={setFormCode}
        formAppPreset={formAppPreset}
        setFormAppPreset={setFormAppPreset}
        formCustomApp={formCustomApp}
        setFormCustomApp={setFormCustomApp}
        formImageUrl={formImageUrl}
        setFormImageUrl={setFormImageUrl}
        uploadingImage={uploadingImage}
        formBlocked={formBlocked}
        setFormBlocked={setFormBlocked}
        onUploadPhoto={(e) => void handleUploadPhoto(e)}
        onSubmit={(e) => void handleSaveIdentifier(e)}
      />

      <LinkDelegateSheet
        linkTarget={linkTarget}
        onClose={() => setLinkTarget(null)}
        delegateSearch={delegateSearch}
        setDelegateSearch={setDelegateSearch}
        driversList={driversList}
        linkingId={linkingId}
        onSelectDelegate={(ident, emp) => void handleLinkDelegate(ident, emp, 'add')}
      />
    </PageContainer>
  );
}
