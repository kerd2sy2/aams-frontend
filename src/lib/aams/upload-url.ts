const DEFAULT_BACKEND_BASE = 'https://api.kerd2sy.com';

export function getBackendBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, '') ||
    DEFAULT_BACKEND_BASE
  ).replace(/\/+$/, '');
}

/**
 * Resolves a raw upload/image path or URL to either a same-origin `/uploads/...`
 * path or a direct backend URL.
 */
export function resolveUploadUrl(
  rawUrl?: string,
  useDirectBackend = false,
  assumeUploadsPrefix = false
): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return trimmed;
  }

  const backendBase = getBackendBaseUrl();

  const uploadsMatch = trimmed.match(/(?:\/api\/v1)?(\/uploads\/[^\s?#]+)/i);
  if (uploadsMatch && uploadsMatch[1]) {
    const cleanPath = uploadsMatch[1];
    return useDirectBackend ? `${backendBase}${cleanPath}` : cleanPath;
  }

  if (trimmed.startsWith('uploads/')) {
    const cleanPath = `/${trimmed}`;
    return useDirectBackend ? `${backendBase}${cleanPath}` : cleanPath;
  }

  if (!assumeUploadsPrefix) {
    return trimmed;
  }

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }

  const normalizedPath = trimmed.startsWith('/')
    ? trimmed.replace(/^\/api\/v1(\/uploads\/)/i, '$1')
    : `/uploads/${trimmed}`;
  return useDirectBackend ? `${backendBase}${normalizedPath}` : normalizedPath;
}
