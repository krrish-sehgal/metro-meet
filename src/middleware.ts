import { NextResponse, type NextRequest } from 'next/server';

export function middleware(req: NextRequest) {
  const res = NextResponse.next();
  if (!req.cookies.get('mm_vid')) {
    res.cookies.set('mm_vid', crypto.randomUUID(), {
      maxAge: 60 * 60 * 24 * 365,
      path: '/',
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      httpOnly: false,
    });
  }
  return res;
}

export const config = {
  matcher: ['/((?!_next/|api/|sw\\.js|manifest\\.webmanifest|.*\\.(?:svg|png|ico|txt)$).*)'],
};
