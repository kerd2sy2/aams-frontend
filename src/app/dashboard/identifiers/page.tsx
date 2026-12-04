'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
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
  Ban,
  Check,
  CheckCircle2,
  Edit2,
  ImagePlus,
  KeyRound,
  Link2,
  Link2Off,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Upload,
  UserPlus
} from 'lucide-react';

type AppCategory = 'ALL' | 'NINJA' | 'KEETA' | 'HUNGER' | 'TOYOU' | 'OTHER';
type StatusFilter = 'ALL' | 'ACTIVE' | 'BLOCKED' | 'LINKED' | 'UNLINKED';

const PRESET_APPS = [
  { key: 'NINJA', label: 'نينجا', logo: '/ninja.png', color: '#10b981' },
  { key: 'KEETA', label: 'كيتا', logo: '/keeta.png', color: '#ea580c' },
  { key: 'HUNGER', label: 'هنقرستيشن', logo: '/hungerstation.png', color: '#f59e0b' },
  { key: 'TOYOU', label: 'تو يو', logo: '/toyou.png', color: '#ef4444' }
] as const;

function getAppMeta(rawApp?: string) {
  const up = String(rawApp || '').trim().toUpperCase();
  if (up.includes('KEETA') || up.includes('كيتا')) {
    return { key: 'KEETA', label: 'كيتا', logo: '/keeta.png', color: '#ea580c' };
  }
  if (up.includes('HUNGER') || up.includes('هنجر') || up.includes('هنقر')) {
    return { key: 'HUNGER', label: 'هنقرستيشن', logo: '/hungerstation.png', color: '#f59e0b' };
  }
  if (up.includes('TOYOU') || up.includes('TOYO') || up.includes('تو يو')) {
    return { key: 'TOYOU', label: 'تو يو', logo: '/toyou.png', color: '#ef4444' };
  }
  if (up.includes('NINJA') || up.includes('نينجا') || !up) {
    return { key: 'NINJA', label: 'نينجا', logo: '/ninja.png', color: '#10b981' };
  }
  return { key: up, label: rawApp?.trim() || up, logo: '', color: '#6366f1' };
}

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

      const empByIdentCode = new Map<string, Employee>();
      for (const emp of rawEmps) {
        const legacyId = String(emp.application_id || '').trim().toLowerCase();
        if (legacyId) empByIdentCode.set(legacyId, emp);

        const rawAssigned = String(emp.assigned_apps || '').trim();
        if (rawAssigned.startsWith('{')) {
          try {
            const parsed = JSON.parse(rawAssigned);
            if (parsed && typeof parsed === 'object') {
              Object.values(parsed).forEach((val) => {
                const clean = String(val || '').trim().toLowerCase();
                if (clean) empByIdentCode.set(clean, emp);
              });
            }
          } catch {
            // ignore malformed JSON
          }
        }
      }

      const hydrated = rawIdents.map((ident) => {
        if (ident.employee_id) return ident;
        const codeKey = String(ident.code || ident.ninja_id || '').trim().toLowerCase();
        const nameKey = String(ident.name || '').trim().toLowerCase();
        const matched =
          (codeKey ? empByIdentCode.get(codeKey) : undefined) ||
          (nameKey ? empByIdentCode.get(nameKey) : undefined);
        if (!matched) return ident;
        return {
          ...ident,
          employee_id: matched.id,
          employee: {
            id: matched.id,
            name: matched.name,
            phone: matched.phone,
            key_number: matched.key_number
          }
        };
      });

      setIdentifiers(hydrated);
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

  // Counts per app (ACTIVE only; blocked has a single global total across all apps)
  const counts = useMemo(() => {
    let ninja = 0;
    let keeta = 0;
    let hunger = 0;
    let toyou = 0;
    let other = 0;
    let blocked = 0;
    let linkedActive = 0;
    let unlinkedActive = 0;

    identifiers.forEach((item) => {
      if (item.is_blocked) {
        blocked++;
        return;
      }
      const m = getAppMeta(item.app_name);
      if (m.key === 'NINJA') ninja++;
      else if (m.key === 'KEETA') keeta++;
      else if (m.key === 'HUNGER') hunger++;
      else if (m.key === 'TOYOU') toyou++;
      else other++;

      if (item.employee_id) linkedActive++;
      else unlinkedActive++;
    });

    const active = linkedActive + unlinkedActive;
    return {
      total: active,
      ninja,
      keeta,
      hunger,
      toyou,
      other,
      blocked,
      active,
      linked: linkedActive,
      unlinked: unlinkedActive
    };
  }, [identifiers]);

  const filteredIdentifiers = useMemo(() => {
    const q = searchQuery.trim();
    return identifiers
      .filter((item) => {
        const meta = getAppMeta(item.app_name);
        if (appFilter !== 'ALL') {
          if (appFilter === 'OTHER') {
            if (['NINJA', 'KEETA', 'HUNGER', 'TOYOU'].includes(meta.key)) return false;
          } else if (meta.key !== appFilter) {
            return false;
          }
        }

        if (statusFilter === 'ACTIVE' && item.is_blocked) return false;
        if (statusFilter === 'BLOCKED' && !item.is_blocked) return false;
        if (statusFilter === 'LINKED' && (!item.employee_id || item.is_blocked)) return false;
        if (statusFilter === 'UNLINKED' && (item.employee_id || item.is_blocked)) return false;

        if (q) {
          return smartMatch(q, [
            item.name,
            item.name_ar,
            item.name_en,
            item.code,
            item.ninja_id,
            item.mobile,
            item.app_name,
            meta.label,
            item.employee?.name,
            item.employee?.key_number
          ]);
        }
        return true;
      })
      .sort((a, b) => {
        if (Boolean(a.is_blocked) !== Boolean(b.is_blocked)) return a.is_blocked ? 1 : -1;
        return (a.name || '').localeCompare(b.name || '', 'ar');
      });
  }, [identifiers, appFilter, statusFilter, searchQuery]);

  const driversList = useMemo(() => {
    const drivers = employees.filter(
      (e) => (!e.job_role || e.job_role === 'DRIVER') && !isAbscondedOrResigned(e)
    );
    const q = delegateSearch.trim();
    if (!q) return drivers;
    return drivers.filter((e) =>
      smartMatch(q, [e.name, e.key_number, e.national_id, e.phone, e.motorcycle_number])
    );
  }, [employees, delegateSearch]);

  const openCreateModal = () => {
    setEditingItem(null);
    setFormName('');
    setFormCode('');
    setFormAppPreset(
      appFilter !== 'ALL' && appFilter !== 'OTHER' ? appFilter : 'KEETA'
    );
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
    const finalApp =
      formAppPreset === 'OTHER' ? formCustomApp.trim().toUpperCase() : formAppPreset;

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

  const handleLinkDelegate = async (identifier: IdentifierPerformance, emp: Employee | null) => {
    setLinkingId(identifier.id);
    try {
      await targetWebApi.linkIdentifierToEmployee(identifier.id, emp ? emp.id : null);
      setIdentifiers((prev) =>
        prev.map((item) =>
          item.id === identifier.id
            ? {
                ...item,
                employee_id: emp ? emp.id : null,
                employee: emp
                  ? {
                      id: emp.id,
                      name: emp.name,
                      key_number: emp.key_number,
                      phone: emp.phone
                    }
                  : null
              }
            : item
        )
      );
      toast.success(emp ? `تم ربط المعرّف بـ ${emp.name}` : 'تم فك ربط المعرّف');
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
                { key: 'HUNGER', label: `هنقرستيشن (${counts.hunger})`, logo: '/hungerstation.png' },
                ...(counts.toyou > 0
                  ? [{ key: 'TOYOU' as const, label: `تو يو (${counts.toyou})`, logo: '/toyou.png' }]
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
            {filteredIdentifiers.map((item) => {
              const appMeta = getAppMeta(item.app_name);
              const isBlocked = Boolean(item.is_blocked);
              const displayName = item.name_ar || item.name || item.code || 'معرّف';
              const displayCode = item.code || item.ninja_id || item.mobile || '';

              return (
                <div
                  key={item.id}
                  className={cn(
                    'flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-all',
                    isBlocked
                      ? 'border-red-500/35 bg-red-500/[0.03]'
                      : 'border-border/80 bg-card hover:border-[#e15200]/35'
                  )}
                >
                  {/* Top Row: Avatar + Name + App + Status Toggle */}
                  <div className='flex items-start justify-between gap-3'>
                    <div className='flex min-w-0 flex-1 items-center gap-3'>
                      <div className='relative shrink-0'>
                        <Avatar className='size-12 border border-border'>
                          {item.avatar ? <AvatarImage src={item.avatar} alt={displayName} /> : null}
                          <AvatarFallback className='bg-muted text-xs font-extrabold text-foreground'>
                            {displayName.slice(0, 2)}
                          </AvatarFallback>
                        </Avatar>
                        {appMeta.logo && (
                          <img
                            src={appMeta.logo}
                            alt={appMeta.label}
                            className='absolute -bottom-0.5 -end-0.5 size-5 rounded-md border border-background bg-white object-contain p-0.5 shadow-xs'
                          />
                        )}
                      </div>

                      <div className='min-w-0 flex-1'>
                        <p className='truncate text-sm font-extrabold text-foreground'>
                          {displayName}
                        </p>
                        <div className='mt-0.5 flex flex-wrap items-center gap-1.5 text-xs'>
                          <span className='font-bold' style={{ color: appMeta.color }}>
                            {appMeta.label}
                          </span>
                          {displayCode && (
                            <>
                              <span className='text-muted-foreground'>·</span>
                              <span className='inline-flex items-center gap-1 font-mono text-muted-foreground'>
                                <Phone className='size-3' />
                                {displayCode}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Quick Edit + Active/Blocked Toggle */}
                    <div className='flex shrink-0 items-center gap-1'>
                      <button
                        type='button'
                        onClick={() => void handleToggleBlock(item)}
                        className={cn(
                          'inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[11px] font-bold transition-colors',
                          isBlocked
                            ? 'border-red-500/40 bg-red-500/15 text-red-700 hover:bg-red-500/25 dark:text-red-300'
                            : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300'
                        )}
                        title={isBlocked ? 'اضغط لفك الحظر' : 'اضغط لحظر المعرّف'}
                      >
                        {isBlocked ? (
                          <>
                            <Ban className='size-3' />
                            <span>محظور</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className='size-3' />
                            <span>متاح</span>
                          </>
                        )}
                      </button>

                      <Button
                        type='button'
                        variant='ghost'
                        size='icon'
                        onClick={() => openEditModal(item)}
                        className='size-8 rounded-lg text-muted-foreground hover:text-foreground'
                        aria-label='تعديل'
                      >
                        <Edit2 className='size-3.5' />
                      </Button>
                    </div>
                  </div>

                  {/* Bottom Row: Clean Linked Delegate Control */}
                  {item.employee ? (
                    <div className='flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/40 px-3 py-2'>
                      <div className='flex min-w-0 items-center gap-2'>
                        <Link2 className='size-3.5 shrink-0 text-[#e15200]' />
                        <span className='truncate text-xs font-bold text-foreground'>
                          {item.employee.name}
                        </span>
                        {item.employee.key_number && (
                          <span className='shrink-0 rounded-md bg-background px-1.5 py-0.5 font-mono text-[10px] font-bold text-muted-foreground'>
                            #{item.employee.key_number}
                          </span>
                        )}
                      </div>
                      <div className='flex shrink-0 items-center gap-1'>
                        <button
                          type='button'
                          onClick={() => {
                            setDelegateSearch('');
                            setLinkTarget(item);
                          }}
                          className='cursor-pointer rounded-lg px-2 py-1 text-[11px] font-bold text-[#e15200] hover:bg-[#e15200]/10 dark:text-[#ff8d4c]'
                        >
                          تغيير
                        </button>
                        <button
                          type='button'
                          disabled={linkingId === item.id}
                          onClick={() => void handleLinkDelegate(item, null)}
                          className='cursor-pointer rounded-lg p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive'
                          title='فك الربط'
                        >
                          <Link2Off className='size-3.5' />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type='button'
                      onClick={() => {
                        setDelegateSearch('');
                        setLinkTarget(item);
                      }}
                      className='flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-border/90 bg-muted/20 text-xs font-bold text-muted-foreground transition-colors hover:border-[#e15200]/50 hover:bg-[#e15200]/5 hover:text-[#e15200]'
                    >
                      <UserPlus className='size-3.5' />
                      <span>ربط بمندوب</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Identifier Side Sheet (Slides from Left) */}
      <Sheet open={editorOpen} onOpenChange={setEditorOpen}>
        <SheetContent
          side='left'
          showCloseButton={false}
          className='flex h-full flex-col gap-4 overflow-y-auto p-5 sm:max-w-md'
        >
          <SheetHeader className='p-0'>
            <SheetTitle className='text-base font-extrabold'>
              {editingItem ? 'تعديل بيانات المعرّف' : 'إضافة معرّف جديد'}
            </SheetTitle>
          </SheetHeader>

          <form onSubmit={handleSaveIdentifier} className='flex flex-col gap-4'>
            {/* App Platform Selector */}
            <div className='flex flex-col gap-2'>
              <label className='text-xs font-bold text-foreground'>التطبيق</label>
              <div className='grid grid-cols-2 gap-2 sm:grid-cols-3'>
                {PRESET_APPS.map((app) => {
                  const active = formAppPreset === app.key;
                  return (
                    <button
                      key={app.key}
                      type='button'
                      onClick={() => setFormAppPreset(app.key)}
                      className={cn(
                        'flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-extrabold transition-all',
                        active
                          ? 'border-[#e15200] bg-[#e15200]/10 text-[#e15200] dark:text-[#ff8d4c]'
                          : 'border-border bg-muted/30 text-foreground hover:bg-muted/60'
                      )}
                    >
                      <img
                        src={app.logo}
                        alt={app.label}
                        className='size-5 rounded-sm bg-white object-contain p-0.5'
                      />
                      <span>{app.label}</span>
                    </button>
                  );
                })}
                <button
                  type='button'
                  onClick={() => setFormAppPreset('OTHER')}
                  className={cn(
                    'flex min-h-11 cursor-pointer items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-extrabold transition-all',
                    formAppPreset === 'OTHER'
                      ? 'border-[#e15200] bg-[#e15200]/10 text-[#e15200] dark:text-[#ff8d4c]'
                      : 'border-border bg-muted/30 text-foreground hover:bg-muted/60'
                  )}
                >
                  <span>تطبيق آخر</span>
                </button>
              </div>

              {formAppPreset === 'OTHER' && (
                <Input
                  type='text'
                  value={formCustomApp}
                  onChange={(e) => setFormCustomApp(e.target.value)}
                  placeholder='اكتب اسم التطبيق (مثال: JAHEZ / MRSOOL)...'
                  className='h-11 rounded-xl text-base md:text-sm'
                  required
                />
              )}
            </div>

            <div className='flex flex-col gap-1.5'>
              <label className='text-xs font-bold text-foreground'>
                اسم الحساب <span className='text-destructive'>*</span>
              </label>
              <Input
                type='text'
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder='مثال: أحمد محمد'
                required
                className='h-11 rounded-xl text-base md:text-sm'
              />
            </div>

            <div className='flex flex-col gap-1.5'>
              <label className='text-xs font-bold text-foreground'>
                كود المعرّف / رقم الجوال
              </label>
              <Input
                type='text'
                value={formCode}
                onChange={(e) => setFormCode(toEnglishDigits(e.target.value))}
                placeholder='مثال: 05xxxxxxxx أو 123456'
                className='h-11 rounded-xl font-mono text-base md:text-sm'
              />
            </div>

            {/* Clean Centered Identifier Photo Picker + URL Field */}
            <div className='flex flex-col items-center gap-3 rounded-2xl border border-border/80 bg-muted/25 p-4'>
              <label className='group relative cursor-pointer'>
                <Avatar className='size-20 border-2 border-background shadow-sm ring-2 ring-border transition-all group-hover:ring-[#e15200]'>
                  {formImageUrl ? (
                    <AvatarImage src={formImageUrl} alt={formName || 'صورة'} className='object-cover' />
                  ) : null}
                  <AvatarFallback className='bg-muted text-muted-foreground'>
                    <ImagePlus className='size-7' />
                  </AvatarFallback>
                </Avatar>
                <span className='absolute -bottom-1 -end-1 flex size-8 items-center justify-center rounded-full border-2 border-background bg-[#e15200] text-white shadow-sm transition-transform group-hover:scale-105'>
                  <Upload className='size-3.5' />
                </span>
                <input
                  type='file'
                  accept='image/*'
                  onChange={(e) => void handleUploadPhoto(e)}
                  disabled={uploadingImage}
                  className='hidden'
                />
              </label>

              <div className='flex items-center gap-2 text-xs'>
                <span className='font-bold text-foreground'>
                  {uploadingImage ? 'جاري رفع الصورة...' : 'اضغط على الصورة لرفع ملف أو الصق الرابط'}
                </span>
                {formImageUrl && (
                  <button
                    type='button'
                    onClick={() => setFormImageUrl('')}
                    className='cursor-pointer font-bold text-destructive hover:underline'
                  >
                    إزالة
                  </button>
                )}
              </div>

              <Input
                type='text'
                dir='ltr'
                value={formImageUrl}
                onChange={(e) => setFormImageUrl(e.target.value)}
                placeholder='/uploads/identifiers/... أو https://...'
                className='h-10 w-full rounded-xl bg-background px-3 font-mono text-base md:text-xs'
              />
            </div>

            {/* Status Toggle */}
            <div className='flex items-center justify-between rounded-xl border border-border bg-muted/35 px-3.5 py-2.5'>
              <span className='text-xs font-bold text-foreground'>حالة الحساب</span>
              <div className='flex items-center gap-1.5'>
                <button
                  type='button'
                  onClick={() => setFormBlocked(false)}
                  className={cn(
                    'h-8 cursor-pointer rounded-lg px-3 text-xs font-bold',
                    !formBlocked
                      ? 'bg-emerald-600 text-white'
                      : 'bg-background text-muted-foreground'
                  )}
                >
                  متاح
                </button>
                <button
                  type='button'
                  onClick={() => setFormBlocked(true)}
                  className={cn(
                    'h-8 cursor-pointer rounded-lg px-3 text-xs font-bold',
                    formBlocked ? 'bg-red-600 text-white' : 'bg-background text-muted-foreground'
                  )}
                >
                  محظور
                </button>
              </div>
            </div>

            <div className='flex items-center justify-end gap-2 pt-1'>
              <Button
                type='button'
                variant='outline'
                onClick={() => setEditorOpen(false)}
                className='h-11 rounded-xl px-4 font-bold'
              >
                إلغاء
              </Button>
              <LoadingButton
                type='submit'
                loading={saving}
                loadingLabel='جاري الحفظ...'
                className='h-11 rounded-xl bg-gradient-to-l from-[#e15200] to-[#ff8d4c] px-5 font-extrabold text-white'
              >
                {editingItem ? 'حفظ التعديلات' : 'إضافة المعرّف'}
              </LoadingButton>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      {/* Clean Searchable Link Delegate Side Sheet (Slides from Left) */}
      <Sheet
        open={Boolean(linkTarget)}
        onOpenChange={(open) => {
          if (!open) setLinkTarget(null);
        }}
      >
        <SheetContent
          side='left'
          showCloseButton={false}
          className='flex h-full flex-col gap-3 p-5 sm:max-w-md'
        >
          <SheetHeader className='p-0'>
            <SheetTitle className='text-base font-extrabold'>
              ربط المعرّف «{linkTarget?.name_ar || linkTarget?.name}» بمندوب
            </SheetTitle>
          </SheetHeader>

          <div className='relative'>
            <Search className='pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-muted-foreground start-3' />
            <Input
              type='text'
              value={delegateSearch}
              onChange={(e) => setDelegateSearch(e.target.value)}
              placeholder='ابحث باسم المندوب أو رقم المفتاح...'
              className='h-11 rounded-xl ps-9 text-base md:text-sm'
              autoFocus
            />
          </div>

          <div className='flex flex-1 flex-col gap-1.5 overflow-y-auto overscroll-contain'>
            {driversList.slice(0, 60).map((emp) => {
              const isCurrent = linkTarget?.employee_id === emp.id;
              return (
                <button
                  key={emp.id}
                  type='button'
                  disabled={Boolean(linkingId)}
                  onClick={() => linkTarget && void handleLinkDelegate(linkTarget, emp)}
                  className={cn(
                    'flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2 text-start transition-colors',
                    isCurrent
                      ? 'border-[#e15200] bg-[#e15200]/10'
                      : 'border-border/70 bg-card hover:bg-muted/50'
                  )}
                >
                  <div className='flex min-w-0 items-center gap-2.5'>
                    <Avatar className='size-9 shrink-0'>
                      {emp.personal_image ? (
                        <AvatarImage src={emp.personal_image} alt={emp.name} />
                      ) : null}
                      <AvatarFallback className='text-xs font-bold'>
                        {emp.name.slice(0, 2)}
                      </AvatarFallback>
                    </Avatar>
                    <div className='min-w-0'>
                      <p className='truncate text-sm font-bold text-foreground'>{emp.name}</p>
                      {emp.key_number && (
                        <p className='inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground'>
                          <KeyRound className='size-3' />#{emp.key_number}
                        </p>
                      )}
                    </div>
                  </div>
                  {isCurrent && <Check className='size-4 shrink-0 text-[#e15200]' />}
                </button>
              );
            })}
          </div>

          <div className='flex justify-end'>
            <Button
              type='button'
              variant='outline'
              onClick={() => setLinkTarget(null)}
              className='h-10 rounded-xl px-4 font-bold'
            >
              إلغاء
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </PageContainer>
  );
}
