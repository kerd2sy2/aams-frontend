import { getWhatsAppURL } from '@/lib/utils';
import { escapeHtml } from '@/lib/aams/html-sanitizer';
import type { EmployeeLocation, GatheringZone } from '@/types/aams';

// Default Center: Taif, Saudi Arabia (الطائف)
export const TAIF_CENTER: [number, number] = [21.2854, 40.4222];
export const DEFAULT_ZOOM = 12;

/** Maximum age (ms) of last GPS ping to consider a driver actively online (mobile pings every 20s). */
export const LIVE_LOCATION_STALE_MS = 2 * 60 * 1000;

export interface LocationFreshness {
  hasGps: boolean;
  isLiveOnline: boolean;
  isDisconnected: boolean;
  ageMs: number;
  ageLabelAr: string;
}

export function formatElapsedAr(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '';
  const mins = Math.floor(ms / 60_000);
  if (mins < 1) return 'أقل من دقيقة';
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hrs === 0) return `${mins} د`;
  if (remMins === 0) return `${hrs} س`;
  return `${hrs} س ${remMins} د`;
}

export function getLocationFreshness(
  emp: EmployeeLocation,
  nowMs: number = Date.now()
): LocationFreshness {
  const hasGps = Boolean(emp.latitude && emp.longitude);
  if (!hasGps || !emp.last_location_at) {
    return {
      hasGps,
      isLiveOnline: false,
      isDisconnected: hasGps,
      ageMs: Number.POSITIVE_INFINITY,
      ageLabelAr: ''
    };
  }
  const lastMs = new Date(emp.last_location_at).getTime();
  if (Number.isNaN(lastMs)) {
    return {
      hasGps,
      isLiveOnline: false,
      isDisconnected: true,
      ageMs: Number.POSITIVE_INFINITY,
      ageLabelAr: ''
    };
  }
  const ageMs = Math.max(0, nowMs - lastMs);
  const isLiveOnline = ageMs <= LIVE_LOCATION_STALE_MS;
  return {
    hasGps,
    isLiveOnline,
    isDisconnected: !isLiveOnline,
    ageMs,
    ageLabelAr: formatElapsedAr(ageMs)
  };
}

/**
 * Resolves avatar URLs to the correct backend host or generates a fallback avatar.
 */
export function getSafeAvatarUrl(imagePath?: string | null, name?: string): string {
  const fallback = `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'AAMS')}&background=0284c7&color=ffffff&bold=true&size=128&rounded=true`;
  if (!imagePath || typeof imagePath !== 'string' || imagePath.trim() === '') {
    return fallback;
  }

  const clean = imagePath.trim();
  const lower = clean.toLowerCase();
  if (
    lower.startsWith('data:') ||
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    clean.startsWith('//')
  ) {
    return fallback;
  }

  if (/^https?:\/\//i.test(clean)) {
    return clean;
  }

  if (!clean.startsWith('/')) {
    if (/^[a-zA-Z0-9_\-./]+$/.test(clean) && !clean.includes('..')) {
      const normalized = `/${clean}`;
      const backendUrl =
        process.env.NEXT_PUBLIC_BACKEND_URL ||
        process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, '');
      return backendUrl
        ? `${backendUrl.replace(/\/$/, '')}${normalized}`
        : `https://api.kerd2sy.com${normalized}`;
    }
    return fallback;
  }

  const backendUrl =
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, '');

  if (backendUrl) {
    return `${backendUrl.replace(/\/$/, '')}${clean}`;
  }

  return `https://api.kerd2sy.com${clean}`;
}

export interface DelegateMarkerStyle {
  ringColor: string;
  badgeBg: string;
  badgeText: string;
  statusLabel: string;
  isSuspicious: boolean;
  isLiveOnline: boolean;
  isDisconnected: boolean;
}

