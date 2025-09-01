import { NextRequest, NextResponse } from 'next/server'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Security headers
  const response = NextResponse.next()
  
  // Add security headers
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload')
  
  // Protect API routes (except init, health check, and public routes)
  const publicRoutes = [
    '/api/health',
    '/api/init'
  ]

  const protectedRoutes = [
    '/api/check',
    '/api/config',
    '/api/test-telegram',
    '/api/results',
    '/api/keywords',
    '/api/domains',
    '/api/auto-refresh'
  ]

  if (protectedRoutes.some(route => pathname.startsWith(route)) && 
      !publicRoutes.some(route => pathname.startsWith(route))) {
    // For API routes, check for authentication token in headers
    const authHeader = request.headers.get('authorization')
    const authToken = authHeader?.replace('Bearer ', '')
    
    // Simple token check
    if (!authToken || authToken !== 'admin-session-token') {
      console.log('Unauthorized API access:', { pathname, authToken: authToken ? 'present' : 'missing' })
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }
  }

  // Log access to sensitive routes
  if (pathname.startsWith('/api/') && pathname !== '/api/health') {
    console.log('API Access:', { pathname, method: request.method })
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}
