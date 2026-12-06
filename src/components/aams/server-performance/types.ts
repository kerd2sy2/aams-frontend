export interface ServerPerformanceData {
  status: string;
  app: string;
  server_time: string;
  uptime_seconds: number;
  uptime_string: string;
  started_at: string;
  goroutines: number;
  cpus: number;
  go_version: string;
  os: string;
  arch: string;
  memory: {
    alloc_mb: number;
    total_alloc_mb: number;
    sys_mb: number;
    heap_alloc_mb: number;
    heap_inuse_mb: number;
    num_gc: number;
  };
  database: {
    status: string;
    open_connections: number;
    in_use: number;
    idle: number;
    wait_count: number;
  };
}

export interface PingHistoryItem {
  id: string;
  time: string;
  latencyMs: number;
  status: 'optimal' | 'good' | 'slow' | 'error';
}

export const AUTO_REFRESH_OPTIONS = [
  { label: 'إيقاف', val: 0 },
  { label: '5 ث', val: 5 },
  { label: '10 ث', val: 10 },
  { label: '30 ث', val: 30 }
] as const;
