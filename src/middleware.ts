import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_COOKIE_NAME = 'aams_session';

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (!pathname.startsWith('/dashboard')) {
    return NextResponse.next();
  }

  const hasSession = request.cookies.get(SESSION_COOKIE_NAME)?.value === '1';
  if (hasSession) {
    return NextResponse.next();
  }

  // Preserve public share-link redirect for non-approval investigation documents
  const invDetailMatch = pathname.match(/^\/dashboard\/investigation\/([^/]+)\/([^/]+)$/);
  if (invDetailMatch && invDetailMatch[1] !== 'approvals') {
    const publicUrl = new URL(
      `/doc/${invDetailMatch[1]}/${invDetailMatch[2]}${search}`,
      request.url
    );
    return NextResponse.redirect(publicUrl);
  }

  const loginUrl = new URL('/login', request.url);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ['/dashboard/:path*']
};
