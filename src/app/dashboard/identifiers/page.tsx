'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import { Button } from '@/components/ui/button';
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
  type IdentifierViewMode,
  type StatusFilter,
  computeIdentifierCounts,
  filterIdentifiers,
  getAppMeta,
  getLinkedEmployees,
  hydrateIdentifiers,
  resolveAppCategory
} from '@/components/aams/identifiers/identifier-types';
import { IdentifierCard } from '@/components/aams/identifiers/identifier-card';
import { IdentifierList } from '@/components/aams/identifiers/identifier-list';
import { IdentifierEditorSheet } from '@/components/aams/identifiers/identifier-editor-sheet';
import { LinkDelegateSheet } from '@/components/aams/identifiers/link-delegate-sheet';
import { LayoutGrid, List, Plus, RefreshCw } from 'lucide-react';

const VIEW_MODE_STORAGE_KEY = 'aams_identifiers_view_mode';

export default function IdentifiersPage() {
  const { dir } = useLocale();
  const [searchQuery, setSearchQuery] = usePageSearch(
    'ابحث في جميع التطبيقات بالاسم، الكود، الجوال، أو المندوب...'
  );

  const [identifiers, setIdentifiers] = useState<IdentifierPerformance[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Default to NINJA first (no 'ALL' tab), ACTIVE status, and remembered viewMode (cards | list)
  const [appFilter, setAppFilter] = useState<AppCategory>('NINJA');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ACTIVE');
  const [viewMode, setViewMode] = useState<IdentifierViewMode>('cards');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
      if (saved === 'cards' || saved === 'list') {
        setViewMode(saved);
      }
    } catch {
      // ignore storage access issues
    }
  }, []);

  const handleSetViewMode = (mode: IdentifierViewMode) => {
    setViewMode(mode);
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
    } catch {
      // ignore storage access issues
    }
  };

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

  const counts = useMemo(
    () => computeIdentifierCounts(identifiers, appFilter),
    [identifiers, appFilter]
  );

  const isSearching = searchQuery.trim().length > 0;

  const filteredIdentifiers = useMemo(
    () => filterIdentifiers(identifiers, appFilter, statusFilter, searchQuery),
    [identifiers, appFilter, statusFilter, searchQuery]
  );

  const driversList = useMemo(() => {
    const alreadyLinkedIds = new Set(
      (linkTarget ? getLinkedEmployees(linkTarget) : []).map((e) => e.id)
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
    setFormAppPreset(appFilter !== 'OTHER' ? appFilter : 'NINJA');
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
        setAppFilter(resolveAppCategory(finalApp));
        setStatusFilter(formBlocked ? 'BLOCKED' : 'AVAILABLE');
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
        nextBlocked ? 'تم الحظر بواسطة الإدارة' : '',
        item
      );
      setIdentifiers((prev) =>
        prev.map((i) =>
          i.id === item.id
            ? {
                ...i,
                is_blocked: nextBlocked,
                is_active: !nextBlocked,
                account_status: nextBlocked ? 'SUSPENDED_PERM' : 'ACTIVE',
                blocked_reason: nextBlocked ? 'محظور' : ''
              }
            : i
        )
      );
      toast.success(nextBlocked ? 'تم حظر المعرّف' : 'تم فك الحظر وتفعيل المعرّف');
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { error?: string } }; message?: string };
      toast.error(errObj.response?.data?.error || 'تعذر تحديث حالة المعرّف');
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
          const currentLinked = [...getLinkedEmployees(item)];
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
            ? `تم ربط ${emp.name} بالمعرّف`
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

  const appTabs: Array<{ key: AppCategory; label: string; count: number; logo: string }> = [
    { key: 'NINJA', label: 'نينجا', count: counts.ninja, logo: '/ninja.png' },
    { key: 'KEETA', label: 'كيتا', count: counts.keeta, logo: '/keeta.png' },
    { key: 'HUNGER', label: 'هنقرستيشن', count: counts.hunger, logo: '/hungerstation.png' },
    ...(counts.toyouTotal > 0
      ? [{ key: 'TOYOU' as const, label: 'تو يو', count: counts.toyou, logo: '/toyou.png' }]
      : []),
    ...(counts.otherTotal > 0
      ? [{ key: 'OTHER' as const, label: 'أخرى', count: counts.other, logo: '' }]
      : [])
  ];

  const statusTabs: Array<{
    key: StatusFilter;
    label: string;
    count: number;
    dotClass: string;
  }> = [
    { key: 'ACTIVE', label: 'نشط', count: counts.appActive, dotClass: 'bg-emerald-500' },
    { key: 'AVAILABLE', label: 'متبقي', count: counts.appAvailable, dotClass: 'bg-sky-500' },
    { key: 'BLOCKED', label: 'محظور', count: counts.appBlocked, dotClass: 'bg-red-500' }
  ];

  return (
    <PageContainer>
      <div className='flex flex-col gap-4' dir={dir}>
        {/* Clean Header */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-wrap items-center gap-2.5'>
            <h1 className='text-xl font-black tracking-tight text-foreground'>معرفات التطبيقات</h1>
            {isSearching && (
              <span className='rounded-full border border-[#e15200]/30 bg-[#e15200]/10 px-3 py-0.5 text-xs font-extrabold text-[#e15200] dark:text-[#ff8d4c]'>
                بحث في جميع التطبيقات ({filteredIdentifiers.length})
              </span>
            )}
          </div>

          <div className='flex items-center gap-2'>
            <Button
              type='button'
              variant='outline'
              size='icon'
              onClick={() => void loadData(true)}
              disabled={refreshing}
              className='size-10 cursor-pointer rounded-xl'
              aria-label='تحديث'
            >
              <RefreshCw className={cn('size-4', refreshing && 'animate-spin')} />
            </Button>

            <Button
              type='button'
              onClick={openCreateModal}
              className='h-10 cursor-pointer gap-1.5 rounded-xl bg-gradient-to-l from-[#e15200] to-[#ff8d4c] px-4 font-extrabold text-white hover:opacity-95'
            >
              <Plus className='size-4' />
              <span>إضافة معرّف</span>
            </Button>
          </div>
        </div>

        {/* Single-Row Unified Toolbar: App Tabs (Ninja First) + 3-State Segmented Filter + View Switcher */}
        <div className='flex flex-wrap items-center justify-between gap-2.5'>
          {/* App Pills (Ninja First, No 'All' Tab) */}
          <div className='flex flex-wrap items-center gap-2'>
            {appTabs.map((tab) => {
              const active = !isSearching && appFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type='button'
                  onClick={() => {
                    if (isSearching) setSearchQuery('');
                    setAppFilter(tab.key);
                  }}
                  className={cn(
                    'flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition-all touch-manipulation active:scale-[0.98]',
                    active
                      ? 'border-[#e15200] bg-[#e15200] text-white shadow-xs'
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
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.2 font-mono text-[11px]',
                      active ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground'
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Controls: Scoped 3-State Status Pills (نشط | متبقي | محظور) + Cards/List Toggle */}
          <div className='flex flex-wrap items-center gap-2'>
            {!isSearching && (
              <div className='inline-flex items-center gap-0.5 rounded-full border border-border/80 bg-muted/60 p-1'>
                {statusTabs.map((st) => {
                  const active = statusFilter === st.key;
                  return (
                    <button
                      key={st.key}
                      type='button'
                      onClick={() => setStatusFilter(st.key)}
                      className={cn(
                        'inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold transition-all touch-manipulation',
                        active
                          ? 'bg-card text-foreground shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      <span className={cn('size-2 rounded-full', st.dotClass)} />
                      <span>{st.label}</span>
                      <span
                        className={cn(
                          'font-mono text-[11px]',
                          active ? 'text-foreground' : 'text-muted-foreground'
                        )}
                      >
                        ({st.count})
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* View Switcher: Cards (كروت) vs List (قائمة) */}
            <div className='inline-flex items-center gap-0.5 rounded-full border border-border/80 bg-muted/60 p-1'>
              <button
                type='button'
                onClick={() => handleSetViewMode('cards')}
                className={cn(
                  'inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold transition-all touch-manipulation',
                  viewMode === 'cards'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <LayoutGrid className='size-3.5' />
                <span>كروت</span>
              </button>

              <button
                type='button'
                onClick={() => handleSetViewMode('list')}
                className={cn(
                  'inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold transition-all touch-manipulation',
                  viewMode === 'list'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <List className='size-3.5' />
                <span>قائمة</span>
              </button>
            </div>
          </div>
        </div>

        {/* Content: Loading / Empty State / Cards Grid / List Table */}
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
              {isSearching
                ? 'لا توجد معرّفات مطابقة للبحث في أي تطبيق'
                : statusFilter === 'AVAILABLE'
                  ? 'لا توجد معرّفات متبقية (غير مرتبطة) حالياً في هذا التطبيق'
                  : statusFilter === 'BLOCKED'
                    ? 'لا توجد معرّفات محظورة في هذا التطبيق'
                    : 'لا توجد معرّفات نشطة مرتبطة بمناديب في هذا التطبيق'}
            </p>
          </div>
        ) : viewMode === 'list' ? (
          <IdentifierList
            items={filteredIdentifiers}
            linkingId={linkingId}
            onToggleBlock={(it) => void handleToggleBlock(it)}
            onEdit={openEditModal}
            onOpenLink={(it) => {
              setDelegateSearch('');
              setLinkTarget(it);
            }}
            onUnlink={(it, empId) => void handleLinkDelegate(it, null, 'remove', empId)}
          />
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
