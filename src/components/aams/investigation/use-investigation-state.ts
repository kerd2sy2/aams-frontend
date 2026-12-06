'use client';

import { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { employeeApi, investigationApi } from '@/lib/aams/services';
import { isAbscondedOrResigned } from '@/lib/aams/employee-status';
import { getAdminUser } from '@/lib/aams/auth';
import type { Employee, InvestigationResponse } from '@/types/aams';
import { TEMPLATE_LABELS, printInvestigationDocument } from './investigation-helpers';

export function useInvestigationState(investigationType: string, viewId?: string) {
  const currentAdmin = useMemo(() => getAdminUser(), []);
  const queryClient = useQueryClient();

  const [step, setStep] = useState(0);
  const [viewMode, setViewMode] = useState<'new' | 'list'>('list');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [printTarget, setPrintTarget] = useState<InvestigationResponse | null>(null);
  const [viewTarget, setViewTarget] = useState<InvestigationResponse | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [selectedType, setSelectedType] = useState(investigationType);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [isBulkMode, setIsBulkMode] = useState(false);
  const [selectedEmployees, setSelectedEmployees] = useState<Employee[]>([]);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [employeeName, setEmployeeName] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [listSearch, setListSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const [questions, setQuestions] = useState<string[]>(['']);
  const [answers, setAnswers] = useState<string[]>(['']);
  const [isGuilty, setIsGuilty] = useState<boolean | null>(null);
  const [reportText, setReportText] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [viewingImage, setViewingImage] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [items, setItems] = useState<string[]>(['']);
  const [notes, setNotes] = useState('');
  const [deductionMonth, setDeductionMonth] = useState('');

  const typeLabel = TEMPLATE_LABELS[investigationType] || 'تقرير';

  const resetTypeState = () => {
    setQuestions(['']);
    setAnswers(['']);
    setIsGuilty(null);
    setReportText('');
    setImages([]);
    setAmount('');
    setStartDate('');
    setEndDate('');
    setItems(['']);
    setNotes('');
    setDeductionMonth('');
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) {
        toast.error('يرجى اختيار ملفات صور فقط');
        return;
      }
      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        const result = loadEvent.target?.result as string;
        if (result) {
          setImages((prev) => [...prev, result]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const { data: searchResults, isFetching: searching } = useQuery({
    queryKey: ['employee-search', employeeSearch],
    queryFn: async () =>
      (await employeeApi.search(employeeSearch)).filter((e) => !isAbscondedOrResigned(e)),
    enabled: employeeSearch.length >= 2 && (!selectedEmployee || isBulkMode),
    staleTime: 10000
  });

  const { data: investigations, isLoading: loadingList } = useQuery({
    queryKey: ['investigations'],
    queryFn: () => investigationApi.getAll(),
    enabled: viewMode === 'list' || !!printTarget || !!viewId,
    staleTime: 5000,
    refetchInterval: 8000,
    refetchOnWindowFocus: true
  });

  useEffect(() => {
    if (viewId && investigations) {
      const found = investigations.find((inv) => inv.id === viewId);
      if (found) {
        setViewTarget(found);
        setEditingId(found.id);
        setSelectedType(found.type);
        setEmployeeName(found.employee_name || '');
        setNationalId(found.national_id || '');
        setSelectedEmployee({
          id: found.employee_id,
          name: found.employee_name,
          national_id: found.national_id
        } as any);
        setQuestions(found.questions && found.questions.length > 0 ? found.questions : ['']);
        setAnswers(found.answers && found.answers.length > 0 ? found.answers : ['']);
        setIsGuilty(found.is_guilty ?? null);
        setReportText(found.report_text || '');
        setImages(found.images && found.images.length > 0 ? found.images : []);
        setAmount(found.amount != null ? String(found.amount) : '');
        setStartDate(found.start_date ? found.start_date.split('T')[0] : '');
        setEndDate(found.end_date ? found.end_date.split('T')[0] : '');
        setItems(found.items && found.items.length > 0 ? found.items : ['']);
        setNotes(found.notes || '');
        setDeductionMonth(found.deduction_month || '');
      }
    }
  }, [viewId, investigations]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('photos') === '1') {
        const targetImgs = viewTarget?.images || images;
        if (targetImgs && targetImgs.length > 0) {
          setViewingImage(targetImgs[0]);
        }
      }
    }
  }, [viewTarget, images]);

  const mutation = useMutation({
    mutationFn: async () => {
      const baseData: any = {
        type: selectedType,
        images: images.filter(Boolean),
        notes
      };

      if (selectedType === 'investigation') {
        baseData.is_guilty = isGuilty!;
        baseData.questions = questions.filter((q) => q.trim() !== '');
        baseData.answers = answers.filter((a) => a.trim() !== '');
      } else if (selectedType === 'supervisor_report' || selectedType === 'absence') {
        baseData.report_text = reportText;
        if (selectedType === 'absence') {
          baseData.start_date = startDate;
          baseData.end_date = endDate;
        }
      } else if (selectedType === 'advance' || selectedType === 'internet_advance') {
        baseData.amount = amount ? parseFloat(amount) : null;
        if (selectedType === 'internet_advance') {
          baseData.deduction_month = deductionMonth;
        }
      } else if (selectedType === 'custody') {
        baseData.items = items.filter((i) => i.trim() !== '');
      }

      if (editingId) {
        return investigationApi.update(editingId, {
          ...baseData,
          employee_id: selectedEmployee?.id || (viewTarget ? viewTarget.employee_id : undefined),
          employee_name:
            employeeName ||
            selectedEmployee?.name ||
            (viewTarget ? viewTarget.employee_name : undefined),
          national_id:
            nationalId ||
            selectedEmployee?.national_id ||
            (viewTarget ? viewTarget.national_id : undefined),
          supervisor_name:
            currentAdmin?.name || (viewTarget ? viewTarget.supervisor_name : undefined)
        });
      }

      if (isBulkMode && selectedEmployees.length > 0) {
        const serializedEmployees = selectedEmployees.map((emp) =>
          JSON.stringify({ id: emp.id, name: emp.name, national_id: emp.national_id })
        );
        const allNames = selectedEmployees.map((emp) => emp.name).join(' ، ');

        return investigationApi.create({
          ...baseData,
          employee_id: selectedEmployees[0].id,
          employee_name: allNames,
          supervisor_name: currentAdmin?.name || undefined,
          items: selectedType === 'custody' ? baseData.items : serializedEmployees,
          notes: notes ? notes : `تقرير مجمع يشمل (${selectedEmployees.length}) موظفين: ${allNames}`
        });
      }

      return investigationApi.create({
        ...baseData,
        employee_id: selectedEmployee?.id,
        employee_name: employeeName || selectedEmployee?.name,
        national_id: nationalId || selectedEmployee?.national_id,
        supervisor_name: currentAdmin?.name || undefined
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['investigations'] });
      const count = isBulkMode && selectedEmployees.length > 0 ? selectedEmployees.length : 1;
      if (count > 1) {
        toast.success(`تم حفظ التقرير المجمع بنجاح لـ (${count}) موظفين في تقرير واحد`);
      } else {
        toast.success(editingId ? 'تم تحديث التقرير بنجاح' : `تم حفظ ${typeLabel} بنجاح`);
      }
      setIsDrawerOpen(false);
      resetTypeState();
      setEmployeeSearch('');
      setSelectedEmployee(null);
      setSelectedEmployees([]);
      setIsBulkMode(false);
      setEmployeeName('');
      setNationalId('');
      setEditingId(null);
      setSaving(false);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.error || 'فشل في حفظ التقرير');
      setSaving(false);
    }
  });

  const startEditing = (inv: InvestigationResponse) => {
    setEditingId(inv.id);
    setIsBulkMode(false);
    setSelectedEmployees([]);
    setSelectedType(inv.type);
    setEmployeeName(inv.employee_name || '');
    setNationalId(inv.national_id || '');
    setSelectedEmployee({
      id: inv.employee_id,
      name: inv.employee_name,
      national_id: inv.national_id
    } as any);
    setQuestions(inv.questions && inv.questions.length > 0 ? inv.questions : ['']);
    setAnswers(inv.answers && inv.answers.length > 0 ? inv.answers : ['']);
    setIsGuilty(inv.is_guilty ?? null);
    setReportText(inv.report_text || '');
    setImages(inv.images && inv.images.length > 0 ? inv.images : []);
    setAmount(inv.amount != null ? String(inv.amount) : '');
    setStartDate(inv.start_date ? inv.start_date.split('T')[0] : '');
    setEndDate(inv.end_date ? inv.end_date.split('T')[0] : '');
    setItems(inv.items && inv.items.length > 0 ? inv.items : ['']);
    setNotes(inv.notes || '');
    setDeductionMonth(inv.deduction_month || '');
    setIsDrawerOpen(true);
  };

  const handleSelectEmployee = (emp: Employee) => {
    setSelectedEmployee(emp);
    setEmployeeName(emp.name);
    setNationalId(emp.national_id);
    setEmployeeSearch('');
  };

  const toggleEmployeeSelection = (emp: Employee) => {
    setSelectedEmployees((prev) =>
      prev.some((e) => e.id === emp.id) ? prev.filter((e) => e.id !== emp.id) : [...prev, emp]
    );
  };

  const removeSelectedEmployee = (id: string) => {
    setSelectedEmployees((prev) => prev.filter((e) => e.id !== id));
  };

  const selectAllFromSearchResults = () => {
    if (!searchResults || searchResults.length === 0) return;
    setSelectedEmployees((prev) => {
      const currentIds = new Set(prev.map((e) => e.id));
      const toAdd = searchResults.filter((e) => !currentIds.has(e.id));
      return [...prev, ...toAdd];
    });
  };

  const clearAllSelectedEmployees = () => setSelectedEmployees([]);

  const hasEmployee = isBulkMode
    ? selectedEmployees.length > 0
    : Boolean(selectedEmployee || employeeName.trim() !== '');

  const hasRequiredFields =
    selectedType === 'advance' || selectedType === 'internet_advance'
      ? !!amount
      : selectedType === 'investigation'
        ? isGuilty !== null
        : true;

  const canSave = hasEmployee && hasRequiredFields;

  const handleSubmit = () => {
    if (!canSave) return;
    setSaving(true);
    mutation.mutate();
  };

  const resetForm = () => {
    setStep(0);
    setEmployeeSearch('');
    setSelectedEmployee(null);
    setSelectedEmployees([]);
    setIsBulkMode(false);
    setEmployeeName('');
    setNationalId('');
    resetTypeState();
    setSaving(false);
    setEditingId(null);
    setSelectedType(investigationType);
  };

  const handlePrint = (inv: InvestigationResponse) => {
    printInvestigationDocument(inv, selectedType);
  };

  const addQA = () => {
    setQuestions([...questions, '']);
    setAnswers([...answers, '']);
  };
  const removeQA = (i: number) => {
    if (questions.length <= 1) return;
    setQuestions(questions.filter((_, idx) => idx !== i));
    setAnswers(answers.filter((_, idx) => idx !== i));
  };
  const updateQ = (i: number, v: string) => {
    const q = [...questions];
    q[i] = v;
    setQuestions(q);
  };
  const updateA = (i: number, v: string) => {
    const a = [...answers];
    a[i] = v;
    setAnswers(a);
  };

  const addItem = () => setItems([...items, '']);
  const removeItem = (i: number) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, idx) => idx !== i));
  };
  const updateItem = (i: number, v: string) => {
    const it = [...items];
    it[i] = v;
    setItems(it);
  };

  return {
    step,
    setStep,
    viewMode,
    setViewMode,
    isDrawerOpen,
    setIsDrawerOpen,
    printTarget,
    setPrintTarget,
    viewTarget,
    setViewTarget,
    previewMode,
    setPreviewMode,
    selectedType,
    setSelectedType,
    editingId,
    setEditingId,
    isBulkMode,
    setIsBulkMode,
    selectedEmployees,
    setSelectedEmployees,
    employeeSearch,
    setEmployeeSearch,
    selectedEmployee,
    setSelectedEmployee,
    employeeName,
    setEmployeeName,
    nationalId,
    setNationalId,
    listSearch,
    setListSearch,
    saving,
    questions,
    answers,
    isGuilty,
    setIsGuilty,
    reportText,
    setReportText,
    images,
    viewingImage,
    setViewingImage,
    amount,
    setAmount,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    items,
    notes,
    setNotes,
    deductionMonth,
    setDeductionMonth,
    typeLabel,
    searchResults,
    searching,
    investigations,
    loadingList,
    canSave,
    handleImageUpload,
    removeImage,
    startEditing,
    handleSelectEmployee,
    toggleEmployeeSelection,
    removeSelectedEmployee,
    selectAllFromSearchResults,
    clearAllSelectedEmployees,
    handleSubmit,
    resetForm,
    handlePrint,
    addQA,
    removeQA,
    updateQ,
    updateA,
    addItem,
    removeItem,
    updateItem
  };
}

export type InvestigationState = ReturnType<typeof useInvestigationState>;
