import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

async function proxyRequest(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const apiHost = (process.env.API_HOST || 'http://localhost:8081').replace(/\/+$/, '');
  const search = req.nextUrl.search || '';
  const targetUrl = `${apiHost}/api/v1/${path.join('/')}${search}`;

  const headers = new Headers();
  const forwardHeaders = ['authorization', 'content-type', 'accept', 'cookie', 'x-branch-id', 'x-request-id'];
  for (const name of forwardHeaders) {
    const val = req.headers.get(name);
    if (val) headers.set(name, val);
  }

  const method = req.method.toUpperCase();
  const hasBody = !['GET', 'HEAD'].includes(method);
  const body = hasBody ? await req.arrayBuffer() : undefined;

  try {
    const upstream = await fetch(targetUrl, {
      method,
      headers,
      body: body && body.byteLength > 0 ? body : undefined,
      cache: 'no-store'
    });

    const respHeaders = new Headers();
    const ct = upstream.headers.get('content-type');
    if (ct) respHeaders.set('content-type', ct);
    const cd = upstream.headers.get('content-disposition');
    if (cd) respHeaders.set('content-disposition', cd);
    const setCookie = upstream.headers.get('set-cookie');
    if (setCookie) respHeaders.set('set-cookie', setCookie);

    // Attach portal_origin ONLY on verified 200 OK login so the ops host stays invisible until authenticated
    if (method === 'POST' && path.join('/') === 'login' && upstream.ok) {
      const json = (await upstream.json()) as Record<string, unknown>;
      const opsHost = (
        process.env.OPS_HOST ||
        process.env.NEXT_PUBLIC_OPS_HOST ||
        'ops.kerd2sy.com'
      )
        .trim()
        .toLowerCase();
      json.portal_origin = `https://${opsHost}`;
      return NextResponse.json(json, { status: upstream.status });
    }

    const data = await upstream.arrayBuffer();
    return new NextResponse(data, {
      status: upstream.status,
      headers: respHeaders
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: 'تعذر الاتصال بالسيرفر', details: err?.message },
      { status: 502 }
    );
  }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
