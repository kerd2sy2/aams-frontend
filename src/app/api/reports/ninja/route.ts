import { NextRequest, NextResponse } from 'next/server';
import { verifyReportsApiCaller } from '@/lib/aams/server-auth';
import { z } from 'zod';
import fs from 'fs';
import path from 'path';

export interface NinjaStoredOrder {
  id: string;
  orderId: string;
  captainId: string;
  captainName: string;
  platform: string;
  status: string;
  totalTimeMinutes: number;
  paymentMethod: string;
  pickupDistanceKm: number;
  deliveryDistanceKm: number;
  totalDistanceKm: number;
  createdAt: string;
  reportDate: string;
}

export interface NinjaReportBatch {
  id: string;
  fileName: string;
  reportDate: string; // YYYY-MM-DD
  uploadedAt: string;
  totalOrders: number;
  deliveredOrders: number;
  canceledOrders: number;
  totalCaptains: number;
  orders: NinjaStoredOrder[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'ninja_reports_db.json');
const MAX_BODY_BYTES = 5 * 1024 * 1024; // 5MB
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const finiteNumber = z.coerce
  .number()
  .refine((n) => Number.isFinite(n), 'Invalid number')
  .default(0);

const ninjaOrderSchema = z.object({
  id: z.string().max(128).optional().default(''),
  orderId: z.string().max(128).optional().default(''),
  captainId: z.string().max(128).optional().default(''),
  captainName: z.string().max(256).optional().default(''),
  platform: z.string().max(64).optional().default(''),
  status: z.string().max(64).optional().default(''),
  totalTimeMinutes: finiteNumber,
  paymentMethod: z.string().max(64).optional().default(''),
  pickupDistanceKm: finiteNumber,
  deliveryDistanceKm: finiteNumber,
  totalDistanceKm: finiteNumber,
  createdAt: z.string().max(64).optional().default(''),
  reportDate: z.string().max(32).optional().default('')
});

const ninjaPostSchema = z.object({
  fileName: z.string().trim().max(255).optional(),
  reportDate: z.string().trim().regex(DATE_RE).optional(),
  orders: z.array(ninjaOrderSchema).min(1).max(50_000)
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

function ensureDbFile(): NinjaReportBatch[] {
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
    console.error('Error reading ninja reports DB:', err);
    return [];
  }
}

function saveDb(batches: NinjaReportBatch[]) {
  atomicWriteJson(DB_FILE, batches);
}

// GET: list batches, or get orders filtered by date
export async function GET(request: NextRequest) {
  const auth = await verifyReportsApiCaller(request, false);
  if (!auth.ok) {
    return NextResponse.json({ error: 'غير مصرح بالوصول' }, { status: auth.status });
  }
  const { searchParams } = request.nextUrl;
  const date = searchParams.get('date'); // optional filter by YYYY-MM-DD

  const batches = ensureDbFile();

  // If a specific date is requested, return aggregated orders for that date
  if (date) {
    const matchingBatches = batches.filter((b) => b.reportDate === date);
    const ordersMap = new Map<string, NinjaStoredOrder>();
    matchingBatches.forEach((b) => {
      b.orders.forEach((ord) => ordersMap.set(ord.orderId || ord.id, ord));
    });
    const orders = Array.from(ordersMap.values());
    const availableDates = Array.from(new Set(batches.map((b) => b.reportDate)))
      .filter(Boolean)
      .sort()
      .reverse();

    return NextResponse.json({
      date,
      totalOrders: orders.length,
      orders,
      batches: matchingBatches.map((b) => ({
        id: b.id,
        fileName: b.fileName,
        reportDate: b.reportDate,
        uploadedAt: b.uploadedAt,
        totalOrders: b.totalOrders,
        deliveredOrders: b.deliveredOrders
      })),
      availableDates
    });
  }

  // Otherwise, return all available batches and summary
  const availableDates = Array.from(new Set(batches.map((b) => b.reportDate)))
    .filter(Boolean)
    .sort()
    .reverse();
  const summaryBatches = batches.map((b) => ({
    id: b.id,
    fileName: b.fileName,
    reportDate: b.reportDate,
    uploadedAt: b.uploadedAt,
    totalOrders: b.totalOrders,
    deliveredOrders: b.deliveredOrders,
    canceledOrders: b.canceledOrders,
    totalCaptains: b.totalCaptains
  }));

  // If there are batches and no date requested, include latest batch orders
  let latestOrders: NinjaStoredOrder[] = [];
  let latestDate = availableDates[0] || '';
  if (latestDate) {
    const matchingBatches = batches.filter((b) => b.reportDate === latestDate);
    const ordersMap = new Map<string, NinjaStoredOrder>();
    matchingBatches.forEach((b) => {
      b.orders.forEach((ord) => ordersMap.set(ord.orderId || ord.id, ord));
    });
    latestOrders = Array.from(ordersMap.values());
  }

  return NextResponse.json({
    latestDate,
    availableDates,
    batches: summaryBatches,
    orders: latestOrders
  });
}

// POST: Save a new parsed Ninja report batch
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

    const parsed = ninjaPostSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: 'صيغة بيانات التقرير غير صالحة' }, { status: 400 });
    }

    const { fileName, reportDate, orders } = parsed.data;
    const batches = ensureDbFile();
    const candidateDate = orders[0]?.createdAt ? orders[0].createdAt.split(' ')[0] : '';
    const dateStr =
      reportDate ||
      (DATE_RE.test(candidateDate) ? candidateDate : new Date().toISOString().split('T')[0]);

    const deliveredOrders = orders.filter((o) => o.status === 'DELIVERED').length;
    const canceledOrders = orders.filter((o) => o.status === 'CANCELED').length;
    const captainIds = new Set(orders.map((o) => o.captainId));

    const newBatch: NinjaReportBatch = {
      id: `ninja_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      fileName: fileName || `Ninja_${dateStr}.csv`,
      reportDate: dateStr,
      uploadedAt: new Date().toISOString(),
      totalOrders: orders.length,
      deliveredOrders,
      canceledOrders,
      totalCaptains: captainIds.size,
      orders: orders.map((o) => ({
        ...o,
        reportDate: dateStr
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
      message: `تم حفظ تقرير نينجا ليوم ${dateStr} في قاعدة البيانات بنجاح (${orders.length} طلب)`,
      batchId: newBatch.id,
      reportDate: dateStr,
      totalOrders: newBatch.totalOrders,
      deliveredOrders: newBatch.deliveredOrders
    });
  } catch (err: unknown) {
    console.error('Failed to save ninja report batch:', err);
    return NextResponse.json({ error: 'فشل في حفظ التقرير في قاعدة البيانات' }, { status: 500 });
  }
}

// DELETE: Delete a batch or delete orders for a date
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
    return NextResponse.json({ success: true, message: 'تم حذف شيت التقرير بنجاح' });
  }

  if (date) {
    if (!DATE_RE.test(date)) {
      return NextResponse.json({ error: 'صيغة التاريخ غير صالحة' }, { status: 400 });
    }
    batches = batches.filter((b) => b.reportDate !== date);
    saveDb(batches);
    return NextResponse.json({ success: true, message: `تم حذف تقارير تاريخ ${date} بنجاح` });
  }

  return NextResponse.json({ error: 'مطلوب تحديد معرف الشيت أو التاريخ' }, { status: 400 });
}
