'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { buildCaptainLookup } from '@/lib/aams/captain-lookup';
import { targetWebApi } from '@/lib/aams/target-api';
import { employeeApi } from '@/lib/aams/services';
import type { IdentifierPerformance } from '@/types/target';
import type { Employee } from '@/types/aams';
import type { ReportPlatform } from './types';

interface UsePlatformReportOptions<T> {
  platform: ReportPlatform;
  recordsKey: 'orders' | 'records';
  parseFile: (
    file: File,
    captainLookup: ReturnType<typeof buildCaptainLookup>
  ) => Promise<{ records: T[]; detectedDate: string }>;
  onFileParsed?: (records: T[], fileDate: string, fileName: string) => void;
  formatSuccessToast: (filesCount: number, successfulFiles: number, totalCount: number) => string;
  emptyErrorToast: string;
}

export function usePlatformReport<T>({
  platform,
  recordsKey,
  parseFile,
  onFileParsed,
  formatSuccessToast,
  emptyErrorToast
}: UsePlatformReportOptions<T>) {
  const [records, setRecords] = useState<T[]>([]);
  const [availableDates, setAvailableDates] = useState<string[]>([]);
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>('ALL');
  const [reportDate, setReportDate] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [savingDb, setSavingDb] = useState(false);

  const [identifiers, setIdentifiers] = useState<IdentifierPerformance[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  useEffect(() => {
    Promise.all([
      targetWebApi.listIdentifiers().catch(() => []),
      employeeApi
        .getAll({ limit: 500 })
        .then((res) => res.data || [])
        .catch(() => [])
    ]).then(([idents, emps]) => {
      if (Array.isArray(idents)) setIdentifiers(idents);
      if (Array.isArray(emps)) setEmployees(emps);
    });
  }, []);

  const captainLookup = useMemo(() => {
    return buildCaptainLookup(platform.toUpperCase() as 'NINJA' | 'KEETA', identifiers, employees);
  }, [platform, identifiers, employees]);

  const apiBase = `/api/reports/${platform}`;

  const loadSavedReports = useCallback(
    async (filterDate?: string) => {
      try {
        setLoading(true);
        const url =
          filterDate && filterDate !== 'ALL'
            ? `${apiBase}?date=${encodeURIComponent(filterDate)}`
            : apiBase;
        const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
        const res = await fetch(url, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined
        });
        if (res.ok) {
          const json = await res.json();
          if (json.availableDates) {
            setAvailableDates(json.availableDates);
          }
          const rows = json[recordsKey];
          if (rows && Array.isArray(rows) && rows.length > 0) {
            setRecords(rows);
            setReportDate(json.date || json.latestDate || '');
          }
        }
      } catch (err) {
        console.error(`Failed to load saved ${platform} reports:`, err);
      } finally {
        setLoading(false);
      }
    },
    [apiBase, platform, recordsKey]
  );

  useEffect(() => {
    loadSavedReports();
  }, [loadSavedReports]);

  const handleDateFilterChange = (dateVal: string | null) => {
    const val = dateVal || 'ALL';
    setSelectedDateFilter(val);
    if (val === 'ALL') {
      loadSavedReports();
    } else {
      loadSavedReports(val);
    }
  };

  const processFiles = async (files: File[]) => {
    setLoading(true);
    setSavingDb(true);

    const allNewDates: string[] = [];
    let lastRecords: T[] = [];
    let lastDetectedDate = '';
    let totalProcessed = 0;
    let successfulFiles = 0;

    setFileName(
      files.length === 1 ? files[0].name : `${files.length} ملفات مرفوعة (أحدثها: ${files[0].name})`
    );

    for (const file of files) {
      try {
        const { records: parsed, detectedDate } = await parseFile(file, captainLookup);
        if (parsed.length > 0) {
          const fileDate = detectedDate || new Date().toISOString().split('T')[0];
          if (!allNewDates.includes(fileDate)) {
            allNewDates.push(fileDate);
          }
          lastRecords = parsed;
          lastDetectedDate = fileDate;
          totalProcessed += parsed.length;
          successfulFiles++;

          try {
            const token =
              typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
            await fetch(apiBase, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {})
              },
              body: JSON.stringify({
                fileName: file.name,
                reportDate: fileDate,
                [recordsKey]: parsed
              })
            });
          } catch (dbErr) {
            console.error(`Failed to post ${file.name} to ${apiBase}:`, dbErr);
          }

          onFileParsed?.(parsed, fileDate, file.name);
        }
      } catch (err) {
        console.error(`Error processing ${file.name}:`, err);
      }
    }

    if (successfulFiles > 0) {
      setAvailableDates((prev) => {
        const combined = Array.from(new Set([...allNewDates, ...prev])).filter(Boolean);
        return combined.sort().reverse();
      });

      if (lastDetectedDate) {
        setReportDate(lastDetectedDate);
        setSelectedDateFilter(lastDetectedDate);
        setRecords(lastRecords);
      }

      toast.success(formatSuccessToast(files.length, successfulFiles, totalProcessed));
    } else {
      toast.error(emptyErrorToast);
    }

    setSavingDb(false);
    setLoading(false);
  };

  return {
    records,
    availableDates,
    selectedDateFilter,
    reportDate,
    fileName,
    loading,
    savingDb,
    captainLookup,
    handleDateFilterChange,
    processFiles
  };
}
