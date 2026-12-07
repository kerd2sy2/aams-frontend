import { NextRequest, NextResponse } from 'next/server';
import { verifyReportsApiCaller } from '@/lib/aams/server-auth';
import { z } from 'zod';
import fs from 'fs';
import path from 'path';

export interface KeetaStoredCaptain {
  date: string;
  driverId: string;
  driverNameEn: string;
  driverNameAr?: string;
  vehicleType: string;
  onlineDurationStr: string;
  peakHoursStr: string;
  acceptedTasks: number;
  deliveredTasks: number;
  rejectedTasks: number;
  punctualityRate: number;
  avgDeliveryDurationMinutes: number;
  delayedTasks: number;
  veryDelayedTasks: number;
  avatar?: string;
  mobile?: string;
}

export interface KeetaReportBatch {
  id: string;
  fileName: string;
  reportDate: string; // YYYY-MM-DD
  uploadedAt: string;
  totalCaptains: number;
  totalAccepted: number;
  totalDelivered: number;
  totalDelayed: number;
  records: KeetaStoredCaptain[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'keeta_reports_db.json');
const MAX_BODY_BYTES = 5 * 1024 * 1024; // 5MB
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const finiteNumber = z.coerce
  .number()
  .refine((n) => Number.isFinite(n), 'Invalid number')
  .default(0);

const keetaCaptainSchema = z.object({
  date: z.string().max(32).optional().default(''),
  driverId: z.string().trim().min(1).max(128),
  driverNameEn: z.string().max(256).optional().default(''),
  driverNameAr: z.string().max(256).optional(),
  vehicleType: z.string().max(64).optional().default(''),
  onlineDurationStr: z.string().max(64).optional().default(''),
  peakHoursStr: z.string().max(64).optional().default(''),
  acceptedTasks: finiteNumber,
  deliveredTasks: finiteNumber,
  rejectedTasks: finiteNumber,
  punctualityRate: finiteNumber,
  avgDeliveryDurationMinutes: finiteNumber,
  delayedTasks: finiteNumber,
  veryDelayedTasks: finiteNumber,
  avatar: z.string().max(2048).optional(),
  mobile: z.string().max(64).optional()
});

const keetaPostSchema = z.object({
  fileName: z.string().trim().max(255).optional(),
  reportDate: z.string().trim().regex(DATE_RE).optional(),
  records: z.array(keetaCaptainSchema).min(1).max(20_000)
});

async function readJsonWithLimit(request: NextRequest, maxBytes: number): Promise<unknown> {
  const contentLength = request.headers.get('content-length');
  if (contentLength && Number(contentLength) > maxBytes) {
    throw new Error('PAYLOAD_TOO_LARGE');
  }
  const reader = request.body?.getReader();
  if (!reader) {
    throw new Error('EMPTY_BODY');
  }
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new Error('PAYLOAD_TOO_LARGE');
      }
      chunks.push(value);
    }
  }
  const merged = Buffer.concat(chunks, total).toString('utf-8');
  return JSON.parse(merged);
}

function atomicWriteJson(filePath: string, data: unknown) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  try {
    fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmpFile, filePath);
  } catch (err) {
    try {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    } catch {
      // ignore cleanup error
    }
    throw err;
  }
}

function ensureDbFile(): KeetaReportBatch[] {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      atomicWriteJson(DB_FILE, []);
      return [];
    }
    const content = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(content || '[]');
  } catch (err) {
    console.error('Error reading keeta reports DB:', err);
    return [];
  }
}

function saveDb(batches: KeetaReportBatch[]) {
  atomicWriteJson(DB_FILE, batches);
}

// GET: list batches, or get records filtered by date
export async function GET(request: NextRequest) {
  const auth = await verifyReportsApiCaller(request, false);
  if (!auth.ok) {
    return NextResponse.json({ error: 'غير مصرح بالوصول' }, { status: auth.status });
  }
  const { searchParams } = request.nextUrl;
  const date = searchParams.get('date');

  const batches = ensureDbFile();

  if (date) {
    const matchingBatches = batches.filter((b) => b.reportDate === date);
    const recordsMap = new Map<string, KeetaStoredCaptain>();
    matchingBatches.forEach((b) => {
      b.records.forEach((rec) => recordsMap.set(rec.driverId, rec));
    });
    const records = Array.from(recordsMap.values());
    const availableDates = Array.from(new Set(batches.map((b) => b.reportDate)))
      .filter(Boolean)
      .sort()
      .reverse();

    return NextResponse.json({
      date,
      totalCaptains: records.length,
      records,
      batches: matchingBatches.map((b) => ({
        id: b.id,
        fileName: b.fileName,
        reportDate: b.reportDate,
        uploadedAt: b.uploadedAt,
        totalCaptains: b.totalCaptains,
        totalDelivered: b.totalDelivered
      })),
      availableDates
    });
  }

  const availableDates = Array.from(new Set(batches.map((b) => b.reportDate)))
    .filter(Boolean)
    .sort()
    .reverse();
  const summaryBatches = batches.map((b) => ({
    id: b.id,
    fileName: b.fileName,
    reportDate: b.reportDate,
    uploadedAt: b.uploadedAt,
    totalCaptains: b.totalCaptains,
    totalAccepted: b.totalAccepted,
    totalDelivered: b.totalDelivered,
    totalDelayed: b.totalDelayed
  }));

  let latestRecords: KeetaStoredCaptain[] = [];
  let latestDate = availableDates[0] || '';
  if (latestDate) {
    const matchingBatches = batches.filter((b) => b.reportDate === latestDate);
    const recordsMap = new Map<string, KeetaStoredCaptain>();
    matchingBatches.forEach((b) => {
      b.records.forEach((rec) => recordsMap.set(rec.driverId, rec));
    });
    latestRecords = Array.from(recordsMap.values());
  }

  return NextResponse.json({
    latestDate,
    availableDates,
    batches: summaryBatches,
    records: latestRecords
  });
}

