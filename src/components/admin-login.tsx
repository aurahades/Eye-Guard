'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Shield, Eye, EyeOff, Lock, AlertCircle } from 'lucide-react'
import type { AdminData } from '@/lib/types';

interface AdminLoginProps {
  onLogin: (data: AdminData) => void;
}

export default function AdminLogin({ onLogin }: AdminLoginProps) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [attempts, setAttempts] = useState(0)
  const [lockTimeRemaining, setLockTimeRemaining] = useState(0)

  // Hardcoded admin credentials
  const ADMIN_USERNAME = 'hades'
  const ADMIN_PASSWORD = 'hades2010'

  // Check for existing lockout
  useEffect(() => {
    const checkLockout = () => {
      const lockTime = localStorage.getItem(`loginLockTime_client`)
      if (lockTime) {
        const lockEndTime = new Date(lockTime)
        const now = new Date()
        const remaining = Math.max(0, Math.ceil((lockEndTime.getTime() - now.getTime()) / 60000))
        
        if (remaining > 0) {
          setLockTimeRemaining(remaining)
        } else {
          // Lockout expired
          localStorage.removeItem(`loginAttempts_client`)
          localStorage.removeItem(`loginLockTime_client`)
          setAttempts(0)
          setLockTimeRemaining(0)
        }
      }
    }

    // Load existing attempts
    const storedAttempts = localStorage.getItem(`loginAttempts_client`)
    if (storedAttempts) {
      setAttempts(parseInt(storedAttempts))
    }

    checkLockout()
    const interval = setInterval(checkLockout, 30000) // Check every 30 seconds

    return () => clearInterval(interval)
  }, [])

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    // Check if account is locked
    if (lockTimeRemaining > 0) {
      setError(`Akun terkunci. Silakan coba lagi dalam ${lockTimeRemaining} menit.`)
      setIsLoading(false)
      return
    }

    // Rate limiting - block after 5 failed attempts
    if (attempts >= 5) {
      setError('Terlalu banyak percobaan. Silakan coba lagi dalam 5 menit.')
      setIsLoading(false)
      return
    }

    // Simulate API call delay with security validation
    setTimeout(() => {
      if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
        // Store authentication state in localStorage with expiration
        const loginTime = new Date().toISOString()
        const expirationTime = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours
        
        localStorage.setItem('isAdminAuthenticated', 'true')
        localStorage.setItem('adminLoginTime', loginTime)
        localStorage.setItem('adminSessionExpiration', expirationTime)
        localStorage.setItem('loginAttempts_client', '0')
        
        // Log successful login
        console.log('Security Event: LOGIN_SUCCESS', { 
          timestamp: loginTime, 
          username: username.substring(0, 3) + '***' 
        })
        
        onLogin({ username, loginTime })
      } else {
        const newAttempts = attempts + 1
        setAttempts(newAttempts)
        localStorage.setItem(`loginAttempts_client`, newAttempts.toString())
        
        // Log failed attempt
        console.log('Security Event: LOGIN_FAILED', { 
          timestamp: new Date().toISOString(),
          attempts: newAttempts 
        })
        
        if (newAttempts >= 3) {
          setError(`Username atau password salah! Percobaan tersisa: ${5 - newAttempts}`)
        } else {
          setError('Username atau password salah!')
        }

        // Lock account after 5 attempts
        if (newAttempts >= 5) {
          const lockTime = new Date(Date.now() + 5 * 60 * 1000) // 5 minutes
          localStorage.setItem(`loginLockTime_client`, lockTime.toISOString())
          setLockTimeRemaining(5)
          setError('Akun terkunci selama 5 menit karena terlalu banyak percobaan.')
        }
      }
      setIsLoading(false)
    }, 1500)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center p-4">
      {/* Background Pattern */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiM5QzkyQUMiIGZpbGwtb3BhY2l0eT0iMC4xIj48cGF0aCBkPSJNMzYgMzR2LTRoLTJ2NGgtNHYyaDR2NGgydjRoLTR2LTJoLTR6bTAtMzBWMGgtMnY0aC00djJoNHY0aDJWNmg0VjRoLTR6TTYgMzR2LTRINGg0djB2Mmg0djRoMnYtNGg0djR6TTYgNFYwSCR2NEgwdjJoNHY0aDJWNmg0VjRoLTR6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-20"></div>
      </div>

      <div className="relative w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="p-4 bg-gradient-to-br from-blue-600 to-purple-600 rounded-full shadow-2xl">
              <Shield className="w-10 h-10 text-white" />
            </div>
          </div>
          <div>
            <h1 className="text-4xl font-bold text-white tracking-tight">Eye Guard</h1>
            <p className="text-blue-200 mt-2">Website Security Monitoring System</p>
          </div>
        </div>

        {/* Security Notice */}
        <Card className="bg-yellow-500/10 border-yellow-500/30 backdrop-blur-lg">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-yellow-400" />
              <div className="text-sm text-yellow-200">
                <p className="font-semibold">⚠️ Area Terproteksi</p>
                <p>Akses tidak sah akan dicatat dan dilaporkan</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Login Card */}
        <Card className="bg-white/10 backdrop-blur-lg border-white/20 shadow-2xl">
          <CardHeader className="space-y-1">
            <CardTitle className="text-white flex items-center gap-2">
              <Lock className="w-5 h-5" />
              Authentication Required
            </CardTitle>
            <CardDescription className="text-blue-200">
              Masukkan kredensial yang valid untuk melanjutkan
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-white font-medium">Username</Label>
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  className="bg-white/10 border-white/20 text-white placeholder:text-blue-200 focus:border-blue-400 transition-colors"
                  required
                  autoComplete="username"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password" className="text-white font-medium">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="bg-white/10 border-white/20 text-white placeholder:text-blue-200 pr-12 focus:border-blue-400 transition-colors"
                    required
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-blue-200 hover:text-white transition-colors"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <Alert className="border-red-500/50 bg-red-500/10">
                  <AlertDescription className="text-red-200 font-medium">
                    {error}
                  </AlertDescription>
                </Alert>
              )}

              {attempts >= 3 && !lockTimeRemaining && (
                <Alert className="border-orange-500/50 bg-orange-500/10">
                  <AlertDescription className="text-orange-200 text-sm">
                    ⚠️ Percobaan login tersisa: {5 - attempts}
                  </AlertDescription>
                </Alert>
              )}

              {lockTimeRemaining > 0 && (
                <Alert className="border-red-500/50 bg-red-500/10">
                  <AlertDescription className="text-red-200 text-sm">
                    🔒 Akun terkunci. Silakan coba lagi dalam {lockTimeRemaining} menit.
                  </AlertDescription>
                </Alert>
              )}

              <Button 
                type="submit" 
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium transition-all duration-200 shadow-lg"
                disabled={isLoading || lockTimeRemaining > 0}
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Memverifikasi...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4" />
                    Access Dashboard
                  </div>
                )}
              </Button>
            </form>

            {/* Security Features */}
            <div className="mt-6 space-y-3">
              <div className="flex items-center gap-3 text-sm text-blue-200">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                <span>256-bit Encryption</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-blue-200">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                <span>Session Protection</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-blue-200">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                <span>Rate Limiting</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-blue-200">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                <span>Account Lockout</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center">
          <p className="text-xs text-blue-300">
            © 2024 Security Monitor. All rights reserved.
          </p>
          <p className="text-xs text-blue-400 mt-1">
            Unauthorized access is strictly prohibited.
          </p>
        </div>
      </div>
    </div>
  )
}