export function getDelegateMarkerStyle(
  emp: EmployeeLocation,
  nowMs: number = Date.now()
): DelegateMarkerStyle {
  const isActive = emp.is_shift_active;
  const isSuspicious = Boolean(emp.is_vpn || emp.is_mock_location || emp.out_of_zone);
  const { isLiveOnline, isDisconnected } = getLocationFreshness(emp, nowMs);

  let ringColor = '#64748b';
  let badgeBg = '#f1f5f9';
  let badgeText = '#475569';
  let statusLabel = 'خارج الشفت';

  if (isActive) {
    if (isLiveOnline) {
      ringColor = '#10b981';
      badgeBg = '#ecfdf5';
      badgeText = '#059669';
      statusLabel = 'متصل الآن';
    } else {
      ringColor = '#f59e0b';
      badgeBg = '#fffbeb';
      badgeText = '#b45309';
      statusLabel = 'انقطع الاتصال';
    }
  } else if (isLiveOnline) {
    ringColor = '#0284c7';
    badgeBg = '#e0f2fe';
    badgeText = '#0369a1';
    statusLabel = 'خارج الشفت (متصل)';
  }

  if (isSuspicious) {
    ringColor = '#ef4444';
    badgeBg = '#fef2f2';
    badgeText = '#b91c1c';
    if (emp.is_vpn) statusLabel = 'VPN مشتبه به';
    else if (emp.is_mock_location) statusLabel = 'موقع وهمي';
    else if (emp.out_of_zone) statusLabel = 'خارج الطائف';
  }

  return { ringColor, badgeBg, badgeText, statusLabel, isSuspicious, isLiveOnline, isDisconnected };
}

export function buildDelegateMarkerHtml(
  emp: EmployeeLocation,
  safeAvatar: string,
  _fallbackAvatar: string,
  style: DelegateMarkerStyle
): string {
  const { ringColor, isSuspicious } = style;
  const escapedAvatar = escapeHtml(safeAvatar);
  const escapedName = escapeHtml(emp.name || '');
  const shortName = escapeHtml((emp.name || '').trim().split(/\s+/).slice(0, 2).join(' '));
  return `
          <div class="delegate-marker-container" style="position: relative; width: 96px; height: 84px; display: flex; flex-direction: column; align-items: center; filter: drop-shadow(0 4px 10px rgba(0,0,0,0.25));">
            <div style="
              width: 48px;
              height: 48px;
              border-radius: 50%;
              background: ${ringColor};
              padding: 2.5px;
              box-shadow: 0 4px 16px ${isSuspicious ? 'rgba(239, 68, 68, 0.55)' : 'rgba(0,0,0,0.32)'};
              display: flex;
              align-items: center;
              justify-content: center;
              position: relative;
              cursor: pointer;
            ">
              <div style="
                width: 100%;
                height: 100%;
                border-radius: 50%;
                overflow: hidden;
                background: #ffffff;
                display: flex;
                align-items: center;
                justify-content: center;
              ">
                <img
                  src="${escapedAvatar}"
                  alt="${escapedName}"
                  style="width: 100%; height: 100%; object-fit: cover; display: block; border-radius: 50%;"
                />
              </div>
              <span style="
                position: absolute;
                bottom: -2px;
                right: -2px;
                width: ${isSuspicious ? '18px' : '15px'};
                height: ${isSuspicious ? '18px' : '15px'};
                border-radius: 50%;
                background: ${ringColor};
                border: 2.5px solid #ffffff;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 10px;
                color: #ffffff;
                font-weight: 900;
              ">${isSuspicious ? '!' : ''}</span>
            </div>
            <div style="
              width: 0;
              height: 0;
              border-left: 7px solid transparent;
              border-right: 7px solid transparent;
              border-top: 8px solid ${ringColor};
              margin-top: -1px;
            "></div>
            <div style="
              margin-top: 2px;
              max-width: 94px;
              padding: 1px 6px;
              border-radius: 999px;
              background: rgba(15, 23, 42, 0.84);
              color: #ffffff;
              font-size: 10px;
              font-weight: 700;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
              text-align: center;
              direction: rtl;
            ">${shortName}</div>
          </div>
        `;
}

export function formatShiftOnlineDuration(startedAt?: string | null): string {
  if (!startedAt) return '';
  const startMs = new Date(startedAt).getTime();
  if (Number.isNaN(startMs)) return '';
  const diffMin = Math.max(0, Math.floor((Date.now() - startMs) / 60_000));
  if (diffMin < 1) return 'الآن';
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  if (hrs === 0) return `${mins} د`;
  if (mins === 0) return `${hrs} س`;
  return `${hrs} س ${mins} د`;
}

