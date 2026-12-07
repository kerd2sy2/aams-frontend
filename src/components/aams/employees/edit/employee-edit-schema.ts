import * as z from 'zod';
import { resolveUploadUrl } from '@/lib/aams/upload-url';

export const employeeSchema = z.object({
  name: z.string().min(3, 'اسم الموظف يجب أن لا يقل عن 3 أحرف'),
  national_id: z.string().min(8, 'يرجى إدخال رقم هوية صحيح'),
  employee_number: z.string().optional(),
  key_number: z.string().optional(),
  motorcycle_number: z.string().optional(),
  application_id: z.string().optional()
});

export type EmployeeFormValues = z.infer<typeof employeeSchema>;
export type WorkStatusValue = 'ACTIVE' | 'SICK_LEAVE' | 'DOC_ISSUE' | 'ABSCONDED_RESIGNED';
export type EditTab = 'basic' | 'operations' | 'documents';

export const JOB_ROLE_OPTIONS = [
  { value: 'DRIVER', label: 'مندوب توصيل (سائق)' },
  { value: 'SUPERVISOR', label: 'مشرف وردية / ميداني' },
  { value: 'MECHANIC', label: 'ميكانيكي' },
  { value: 'CLEANER', label: 'كلينر (عامل نظافة)' },
  { value: 'ACCOUNTANT', label: 'حسابات / إدارة مالية' },
  { value: 'OWNER', label: 'مالك المؤسسة' }
] as const;

export const SHIFT_OPTIONS = [
  { value: 'morning', label: 'صباحي (6 ص – 6 م)' },
  { value: 'evening', label: 'مسائي (12 ظ – 12 ص)' },
  { value: 'flexible', label: 'مرن (كيتا)' }
] as const;

export const APP_TYPE_OPTIONS = [
  { value: 'ninja', label: 'نينجا (Ninja)' },
  { value: 'keeta', label: 'كيتا (Keeta)' },
  { value: 'toyou', label: 'تويو (ToYou)' },
  { value: 'hungerstation', label: 'هنقرستيشن (HungerStation)' },
  { value: 'jahez', label: 'جاهز (Jahez)' },
  { value: 'mrsool', label: 'مرسول (Mrsool)' },
  { value: 'shgardi', label: 'شقردي (Shgardi)' },
  { value: 'other', label: 'أخرى / عام' }
] as const;

export const WORK_STATUS_OPTIONS: Array<{
  value: WorkStatusValue;
  label: string;
  dot: string;
}> = [
  { value: 'ACTIVE', label: 'نشط', dot: 'bg-emerald-500' },
  { value: 'SICK_LEAVE', label: 'مريض / حادث', dot: 'bg-amber-500' },
  { value: 'DOC_ISSUE', label: 'مشكلة أوراق', dot: 'bg-rose-500' },
  { value: 'ABSCONDED_RESIGNED', label: 'هروب / استقالة', dot: 'bg-slate-400' }
];

export const resolvePreviewUrl = (rawUrl?: string, useDirectBackend = false) =>
  resolveUploadUrl(rawUrl, useDirectBackend, false);
