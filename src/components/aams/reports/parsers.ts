import * as XLSX from 'xlsx';
import type { buildCaptainLookup } from '@/lib/aams/captain-lookup';
import type { KeetaRow, NinjaOrderRecord } from './types';

export function parseNinjaCsv(text: string): {
  records: NinjaOrderRecord[];
  detectedDate: string;
} {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length <= 1) return { records: [], detectedDate: '' };

  const parsedOrders: NinjaOrderRecord[] = [];
  let detectedDate = '';

  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(',');
    if (parts.length < 7) continue;

    const orderId = parts[0]?.trim();
    const backendId = parts[1]?.trim();
    const captainId = parts[2]?.trim();
    const captainName = parts[3]?.trim();
    const platform = parts[4]?.trim() || 'Ninja Restaurant';
    const status = parts[5]?.trim()?.toUpperCase() || 'UNKNOWN';
    const timeMin = parseFloat(parts[6]) || 0;
    const payMethod = parts[7]?.trim() || 'PREPAID';
    const pickupKm = parseFloat(parts[16]) || 0;
    const deliveryKm = parseFloat(parts[17]) || 0;
    const createdAt = parts[20]?.trim() || '';

    if (!detectedDate && createdAt) {
      detectedDate = createdAt.split(' ')[0] || '';
    }

    parsedOrders.push({
      id: `${orderId}-${i}`,
      orderId: backendId || orderId,
      captainId,
      captainName,
      platform,
      status,
      totalTimeMinutes: timeMin,
      paymentMethod: payMethod,
      pickupDistanceKm: pickupKm,
      deliveryDistanceKm: deliveryKm,
      totalDistanceKm: +(pickupKm + deliveryKm).toFixed(2),
      createdAt
    });
  }

  return { records: parsedOrders, detectedDate };
}

export function parseKeetaExcel(
  buffer: ArrayBuffer,
  captainLookup: ReturnType<typeof buildCaptainLookup>
): { records: KeetaRow[]; detectedDate: string } {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];

  if (sheet && !sheet['!ref']?.includes(':AB')) {
    sheet['!ref'] = 'A1:AB100';
  }

  const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet);
  if (!rows || rows.length === 0) return { records: [], detectedDate: '' };

  const parsedRows: KeetaRow[] = [];
  let detectedDate = '';

  rows.forEach((r) => {
    const rawId = String(r['معرّف السائق'] || '').trim();
    if (!rawId || rawId === 'undefined') return;

    let dateVal = String(r['التاريخ'] || '').trim();
    if (dateVal.length === 8 && !dateVal.includes('-')) {
      dateVal = `${dateVal.slice(0, 4)}-${dateVal.slice(4, 6)}-${dateVal.slice(6, 8)}`;
    }
    if (dateVal && !detectedDate) {
      detectedDate = dateVal;
    }

    const name1 = String(r['اسم السائق'] || '').trim();
    const name2 = String(r['اسم السائق_1'] || '').trim();
    const combinedNameEn = `${name1} ${name2}`.trim();

    const info = captainLookup(rawId, combinedNameEn);

    const accepted = Number(r[' أحجام المهام_المهام المقبولة'] || 0);
    const delivered = Number(r[' أحجام المهام_المهام التي تم تسليمها'] || 0);
    const rejected = Number(r[' أحجام المهام_ المهام المرفوضة'] || 0);
    const delayed = Number(r['تجربة التوصيل_مهام الطلبات المتأخرة'] || 0);
    const veryDelayed = Number(r['تجربة التوصيل_مهام الطلبات المتأخرة جدًا'] || 0);
    const punctualityRaw = r['تجربة التوصيل_نسبة الطلبات التي تم تسليمها في الوقت المحدد (D)'];
    const punctuality =
      punctualityRaw !== undefined && punctualityRaw !== '' && punctualityRaw !== null
        ? Number(punctualityRaw)
        : null;
    const avgDeliveryRaw = r['تجربة التوصيل_متوسط مدة التوصيل لكل طلب مكتمل'];
    const avgDelivery =
      avgDeliveryRaw !== undefined && avgDeliveryRaw !== '' && avgDeliveryRaw !== null
        ? Number(avgDeliveryRaw)
        : null;

    parsedRows.push({
      date: dateVal,
      driverId: rawId,
      driverNameEn: info.captainNameEn || combinedNameEn,
      driverNameAr: info.captainNameAr,
      vehicleType: String(r['نوع المركبة'] || 'دراجة'),
      onlineDurationStr: String(r['فترة الوردية_وقت اتصال السائقين عبر تطبيق السائق.'] || '-'),
      peakHoursStr: String(r['فترة الوردية_ساعات الاتصال في وقت الذروة'] || '-'),
      acceptedTasks: accepted,
      deliveredTasks: delivered,
      rejectedTasks: rejected,
      punctualityRate: punctuality,
      avgDeliveryDurationMinutes: avgDelivery,
      delayedTasks: delayed,
      veryDelayedTasks: veryDelayed,
      avatar: info.avatar,
      mobile: info.mobile,
      employeeName: info.employeeName
    });
  });

  return { records: parsedRows, detectedDate };
}

export function exportKeetaSummaryExcel(data: KeetaRow[], reportDate: string) {
  if (data.length === 0) return;
  const ws = XLSX.utils.json_to_sheet(
    data.map((d) => ({
      'معرّف السائق': d.driverId || '',
      'الاسم بالعربي': d.driverNameAr || '',
      'الاسم بالإنجليزي': d.driverNameEn || '',
      'رقم الجوال': d.mobile || '',
      'نوع المركبة': d.vehicleType || '',
      'ساعات الاتصال': d.onlineDurationStr || '',
      'ساعات الذروة': d.peakHoursStr || '',
      'المهام المقبولة': Number(d.acceptedTasks) || 0,
      'المهام المسلمة': Number(d.deliveredTasks) || 0,
      'المهام المرفوضة': Number(d.rejectedTasks) || 0,
      'المهام المتأخرة': Number(d.delayedTasks) || 0,
      'نسبة التسليم بالوقت المحدد %':
        d.punctualityRate !== null && d.punctualityRate !== undefined
          ? `${(Number(d.punctualityRate) * 100).toFixed(1)}%`
          : '-',
      'متوسط وقت التوصيل (دقيقة)':
        d.avgDeliveryDurationMinutes !== null && d.avgDeliveryDurationMinutes !== undefined
          ? Number(d.avgDeliveryDurationMinutes).toFixed(1)
          : '-'
    }))
  );
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'تقرير كيتا اليومي');
  XLSX.writeFile(wb, `Keeta_Report_${reportDate || 'export'}.xlsx`);
}
