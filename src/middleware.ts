import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const path = req.nextUrl.pathname;

    // 1. service-centers is restricted to SUPER_ADMIN
    if (path.startsWith('/admin/service-centers')) {
      if (token?.role !== 'SUPER_ADMIN') {
        return NextResponse.redirect(new URL('/admin', req.url));
      }
    }

    // 2. users is restricted to SUPER_ADMIN or CENTER_ADMIN (STAFF cannot access)
    if (path.startsWith('/admin/users')) {
      if (token?.role !== 'SUPER_ADMIN' && token?.role !== 'CENTER_ADMIN') {
        return NextResponse.redirect(new URL('/admin', req.url));
      }
    }
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
  }
);

export const config = {
  matcher: ['/admin/:path*'],
};
