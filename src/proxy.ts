import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

const ROLE_ROUTES: Array<{ prefix: string; roles: string[] }> = [
  { prefix: '/admin', roles: ['SUPER_ADMIN'] },
  { prefix: '/dashboard', roles: ['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN'] },
  { prefix: '/owner', roles: ['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN'] },
  { prefix: '/branches', roles: ['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN'] },
  { prefix: '/menu-manager', roles: ['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN'] },
  { prefix: '/customers', roles: ['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN'] },
  { prefix: '/billing', roles: ['OWNER', 'BRANCH_MANAGER', 'WAITER', 'SUPER_ADMIN'] },
  { prefix: '/settings', roles: ['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN'] },
  { prefix: '/kitchen', roles: ['KITCHEN_STAFF', 'OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN'] },
  { prefix: '/kds', roles: ['KITCHEN_STAFF', 'OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN'] },
  { prefix: '/waiter', roles: ['WAITER', 'OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN'] },
];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const matched = ROLE_ROUTES.find((r) => pathname.startsWith(r.prefix));
  if (!matched) {
    return NextResponse.next();
  }

  const isHttps =
    req.nextUrl.protocol === 'https:' ||
    req.headers.get('x-forwarded-proto') === 'https';
  const secret =
    process.env.NEXTAUTH_SECRET || 'restrosutra-dev-secret-change-in-production-2026';

  const token =
    (await getToken({ req, secret, secureCookie: isHttps })) ??
    (await getToken({ req, secret, secureCookie: !isHttps }));

  if (!token) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(loginUrl);
  }

  const role = (token.role as string) || '';
  if (!matched.roles.includes(role)) {
    const fallback =
      role === 'KITCHEN_STAFF'
        ? '/kitchen'
        : role === 'WAITER'
        ? '/waiter'
        : role === 'SUPER_ADMIN'
        ? '/admin'
        : '/login';
    return NextResponse.redirect(new URL(fallback, req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/dashboard/:path*',
    '/owner/:path*',
    '/branches/:path*',
    '/menu-manager/:path*',
    '/customers/:path*',
    '/billing/:path*',
    '/settings/:path*',
    '/kitchen/:path*',
    '/kds/:path*',
    '/waiter/:path*',
  ],
};
