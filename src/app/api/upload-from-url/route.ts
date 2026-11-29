import { NextRequest, NextResponse } from 'next/server';
import dns from 'node:dns/promises';
import net from 'node:net';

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
      lower.startsWith('fe80') ||
      lower.startsWith('ff')
    ) {
      return true;
    }
    return false;
  }
  return true;
}

async function verifyCallerAuth(req: NextRequest): Promise<boolean> {
  const authHeader = req.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ') || authHeader.length < 20) {
    return false;
  }
  const backendBase = (
    process.env.BACKEND_INTERNAL_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, '') ||
    'https://api.kerd2sy.com'
  ).replace(/\/+$/, '');

  try {
    const check = await fetch(`${backendBase}/api/v1/me`, {
      method: 'GET',
      headers: { Authorization: authHeader },
      cache: 'no-store',
      signal: AbortSignal.timeout(5000)
    });
    return check.ok;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  try {
    const authenticated = await verifyCallerAuth(req);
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

    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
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

    // Resolve DNS and block any private/loopback/metadata IPs
    const records = await dns.lookup(host, { all: true }).catch(() => []);
    if (!records.length || records.some((r) => isPrivateOrReservedIP(r.address))) {
      return NextResponse.json({ error: 'رابط غير مسموح به' }, { status: 400 });
    }

    const res = await fetch(parsed.toString(), {
      headers: {
        'User-Agent': 'AAMS-ImageFetcher/1.0',
        Accept: 'image/*'
      },
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(10000)
    });

    if (!res.ok) {
      return NextResponse.json({ error: 'تعذر جلب الصورة من الرابط المحدد' }, { status: 422 });
    }

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!contentType.startsWith('image/')) {
      return NextResponse.json({ error: 'الرابط لا يشير إلى ملف صورة صالح' }, { status: 415 });
    }

    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (buffer.length > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'حجم الصورة يتجاوز 10 ميجابايت' }, { status: 413 });
    }

    const base64 = buffer.toString('base64');
    const mime = contentType.split(';')[0];
    const dataUrl = `data:${mime};base64,${base64}`;

    return NextResponse.json({ dataUrl, mime });
  } catch {
    return NextResponse.json({ error: 'فشل تحميل الصورة من الرابط الخارجي' }, { status: 500 });
  }
}
