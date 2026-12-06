import { resolveUploadUrl } from '@/lib/aams/upload-url';

export type AuditStatusFilter = 'all' | 'pending' | 'reviewed';
export type AuditDateFilter = 'today' | 'yesterday' | '7days' | 'month';
export type AuditViewMode = 'cards' | 'table';

export interface PreviewImageState {
  url: string;
  title: string;
  reading: number;
  employeeName: string;
}

export interface AuditStats {
  total: number;
  reviewed: number;
  pending: number;
  edited: number;
}

export function resolveAuditImageUrl(rawUrl?: string, useDirectBackend = false) {
  return resolveUploadUrl(rawUrl, useDirectBackend, true);
}
