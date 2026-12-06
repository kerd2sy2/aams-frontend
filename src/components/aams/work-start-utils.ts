import { toEnglishDigits } from '@/lib/aams/plate-utils';
import type { OilChangeCheck, Vehicle } from '@/types/aams';

export function getApiErrorMessage(err: unknown, fallback: string): string {
  const e = err as {
    response?: { data?: { error?: string; message?: string }; status?: number };
    message?: string;
  };
  return (
    e.response?.data?.error ||
    e.response?.data?.message ||
    (e.response?.status ? `خطأ في الخادم (${e.response.status})` : '') ||
    (err instanceof Error ? err.message : '') ||
    fallback
  );
}

export function normalizePlate(s: string): string {
  if (!s) return '';
  return toEnglishDigits(s)
    .replace(/[\s\-_/\\,.]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase();
}

export function findMatchingVehicle(
  vehicles: Vehicle[] | undefined,
  input: string
): Vehicle | undefined {
  if (!vehicles || !input.trim()) return undefined;
  const raw = toEnglishDigits(input.trim());
  const digits = raw.replace(/\D/g, '');
  const norm = normalizePlate(raw);

  let found = vehicles.find(
    (v) =>
      toEnglishDigits(v.plate_number) === raw ||
      (v.key_number && toEnglishDigits(String(v.key_number).trim()) === raw)
  );
  if (found) return found;

  found = vehicles.find((v) => normalizePlate(v.plate_number) === norm);
  if (found) return found;

  if (digits && digits.length >= 3) {
    found = vehicles.find((v) => {
      const vDigits = toEnglishDigits(v.plate_number).replace(/\D/g, '');
      return vDigits === digits || (v.key_number && String(v.key_number).trim() === digits);
    });
    if (found) return found;

    found = vehicles.find((v) =>
      toEnglishDigits(v.plate_number).replace(/\D/g, '').includes(digits)
    );
    if (found) return found;
  }

  if (norm.length >= 2) {
    found = vehicles.find((v) => normalizePlate(v.plate_number).includes(norm));
    if (found) return found;
  }

  return undefined;
}

export function getDefaultOilInterval(vehicleType?: string): number {
  const normalized = String(vehicleType || '')
    .trim()
    .toLowerCase();
  return normalized === 'car' || normalized === 'سيارة' ? 10000 : 1000;
}

export function buildVehicleOilCheck(vehicle: Vehicle): OilChangeCheck {
  const vType = vehicle.vehicle_type || vehicle.type || 'motorcycle';
  const interval = vehicle.oil_interval_km || getDefaultOilInterval(vType);
  const needsOil = typeof vehicle.needs_oil_change === 'boolean' ? vehicle.needs_oil_change : false;

  const remaining =
    typeof vehicle.remaining_oil_km === 'number'
      ? vehicle.remaining_oil_km
      : needsOil
        ? 0
        : interval;

  const drivenSinceOil =
    vehicle.last_oil_change_km > 0 && vehicle.current_km >= vehicle.last_oil_change_km
      ? vehicle.current_km - vehicle.last_oil_change_km
      : Math.max(0, interval - remaining);

  return {
    needs_oil_change: needsOil,
    total_distance: vehicle.total_distance || vehicle.current_km || 0,
    distance_since_oil: drivenSinceOil,
    oil_change_interval: interval,
    vehicle_type: vType,
    remaining_distance: remaining,
    interval,
    percentage: Math.min(100, Math.round(((interval - remaining) / interval) * 100)),
    current_distance: vehicle.current_km,
    last_oil_change_distance: vehicle.last_oil_change_km || 0,
    has_active_maintenance_req: false,
    last_oil_change_date: ''
  };
}