export function buildDelegatePopupHtml(
  emp: EmployeeLocation,
  lat: number,
  lng: number,
  safeAvatar: string,
  _fallbackAvatar: string,
  style: DelegateMarkerStyle,
  nowMs: number = Date.now()
): string {
  const { ringColor, badgeBg, badgeText, statusLabel, isSuspicious, isLiveOnline } = style;
  const freshness = getLocationFreshness(emp, nowMs);
  const phoneDisplay = emp.phone || emp.employee_number || '';
  const waUrl = phoneDisplay
    ? getWhatsAppURL(phoneDisplay, `السلام عليكم يا ${emp.name || ''}`)
    : '';
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(String(lat))},${encodeURIComponent(String(lng))}`;

  const escapedAvatar = escapeHtml(safeAvatar);
  const escapedName = escapeHtml(emp.name || '');
  const escapedStatusLabel = escapeHtml(statusLabel);
  const escapedBranchName = emp.branch_name ? escapeHtml(emp.branch_name) : '';
  const escapedPhone = escapeHtml(phoneDisplay);
  const safeTelHref = escapeHtml(phoneDisplay.replace(/[^0-9+]/g, ''));
  const escapedNationalId = escapeHtml(emp.national_id || '');
  const escapedMotorcycle = emp.motorcycle_number ? escapeHtml(emp.motorcycle_number) : '';
  const escapedGoogleMapsUrl = escapeHtml(googleMapsUrl);
  const escapedWaUrl = escapeHtml(waUrl || '');
  const escapedEmpId = escapeHtml(String(emp.id ?? ''));
  const escapedDistance = emp.distance_from_taif_km
    ? `${escapeHtml(String(emp.distance_from_taif_km))} كم`
    : 'أكثر من 45 كم';
  const onlineDuration =
    emp.is_shift_active && isLiveOnline ? formatShiftOnlineDuration(emp.shift_started_at) : '';
  const escapedOnlineDuration = onlineDuration ? escapeHtml(onlineDuration) : '';
  const escapedOfflineAgo =
    !isLiveOnline && freshness.ageLabelAr ? escapeHtml(freshness.ageLabelAr) : '';
  const escapedLastSeen = emp.last_location_at
    ? escapeHtml(
        new Date(emp.last_location_at).toLocaleTimeString('ar-SA', {
          hour: '2-digit',
          minute: '2-digit'
        })
      )
    : '';

  return `
          <div dir="rtl" style="font-family: inherit; width: 280px; padding: 4px; text-align: right;">
            <div style="display: flex; align-items: center; gap: 10px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px; margin-bottom: 8px;">
              <div style="width: 48px; height: 48px; border-radius: 50%; overflow: hidden; border: 2.5px solid ${ringColor}; flex-shrink: 0; background: #f8fafc; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                <img
                  src="${escapedAvatar}"
                  alt="${escapedName}"
                  style="width: 100%; height: 100%; object-fit: cover; display: block;"
                />
              </div>
              <div style="min-width: 0; flex: 1;">
                <h4 style="margin: 0; font-size: 14px; font-weight: 800; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                  ${escapedName}
                </h4>
                <div style="display: flex; align-items: center; gap: 6px; margin-top: 3px; flex-wrap: wrap;">
                  <span style="font-size: 11px; font-weight: 700; background: ${badgeBg}; color: ${badgeText}; padding: 1px 7px; border-radius: 6px;">
                    ${escapedStatusLabel}
                  </span>
                  ${escapedOnlineDuration ? `<span style="font-size: 10.5px; font-weight: 700; background: #ecfdf5; color: #047857; padding: 1px 6px; border-radius: 6px;">متصل منذ ${escapedOnlineDuration}</span>` : ''}
                  ${escapedOfflineAgo ? `<span style="font-size: 10.5px; font-weight: 700; background: #fffbeb; color: #b45309; padding: 1px 6px; border-radius: 6px;">آخر ظهور منذ ${escapedOfflineAgo}</span>` : ''}
                  ${escapedBranchName ? `<span style="font-size: 11px; color: #64748b;">${escapedBranchName}</span>` : ''}
                </div>
              </div>
            </div>


            <div style="font-size: 12px; color: #475569; display: flex; flex-direction: column; gap: 5px; margin-bottom: 12px;">
              ${
                phoneDisplay
                  ? `<div style="display: flex; align-items: center; justify-content: space-between;">
                      <span style="color: #64748b;">الجوال:</span>
                      <span style="font-family: monospace; font-weight: 700; color: #0f172a;" dir="ltr">${escapedPhone}</span>
                    </div>`
                  : ''
              }
              <div style="display: flex; align-items: center; justify-content: space-between;">
                <span style="color: #64748b;">الهوية:</span>
                <span style="font-family: monospace; font-weight: 600;">${escapedNationalId}</span>
              </div>
              ${
                escapedMotorcycle
                  ? `<div style="display: flex; align-items: center; justify-content: space-between;">
                      <span style="color: #64748b;">المركبة / اللوحة:</span>
                      <span style="font-weight: 800; color: #0284c7;">${escapedMotorcycle}</span>
                    </div>`
                  : ''
              }
              <div style="display: flex; align-items: center; justify-content: space-between;">
                <span style="color: #64748b;">الإحداثيات الدقيقة:</span>
                <a href="${escapedGoogleMapsUrl}" target="_blank" rel="noopener noreferrer" style="font-family: monospace; font-size: 11px; color: #0284c7; text-decoration: underline; font-weight: 700;" dir="ltr">
                  ${lat.toFixed(5)}, ${lng.toFixed(5)}
                </a>
              </div>
              ${
                isSuspicious
                  ? `
                <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 6px 8px; margin-top: 4px; display: flex; flex-direction: column; gap: 3px;">
                  <span style="font-size: 11px; font-weight: 800; color: #dc2626; display: flex; align-items: center; gap: 4px;">
                    رصد مخالفة أمنية:
                  </span>
                  ${emp.is_vpn ? `<span style="font-size: 11px; color: #b91c1c; font-weight: 600;">• المندوب يستخدم تطبيق VPN</span>` : ''}
                  ${emp.is_mock_location ? `<span style="font-size: 11px; color: #b91c1c; font-weight: 600;">• استخدام تطبيق موقع وهمي (Fake GPS)</span>` : ''}
                  ${emp.out_of_zone ? `<span style="font-size: 11px; color: #b91c1c; font-weight: 600;">• خارج نطاق الطائف (${escapedDistance})</span>` : ''}
                </div>`
                  : ''
              }
              ${
                !isLiveOnline && emp.is_shift_active
                  ? `<div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 6px 8px; margin-top: 4px; font-size: 11px; color: #b45309; font-weight: 700;">
                      انقطع تحديث الموقع${escapedOfflineAgo ? ` منذ ${escapedOfflineAgo}` : ''} — قد يكون الإنترنت أو الموقع مغلقاً
                    </div>`
                  : ''
              }
              ${
                escapedLastSeen
                  ? `<div style="display: flex; align-items: center; justify-content: space-between; font-size: 11px; color: #94a3b8; margin-top: 2px;">
                      <span>آخر تحديث:</span>
                      <span dir="ltr">${escapedLastSeen}</span>
                    </div>`
                  : ''
              }
            </div>

            <div style="display: flex; gap: 6px; padding-top: 4px; border-top: 1px solid #f1f5f9;">
              <button type="button" data-delegate-route="${escapedEmpId}" style="flex: 1.1; height: 32px; background: #0f172a; color: white; border: none; border-radius: 8px; font-size: 11px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 3px;">
                خط السير
              </button>
              <a href="${escapedGoogleMapsUrl}" target="_blank" rel="noopener noreferrer" style="flex: 1.1; text-decoration: none;">
                <button style="width: 100%; height: 32px; background: #ea580c; color: white; border: none; border-radius: 8px; font-size: 11px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 3px;">
                  خرائط جوجل
                </button>
              </a>
              ${
                phoneDisplay
                  ? `
                <a href="tel:${safeTelHref}" style="flex: 1; text-decoration: none;">
                  <button style="width: 100%; height: 32px; background: #0284c7; color: white; border: none; border-radius: 8px; font-size: 11px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center;">
                    اتصال
                  </button>
                </a>
                <a href="${escapedWaUrl}" target="_blank" rel="noopener noreferrer" style="flex: 1; text-decoration: none;">
                  <button style="width: 100%; height: 32px; background: #10b981; color: white; border: none; border-radius: 8px; font-size: 11px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center;">
                    واتساب
                  </button>
                </a>`
                  : ''
              }
              <button type="button" data-delegate-nav="/dashboard/employees/${escapedEmpId}" style="height: 32px; padding: 0 8px; background: #f1f5f9; color: #334155; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 11px; font-weight: 700; cursor: pointer;">
                الملف
              </button>
            </div>
          </div>
        `;
}

export function buildGatheringPopupHtml(zone: GatheringZone): string {
  const namesHtml = (zone.delegates || [])
    .map(
      (d) =>
        `<li style="margin: 2px 0; font-weight: 700; color: #0f172a;">• ${escapeHtml(d.name || '')}</li>`
    )
    .join('');
  return `
    <div dir="rtl" style="font-family: inherit; min-width: 200px; text-align: right; padding: 2px;">
      <div style="font-size: 13px; font-weight: 800; color: #dc2626; margin-bottom: 6px;">
        تنبيه تجمع: ${zone.count} مناديب
      </div>
      <div style="font-size: 11px; color: #64748b; margin-bottom: 6px;">
        نطاق التجمع ≈ ${Math.round(zone.radius_meters)} متر
      </div>
      <ul style="list-style: none; padding: 0; margin: 0; font-size: 12px;">
        ${namesHtml}
      </ul>
    </div>
  `;
}