// POST: Save new Keeta report batch
export async function POST(request: NextRequest) {
  const auth = await verifyReportsApiCaller(request, true);
  if (!auth.ok) {
    return NextResponse.json({ error: 'غير مصرح بالوصول' }, { status: auth.status });
  }
  try {
    let rawBody: unknown;
    try {
      rawBody = await readJsonWithLimit(request, MAX_BODY_BYTES);
    } catch (err) {
      if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
        return NextResponse.json(
          { error: 'حجم البيانات يتجاوز الحد المسموح (5 ميجابايت)' },
          { status: 413 }
        );
      }
      return NextResponse.json({ error: 'بيانات JSON غير صالحة' }, { status: 400 });
    }

    const parsed = keetaPostSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: 'صيغة بيانات التقرير غير صالحة' }, { status: 400 });
    }

    const { fileName, reportDate, records } = parsed.data;
    const batches = ensureDbFile();
    const fallbackRecordDate = DATE_RE.test(records[0]?.date || '') ? records[0].date : '';
    const dateStr = reportDate || fallbackRecordDate || new Date().toISOString().split('T')[0];

    const totalAccepted = records.reduce((sum, r) => sum + r.acceptedTasks, 0);
    const totalDelivered = records.reduce((sum, r) => sum + r.deliveredTasks, 0);
    const totalDelayed = records.reduce((sum, r) => sum + r.delayedTasks, 0);

    const newBatch: KeetaReportBatch = {
      id: `keeta_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      fileName: fileName || `Keeta_${dateStr}.xlsx`,
      reportDate: dateStr,
      uploadedAt: new Date().toISOString(),
      totalCaptains: records.length,
      totalAccepted,
      totalDelivered,
      totalDelayed,
      records: records.map((r) => ({
        ...r,
        date: dateStr
      }))
    };

    // Deduplicate / replace existing batch for same date + file
    const filtered = batches.filter(
      (b) => !(b.reportDate === dateStr && b.fileName === newBatch.fileName)
    );
    filtered.unshift(newBatch);
    saveDb(filtered);

    return NextResponse.json({
      success: true,
      message: `تم حفظ تقرير كيتا ليوم ${dateStr} في قاعدة البيانات بنجاح (${records.length} كابتن)`,
      batchId: newBatch.id,
      reportDate: dateStr,
      totalCaptains: newBatch.totalCaptains,
      totalDelivered: newBatch.totalDelivered
    });
  } catch (err: unknown) {
    console.error('Failed to save keeta report batch:', err);
    return NextResponse.json({ error: 'فشل في حفظ تقرير كيتا' }, { status: 500 });
  }
}

// DELETE: Delete a batch or delete records for a date
export async function DELETE(request: NextRequest) {
  const auth = await verifyReportsApiCaller(request, true);
  if (!auth.ok) {
    return NextResponse.json({ error: 'غير مصرح بالوصول' }, { status: auth.status });
  }
  const { searchParams } = request.nextUrl;
  const batchId = searchParams.get('id')?.trim();
  const date = searchParams.get('date')?.trim();

  let batches = ensureDbFile();

  if (batchId) {
    if (batchId.length > 128) {
      return NextResponse.json({ error: 'معرف الشيت غير صالح' }, { status: 400 });
    }
    batches = batches.filter((b) => b.id !== batchId);
    saveDb(batches);
    return NextResponse.json({ success: true, message: 'تم حذف شيت تقرير كيتا بنجاح' });
  }

  if (date) {
    if (!DATE_RE.test(date)) {
      return NextResponse.json({ error: 'صيغة التاريخ غير صالحة' }, { status: 400 });
    }
    batches = batches.filter((b) => b.reportDate !== date);
    saveDb(batches);
    return NextResponse.json({ success: true, message: `تم حذف تقارير كيتا لتاريخ ${date} بنجاح` });
  }

  return NextResponse.json({ error: 'مطلوب تحديد معرف الشيت أو التاريخ' }, { status: 400 });
}
