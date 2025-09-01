// Security utilities for the application

export interface SecurityConfig {
  maxLoginAttempts: number
  lockoutDuration: number // in minutes
  sessionDuration: number // in hours
  allowedOrigins: string[]
  rateLimitWindow: number // in seconds
  rateLimitMaxRequests: number
}

export const securityConfig: SecurityConfig = {
  maxLoginAttempts: 5,
  lockoutDuration: 5,
  sessionDuration: 24,
  allowedOrigins: ['http://localhost:3000'],
  rateLimitWindow: 60,
  rateLimitMaxRequests: 100
}

// Rate limiting in memory storage
const rateLimitStore = new Map<string, { count: number; resetTime: number }>()

export function checkRateLimit(ip: string): boolean {
  const now = Date.now()
  const windowStart = now - (securityConfig.rateLimitWindow * 1000)
  
  // Clean old entries
  for (const [key, data] of rateLimitStore.entries()) {
    if (data.resetTime < now) {
      rateLimitStore.delete(key)
    }
  }
  
  const record = rateLimitStore.get(ip)
  
  if (!record) {
    rateLimitStore.set(ip, { count: 1, resetTime: windowStart })
    return true
  }
  
  if (record.count >= securityConfig.rateLimitMaxRequests) {
    return false
  }
  
  record.count++
  return true
}

export function isLoginLocked(ip: string): boolean {
  const attempts = localStorage.getItem(`loginAttempts_${ip}`)
  const lockTime = localStorage.getItem(`loginLockTime_${ip}`)
  
  if (!attempts || !lockTime) {
    return false
  }
  
  const attemptCount = parseInt(attempts)
  const lockEndTime = new Date(lockTime)
  const now = new Date()
  
  // Check if lockout period has expired
  if (now > lockEndTime) {
    localStorage.removeItem(`loginAttempts_${ip}`)
    localStorage.removeItem(`loginLockTime_${ip}`)
    return false
  }
  
  return attemptCount >= securityConfig.maxLoginAttempts
}

export function recordLoginAttempt(ip: string, success: boolean): void {
  if (success) {
    localStorage.removeItem(`loginAttempts_${ip}`)
    localStorage.removeItem(`loginLockTime_${ip}`)
    return
  }
  
  const attempts = parseInt(localStorage.getItem(`loginAttempts_${ip}`) || '0') + 1
  localStorage.setItem(`loginAttempts_${ip}`, attempts.toString())
  
  if (attempts >= securityConfig.maxLoginAttempts) {
    const lockTime = new Date(Date.now() + (securityConfig.lockoutDuration * 60 * 1000))
    localStorage.setItem(`loginLockTime_${ip}`, lockTime.toISOString())
  }
}

export function isValidSession(): boolean {
  const isAuthenticated = localStorage.getItem('isAdminAuthenticated')
  const expiration = localStorage.getItem('adminSessionExpiration')
  
  if (!isAuthenticated || isAuthenticated !== 'true' || !expiration) {
    return false
  }
  
  return new Date(expiration) > new Date()
}

export function getClientIP(request: Request): string {
  // Try to get real IP from various headers
  const forwarded = request.headers.get('x-forwarded-for')
  const realIP = request.headers.get('x-real-ip')
  const cfConnectingIP = request.headers.get('cf-connecting-ip')
  
  if (cfConnectingIP) return cfConnectingIP
  if (realIP) return realIP
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  
  // Fallback to a generic identifier
  return 'unknown'
}

export function sanitizeInput(input: string): string {
  // Remove potentially dangerous characters
  return input
    .replace(/[<>]/g, '') // Remove HTML tags
    .replace(/[^\w\s.-]/g, '') // Keep only alphanumeric, spaces, dots, and hyphens
    .trim()
}

export function validateDomain(domain: string): boolean {
  const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/
  return domainRegex.test(domain) && domain.length <= 253
}

export function logSecurityEvent(event: string, details: any): void {
  const logEntry = {
    timestamp: new Date().toISOString(),
    event,
    details,
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'server'
  }
  
  // In a real application, this would be sent to a logging service
  console.log('Security Event:', logEntry)
  
  // Store in localStorage for client-side events
  if (typeof localStorage !== 'undefined') {
    const logs = JSON.parse(localStorage.getItem('securityLogs') || '[]')
    logs.push(logEntry)
    
    // Keep only last 1000 logs
    if (logs.length > 1000) {
      logs.splice(0, logs.length - 1000)
    }
    
    localStorage.setItem('securityLogs', JSON.stringify(logs))
  }
}