'use client';

import { NinjaReportView } from './ninja-report-view';
import { KeetaReportView } from './keeta-report-view';
import type { ReportPlatform } from './types';

export function PlatformReportView({ platform }: { platform: ReportPlatform }) {
  return platform === 'ninja' ? <NinjaReportView /> : <KeetaReportView />;
}
