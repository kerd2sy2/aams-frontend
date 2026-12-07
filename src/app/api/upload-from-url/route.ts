import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminApiCaller } from '@/lib/aams/server-auth';
import dns from 'node:dns/promises';
import type { LookupAddress, LookupOptions } from 'node:dns';
import https from 'node:https';
import net from 'node:net';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 10_000;

const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif'
]);

class ImageFetchError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function isPrivateOrReservedIP(ip: string): boolean {
  const clean = ip.replace(/^::ffff:/i, '');
  if (net.isIPv4(clean)) {
    const parts = clean.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a === 169 && b === 254) return true; // Link-local / Cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // Private
    if (a === 192 && b === 168) return true; // Private
    if (a === 198 && (b === 18 || b === 19)) return true; // Benchmarking
    if (a >= 224) return true; // Multicast / Reserved
    return false;
  }
  if (net.isIPv6(clean)) {
    const lower = clean.toLowerCase();
    if (
      lower === '::1' ||
      lower === '::' ||
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      /^fe[89ab]/.test(lower) ||
      lower.startsWith('ff')
    ) {
      return true;
    }
    return false;
  }
  return true;
}

function fetchPinnedHttpsImage(
  parsed: URL,
  pinned: LookupAddress
): Promise<{ buffer: Buffer; mime: string }> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const finishError = (err: ImageFetchError) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    const pinnedLookup = (
      _hostname: string,
      options: LookupOptions,
      callback: (
        err: NodeJS.ErrnoException | null,
        address: string | LookupAddress[],
        family?: number
      ) => void
    ) => {
      if (options?.all) {
        callback(null, [{ address: pinned.address, family: pinned.family }]);
      } else {
        callback(null, pinned.address, pinned.family);
      }
    };

    const req = https.request(
      {
        protocol: 'https:',
        hostname: parsed.hostname,
        port: parsed.port ? Number(parsed.port) : 443,
        path: `${parsed.pathname}${parsed.search}`,
        method: 'GET',
        servername: parsed.hostname,
        lookup: pinnedLookup,
        headers: {
          'User-Agent': 'AAMS-ImageFetcher/1.0',
          Accept: 'image/png,image/jpeg,image/webp,image/gif'
        },
        timeout: FETCH_TIMEOUT_MS
      },
      (res) => {
        const statusCode = res.statusCode ?? 0;
        // Never follow redirects automatically (prevents SSRF redirect bypasses)
        if (statusCode >= 300 && statusCode < 400) {
          res.destroy();
          finishError(new ImageFetchError('إعادة التوجيه غير مسموح بها لهذا الرابط', 400));
          return;
        }
        if (statusCode < 200 || statusCode >= 300) {
          res.destroy();
          finishError(new ImageFetchError('تعذر جلب الصورة من الرابط المحدد', 422));
          return;
        }

        const rawContentType = String(res.headers['content-type'] || '');
        const mime = rawContentType.split(';')[0].trim().toLowerCase();
        if (!ALLOWED_IMAGE_MIMES.has(mime)) {
          res.destroy();
          finishError(new ImageFetchError('نوع الصورة غير مدعوم أو غير مسموح به', 415));
          return;
        }

        const contentLengthHeader = res.headers['content-length'];
        if (contentLengthHeader) {
          const declaredLen = Number(contentLengthHeader);
          if (Number.isFinite(declaredLen) && declaredLen > MAX_IMAGE_BYTES) {
            res.destroy();
            finishError(new ImageFetchError('حجم الصورة يتجاوز 10 ميجابايت', 413));
            return;
          }
        }

        const chunks: Buffer[] = [];
        let totalBytes = 0;

        res.on('data', (chunk: Buffer | string) => {
          const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
          totalBytes += buf.length;
          if (totalBytes > MAX_IMAGE_BYTES) {
            req.destroy();
            res.destroy();
            finishError(new ImageFetchError('حجم الصورة يتجاوز 10 ميجابايت', 413));
            return;
          }
          chunks.push(buf);
        });

        res.on('end', () => {
          if (settled) return;
          settled = true;
          resolve({ buffer: Buffer.concat(chunks, totalBytes), mime });
        });

        res.on('error', () => {
          finishError(new ImageFetchError('فشل تحميل الصورة من الرابط الخارجي', 500));
        });
      }
    );

    req.on('timeout', () => {
      req.destroy();
      finishError(new ImageFetchError('انتهت مهلة تحميل الصورة من الرابط الخارجي', 504));
    });

    req.on('error', () => {
      finishError(new ImageFetchError('فشل تحميل الصورة من الرابط الخارجي', 500));
    });

    req.end();
  });
}

export async function POST(req: NextRequest) {
  try {
    const authenticated = await verifyAdminApiCaller(req);
    if (!authenticated) {
      return NextResponse.json({ error: 'غير مصرح بالوصول' }, { status: 401 });
    }

    const body = await req.json();
    const rawUrl = typeof body?.url === 'string' ? body.url.trim() : '';

    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return NextResponse.json({ error: 'رابط غير صالح' }, { status: 400 });
    }

    if (
      parsed.protocol !== 'https:' ||
      parsed.username ||
      parsed.password ||
      (parsed.port && parsed.port !== '443')
    ) {
      return NextResponse.json({ error: 'يُسمح فقط بروابط HTTPS العامة للصور' }, { status: 400 });
    }

    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      net.isIP(host) !== 0
    ) {
      return NextResponse.json({ error: 'رابط غير مسموح به' }, { status: 400 });
    }

    // Resolve DNS once, block any private/loopback/metadata IPs, and pin the resolved IP
    const records = await dns.lookup(host, { all: true }).catch(() => []);
    if (!records.length || records.some((r) => isPrivateOrReservedIP(r.address))) {
      return NextResponse.json({ error: 'رابط غير مسموح به' }, { status: 400 });
    }

    const { buffer, mime } = await fetchPinnedHttpsImage(parsed, records[0]);
    const base64 = buffer.toString('base64');
    const dataUrl = `data:${mime};base64,${base64}`;

    return NextResponse.json({ dataUrl, mime });
  } catch (err) {
    if (err instanceof ImageFetchError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'فشل تحميل الصورة من الرابط الخارجي' }, { status: 500 });
  }
}
