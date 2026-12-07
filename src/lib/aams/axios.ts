import axios from 'axios';
import { clearAuth } from './auth';
import { logError } from './error-logger';

const SENSITIVE_KEY_RE =
  /token|password|passwd|secret|authorization|national_id|nationalid|iban|phone|mobile|cookie|otp|pin|responseData/i;

function redactSensitiveString(input: string): string {
  return input
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, '[REDACTED_JWT]')
    .replace(
      /([?&](?:token|access_token|refresh_token|password|authorization|national_id|iban|phone)=)[^&#\s]+/gi,
      '$1[REDACTED]'
    )
    .replace(
      /("(?:token|access_token|refresh_token|password|passwd|secret|authorization|national_id|iban|phone|mobile|otp|pin)"\s*:\s*)"[^"]*"/gi,
      '$1"[REDACTED]"'
    );
}

function redactSensitiveData(value: unknown, depth = 0): unknown {
  if (depth > 6 || value === null || value === undefined) return value;
  if (typeof value === 'string') return redactSensitiveString(value);
  if (typeof value !== 'object') return value;

  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => redactSensitiveData(item, depth + 1));
  }

  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_KEY_RE.test(k)) {
      out[k] = '[REDACTED]';
    } else {
      out[k] = redactSensitiveData(v, depth + 1);
    }
  }
  return out;
}

function serializeRedactedResponseData(data: unknown): string {
  if (data === null || data === undefined) return '';
  try {
    const raw =
      typeof data === 'object'
        ? JSON.stringify(redactSensitiveData(data))
        : redactSensitiveString(String(data));
    return raw.length > 500 ? `${raw.slice(0, 500)}...[TRUNCATED]` : raw;
  } catch {
    return '[UNSERIALIZABLE_RESPONSE]';
  }
}

export const apiClient = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json'
  }
});

apiClient.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('access_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Do not attempt refresh on auth endpoints to prevent loops
    const isAuthEndpoint =
      originalRequest?.url?.includes('/refresh') ||
      originalRequest?.url?.includes('/login') ||
      originalRequest?.url?.includes('/auth/');

    // Log error to error-logger
    try {
      if (error.response) {
        const status = error.response.status;
        const method = originalRequest?.method?.toUpperCase() || 'GET';
        const url = originalRequest?.url || '';
        const data = error.response.data;
        const errorMsg =
          data?.error ||
          data?.message ||
          (typeof data === 'string' ? data : error.message) ||
          `خطأ في استجابة الخادم (${status})`;

        // Do not log 401 on regular request if we can retry with refresh token
        if (status !== 401 || originalRequest?._retry) {
          logError({
            type: status >= 500 ? 'api' : 'runtime',
            message: redactSensitiveString(`[${status}] ${errorMsg}`),
            url: redactSensitiveString(url),
            method,
            status,
            statusText: error.response.statusText,
            responseData: serializeRedactedResponseData(data)
          });
        }
      } else if (error.request) {
        // Network failure (server is down, connection refused, CORS blocked, timeout)
        const method = originalRequest?.method?.toUpperCase() || 'GET';
        const url = originalRequest?.url || '';
        logError({
          type: 'network',
          message: `تعذر الاتصال بالخادم عند طلب [${method} ${redactSensitiveString(url)}] (السيرفر متوقف أو انقطع الاتصال)`,
          url: redactSensitiveString(url),
          method,
          responseData: redactSensitiveString(
            error.message || 'ERR_CONNECTION_REFUSED / Network Error'
          )
        });
      } else {
        logError({
          type: 'runtime',
          message: redactSensitiveString(error.message || 'خطأ غير معروف في تجهيز الطلب'),
          stack: error.stack ? redactSensitiveString(error.stack) : undefined
        });
      }
    } catch {
      // Ignore logging failures
    }

    if (error.response?.status === 401 && !originalRequest?._retry && !isAuthEndpoint) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken =
        typeof window !== 'undefined' ? localStorage.getItem('refresh_token') : null;

      if (!refreshToken) {
        isRefreshing = false;
        if (typeof window !== 'undefined') {
          clearAuth();
          if (!window.location.pathname.includes('/login')) {
            window.location.href = '/login';
          }
        }
        return Promise.reject(error);
      }

      try {
        const res = await axios.post('/api/v1/refresh', { refresh_token: refreshToken });
        const { access_token, refresh_token: newRefresh } = res.data;
        if (typeof window !== 'undefined') {
          localStorage.setItem('access_token', access_token);
          if (newRefresh) {
            localStorage.setItem('refresh_token', newRefresh);
          }
        }
        originalRequest.headers.Authorization = `Bearer ${access_token}`;
        processQueue(null, access_token);
        isRefreshing = false;
        return apiClient(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        isRefreshing = false;
        if (typeof window !== 'undefined') {
          clearAuth();
          if (!window.location.pathname.includes('/login')) {
            window.location.href = '/login';
          }
        }
        return Promise.reject(refreshErr);
      }
    }

    return Promise.reject(error);
  }
);
