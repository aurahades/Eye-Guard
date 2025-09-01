'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Plus, Clock, AlertTriangle, Settings, BarChart, History, LogOut, Bell, Trash2, Search as SearchIcon, ShieldCheck, TrendingUp, ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import AdminLogin from '@/components/admin-login'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog"
import { Bar as RechartsBar, BarChart as RechartsBarChart, ResponsiveContainer, XAxis, YAxis } from "recharts"
import type { MonitoredDomain, SearchResult, AdminData } from '@/lib/types'



export default function HomePage() {
  // State declarations
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [monitoredDomains, setMonitoredDomains] = useState<MonitoredDomain[]>([])
  const [keywords, setKeywords] = useState<string[]>([])
  const [domainInput, setDomainInput] = useState('')
  const [newKeyword, setNewKeyword] = useState('')
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  // New state for features
  const [monitoringInterval, setMonitoringInterval] = useState<number>(24)
  const [historyFilterDomain, setHistoryFilterDomain] = useState<string>('all')
  const [historyFilterKeyword, setHistoryFilterKeyword] = useState<string>('')
  const [config, setConfig] = useState({
    apiKey: '',
    telegramId: '',
    searchApiToken: '',
  })
  const [activeTab, setActiveTab] = useState('monitoring')
  const [configSaved, setConfigSaved] = useState(false)
  const [isSavingConfig, setIsSavingConfig] = useState(false)
  const [telegramTested, setTelegramTested] = useState(false)

  // Enhanced filter states for Results History
  const [historyFilterDateFrom, setHistoryFilterDateFrom] = useState<string>('')
  const [historyFilterDateTo, setHistoryFilterDateTo] = useState<string>('')
  const [historyFilterStatus, setHistoryFilterStatus] = useState<string>('all')
  const [historySortBy, setHistorySortBy] = useState<string>('timestamp')
  const [historySortOrder, setHistorySortOrder] = useState<'asc' | 'desc'>('desc')
  const [isExporting, setIsExporting] = useState(false)
  
  // Pagination states for Results History
  const [currentPage, setCurrentPage] = useState(1)
  const resultsPerPage = 10

  // Load initial data
  useEffect(() => {
    const authStatus = typeof window !== 'undefined' ? localStorage.getItem('isAdminAuthenticated') : null
    if (authStatus === 'true') {
      setIsAuthenticated(true)
      loadInitialData()
    }
  }, [toast])

  const loadInitialData = async () => {
    try {
      // Load config from API
      const configResponse = await fetch('/api/config', {
        headers: {
          'Authorization': 'Bearer admin-session-token'
        }
      })
      
      if (configResponse.ok) {
        const apiConfig = await configResponse.json()
        setConfig({
          apiKey: apiConfig.telegramToken || '',
          telegramId: apiConfig.telegramChatId || '',
          searchApiToken: apiConfig.searchApiKey || '',
        })
      }

      // Load other data from localStorage as fallback
        const savedResults = localStorage.getItem('results')
        if (savedResults) setSearchResults(JSON.parse(savedResults))

        const savedDomains = localStorage.getItem('domains')
        if (savedDomains) setMonitoredDomains(JSON.parse(savedDomains))

        const savedKeywords = localStorage.getItem('keywords')
        if (savedKeywords) setKeywords(JSON.parse(savedKeywords))

      } catch (error) {
        console.error('Error loading data:', error)
        toast({
          variant: 'destructive',
          title: 'Error',
        description: 'Failed to load configuration. Using local backup.'
      })
      
      // Fallback to localStorage
      try {
        const savedConfig = localStorage.getItem('config')
        if (savedConfig) setConfig(JSON.parse(savedConfig))
      } catch (localError) {
        console.error('Error loading local config:', localError)
      }
    }
  }

  const handleLogin = (data: AdminData) => {
    setIsAuthenticated(true)
    localStorage.setItem('isAdminAuthenticated', 'true')
    toast({ title: 'Login Successful' })
  }

  const handleLogout = () => {
    setIsAuthenticated(false)
    localStorage.removeItem('isAdminAuthenticated')
    toast({ title: 'Logged Out' })
  }

  const runCheck = async (domain: string) => {
    if (!domain) {
        toast({ variant: 'destructive', title: 'Error', description: 'Please enter a domain.' })
        return
    }
    if (keywords.length === 0) {
        toast({ variant: 'destructive', title: 'Error', description: 'Please add at least one keyword.' })
        return
    }
    if (!config.searchApiToken || config.searchApiToken.split(/[\n,]+/).map(s => s.trim()).filter(Boolean).length === 0) {
        toast({ variant: 'destructive', title: 'Error', description: 'SearchAPI.io token(s) are not configured.' })
        setActiveTab('configuration')
        return
    }

    setLoading(true)
    try {
        const apiConfig = {
            // Allow multiple tokens separated by comma/newline; server handles splitting & fallback
            searchApiKey: config.searchApiToken,
            telegramToken: config.apiKey,
            telegramChatId: config.telegramId,
        }

        const response = await fetch('/api/check', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': 'Bearer admin-session-token'
            },
            body: JSON.stringify({ domain, keywords, config: apiConfig }),
        });

        if (!response.ok) {
            const errorData = await response.json()
            throw new Error(errorData.error || 'Check failed')
        }

        const data = await response.json()
        console.log('Check response:', data)
        
        const newMatches = data.matches.map((match: any) => ({ 
          ...match, 
          id: crypto.randomUUID(), 
          domain, 
          timestamp: new Date().toISOString(),
          url: match.link // Ensure url field exists for compatibility
        }))
        
        const updatedResults = [...newMatches, ...searchResults];
        setSearchResults(updatedResults)
        localStorage.setItem('results', JSON.stringify(updatedResults))

        if (newMatches.length > 0) {
            toast({
                variant: 'destructive',
                title: 'Alert!',
                description: `Found ${newMatches.length} suspicious results on ${domain}.`,
            })
        } else {
            toast({
                title: 'Check Complete',
                description: `No suspicious keywords found on ${domain}.`,
            })
        }
    } catch (error: any) {
        console.error('Error running check:', error)
        toast({ variant: 'destructive', title: 'Error', description: error.message || 'An unknown error occurred.' })
    } finally {
        setLoading(false)
    }
  }

  const addDomainToMonitoring = () => {
    if (!domainInput || !domainInput.trim()) {
        toast({ variant: 'destructive', title: 'Error', description: 'Please enter a domain.' })
        return
    }
    const domain = domainInput.trim()
    if (monitoredDomains.some(d => d.domain === domain)) {
        toast({ variant: 'destructive', title: 'Error', description: 'This domain is already being monitored.' })
        return
    }

    const newDomain: MonitoredDomain = {
        id: crypto.randomUUID(),
        domain,
        addedAt: new Date().toISOString(),
        active: true,
        monitoringIntervalHours: monitoringInterval,
    }
    const updatedDomains = [...monitoredDomains, newDomain]
    setMonitoredDomains(updatedDomains)
    localStorage.setItem('domains', JSON.stringify(updatedDomains))
    toast({ title: 'Success', description: `${domain} added to monitoring.` })
    setDomainInput('')
  }

  const handleAddKeyword = () => {
    if (!newKeyword || !newKeyword.trim()) {
      toast({ variant: 'destructive', title: 'Error', description: 'Please enter a keyword.' })
      return
    }

    // Split by comma, semicolon, or newline, trim and dedupe
    const parts = newKeyword
      .split(/[;,\n]+/)
      .map(k => k.trim())
      .filter(Boolean)

    if (parts.length === 0) {
      toast({ variant: 'destructive', title: 'Error', description: 'Please enter a valid keyword.' })
      return
    }

    const existing = new Set(keywords.map(k => k.toLowerCase()))
    const toAdd: string[] = []
    const seen = new Set<string>()
    for (const p of parts) {
      const lower = p.toLowerCase()
      if (!existing.has(lower) && !seen.has(lower)) {
        seen.add(lower)
        toAdd.push(p)
      }
    }

    if (toAdd.length === 0) {
      toast({ title: 'No new keywords', description: 'All provided keywords already exist.' })
      setNewKeyword('')
      return
    }

    const updatedKeywords = [...keywords, ...toAdd]
    setKeywords(updatedKeywords)
    localStorage.setItem('keywords', JSON.stringify(updatedKeywords))
    toast({ title: 'Keywords added', description: `Added ${toAdd.length} keyword(s).` })
    setNewKeyword('')
  }

  const handleRemoveKeyword = (keywordToRemove: string) => {
    const updatedKeywords = keywords.filter(k => k !== keywordToRemove)
    setKeywords(updatedKeywords)
    localStorage.setItem('keywords', JSON.stringify(updatedKeywords))
  }

  const removeMonitoredDomain = (domainId: string) => {
    const updatedDomains = monitoredDomains.filter(d => d.id !== domainId)
    setMonitoredDomains(updatedDomains)
    localStorage.setItem('domains', JSON.stringify(updatedDomains))
    toast({ title: 'Success', description: 'Monitored domain removed.' })
  }

  const validateConfig = (): string[] => {
    const errors: string[] = []
    
    if (!config.apiKey.trim()) {
      errors.push('Telegram Bot Token is required')
    } else if (!config.apiKey.includes(':')) {
      errors.push('Telegram Bot Token should be in format: 1234567890:ABCdefGHIjklMNOpqrsTUVwxyz')
    }
    
    if (!config.telegramId.trim()) {
      errors.push('Telegram Chat ID/Username is required')
    }
    
    const tokens = config.searchApiToken
      .split(/[\n,]+/)
      .map(t => t.trim())
      .filter(Boolean)
    if (tokens.length === 0) {
      errors.push('At least one SearchAPI.io token is required')
    }
    
    return errors
  }

  const testTelegramConnection = async () => {
    if (!config.apiKey || !config.telegramId) {
      toast({ 
        variant: 'destructive', 
        title: 'Error', 
        description: 'Please configure Telegram Bot Token and Chat ID first.' 
      })
      return
    }

    try {
      const response = await fetch('/api/test-telegram', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer admin-session-token'
        },
        body: JSON.stringify({
          telegramToken: config.apiKey,
          telegramChatId: config.telegramId
        })
      })

      if (response.ok) {
        setTelegramTested(true)
        toast({ 
          title: 'Success', 
          description: 'Telegram test message sent successfully! Check your Telegram.' 
        })
      } else {
        const errorData = await response.json()
        toast({ 
          variant: 'destructive', 
          title: 'Telegram Test Failed', 
          description: errorData.error || 'Failed to send test message to Telegram.' 
        })
      }
    } catch (error) {
      console.error('Telegram test error:', error)
      toast({ 
        variant: 'destructive', 
        title: 'Error', 
        description: 'Failed to test Telegram connection.' 
      })
    }
  }

  const handleSaveConfig = async () => {
    // Validate configuration
    const errors = validateConfig()
    if (errors.length > 0) {
      toast({ 
        variant: 'destructive', 
        title: 'Validation Error', 
        description: errors.join(', ') 
      })
      return
    }

    setIsSavingConfig(true)
    try {
      // Save to API with proper authentication
      const response = await fetch('/api/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer admin-session-token'
        },
        body: JSON.stringify({
          telegramToken: config.apiKey, // Telegram bot token
          telegramChatId: config.telegramId, // Telegram chat ID
          // Store as a single string (comma/newline separated) for backward compatibility
          searchApiKey: config.searchApiToken,
          autoRefreshEnabled: true,
          refreshInterval: 6
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to save configuration')
      }

      // Save to localStorage as backup
    localStorage.setItem('config', JSON.stringify(config))
      
      // Set visual feedback
      setConfigSaved(true)
      setTelegramTested(false) // Reset telegram test status
      toast({ 
        title: 'Success', 
        description: 'Configuration saved successfully! Your Telegram bot is now configured.' 
      })

    } catch (error: any) {
      console.error('Error saving config:', error)
      toast({ 
        variant: 'destructive', 
        title: 'Error', 
        description: error.message || 'Failed to save configuration. Please try again.' 
      })
    } finally {
      setIsSavingConfig(false)
    }
  }

  const filteredResults = searchResults.filter(result => {
    const domainMatch = historyFilterDomain === 'all' || result.domain === historyFilterDomain
    const keywordMatch = !historyFilterKeyword || result.keyword.toLowerCase().includes(historyFilterKeyword.toLowerCase())
    return domainMatch && keywordMatch
  })

  // Enhanced filtering logic
  const enhancedFilteredResults = searchResults.filter(result => {
    const domainMatch = historyFilterDomain === 'all' || result.domain === historyFilterDomain
    const keywordMatch = historyFilterKeyword === 'all' || !historyFilterKeyword || result.keyword.toLowerCase().includes(historyFilterKeyword.toLowerCase())
    
    // Date range filtering
    const resultDate = new Date(result.timestamp)
    const fromDate = historyFilterDateFrom ? new Date(historyFilterDateFrom) : null
    const toDate = historyFilterDateTo ? new Date(historyFilterDateTo + 'T23:59:59') : null
    
    const dateMatch = (!fromDate || resultDate >= fromDate) && (!toDate || resultDate <= toDate)
    
    // Status filtering (all, recent, old)
    let statusMatch = true
    if (historyFilterStatus === 'recent') {
      const now = new Date()
      const diffHours = (now.getTime() - resultDate.getTime()) / (1000 * 60 * 60)
      statusMatch = diffHours <= 24
    } else if (historyFilterStatus === 'old') {
      const now = new Date()
      const diffHours = (now.getTime() - resultDate.getTime()) / (1000 * 60 * 60)
      statusMatch = diffHours > 24
    }
    
    return domainMatch && keywordMatch && dateMatch && statusMatch
  }).sort((a, b) => {
    let comparison = 0
    
    switch (historySortBy) {
      case 'timestamp':
        comparison = new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        break
      case 'domain':
        comparison = a.domain.localeCompare(b.domain)
        break
      case 'keyword':
        comparison = a.keyword.localeCompare(b.keyword)
        break
      case 'title':
        comparison = a.title.localeCompare(b.title)
        break
      default:
        comparison = new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    }
    
    return historySortOrder === 'asc' ? comparison : -comparison
  })

  // Export functions
  const exportToTXT = () => {
    setIsExporting(true)
    try {
      const content = enhancedFilteredResults.map(result => {
        return `Title: ${result.title}
URL: ${result.url}
Domain: ${result.domain}
Keyword: ${result.keyword}
Timestamp: ${new Date(result.timestamp).toLocaleString()}
Snippet: ${result.snippet}
${result.highlightedWords ? `Highlighted Words: ${result.highlightedWords.join(', ')}` : ''}
${'='.repeat(80)}`
      }).join('\n\n')
      
      const blob = new Blob([content], { type: 'text/plain' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `security-results-${new Date().toISOString().split('T')[0]}.txt`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      
      toast({ title: 'Export Successful', description: 'Results exported to TXT file.' })
    } catch (error) {
      toast({ variant: 'destructive', title: 'Export Failed', description: 'Failed to export results.' })
    } finally {
      setIsExporting(false)
    }
  }

  const exportToCSV = () => {
    setIsExporting(true)
    try {
      const headers = ['Title', 'URL', 'Domain', 'Keyword', 'Timestamp', 'Snippet', 'Highlighted Words', 'Image URL']
      const csvContent = [
        headers.join(','),
        ...enhancedFilteredResults.map(result => [
          `"${result.title.replace(/"/g, '""')}"`,
          `"${result.url}"`,
          `"${result.domain}"`,
          `"${result.keyword}"`,
          `"${new Date(result.timestamp).toLocaleString()}"`,
          `"${result.snippet.replace(/"/g, '""')}"`,
          `"${result.highlightedWords ? result.highlightedWords.join('; ') : ''}"`,
          `"${result.imageUrl || ''}"`
        ].join(','))
      ].join('\n')
      
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `security-results-${new Date().toISOString().split('T')[0]}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      
      toast({ title: 'Export Successful', description: 'Results exported to CSV file.' })
    } catch (error) {
      toast({ variant: 'destructive', title: 'Export Failed', description: 'Failed to export results.' })
    } finally {
      setIsExporting(false)
    }
  }

  const exportToXLSX = async () => {
    setIsExporting(true)
    try {
      // For now, we'll export as CSV with .xlsx extension
      // In a real implementation, you would install xlsx library
      const headers = ['Title', 'URL', 'Domain', 'Keyword', 'Timestamp', 'Snippet', 'Highlighted Words', 'Image URL']
      const csvContent = [
        headers.join(','),
        ...enhancedFilteredResults.map(result => [
          `"${result.title.replace(/"/g, '""')}"`,
          `"${result.url}"`,
          `"${result.domain}"`,
          `"${result.keyword}"`,
          `"${new Date(result.timestamp).toLocaleString()}"`,
          `"${result.snippet.replace(/"/g, '""')}"`,
          `"${result.highlightedWords ? result.highlightedWords.join('; ') : ''}"`,
          `"${result.imageUrl || ''}"`
        ].join(','))
      ].join('\n')
      
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `security-results-${new Date().toISOString().split('T')[0]}.xlsx`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      
      toast({ 
        title: 'Export Successful', 
        description: 'Results exported as XLSX (CSV format). Install xlsx library for true Excel format.' 
      })
    } catch (error) {
      console.error('XLSX export error:', error)
      toast({ 
        variant: 'destructive', 
        title: 'Export Failed', 
        description: 'Failed to export results.' 
      })
    } finally {
      setIsExporting(false)
    }
  }

  const clearAllFilters = () => {
    setHistoryFilterDomain('all')
    setHistoryFilterKeyword('all')
    setHistoryFilterDateFrom('')
    setHistoryFilterDateTo('')
    setHistoryFilterStatus('all')
    setHistorySortBy('timestamp')
    setHistorySortOrder('desc')
    setCurrentPage(1) // Reset pagination
  }

  // Reset to first page whenever filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [historyFilterDomain, historyFilterKeyword, historyFilterStatus, historyFilterDateFrom, historyFilterDateTo, historySortBy, historySortOrder])

  // Pagination logic
  const totalPages = Math.ceil(enhancedFilteredResults.length / resultsPerPage)
  const startIndex = (currentPage - 1) * resultsPerPage
  const endIndex = startIndex + resultsPerPage
  const paginatedResults = enhancedFilteredResults.slice(startIndex, endIndex)

  const goToPage = (page: number) => {
    setCurrentPage(page)
  }

  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1)
    }
  }

  const goToPrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1)
    }
  }

  const dashboardStats = {
    totalThreats: searchResults.length,
    threatsByDomain: searchResults.reduce((acc, result) => {
      acc[result.domain] = (acc[result.domain] || 0) + 1
      return acc
    }, {} as Record<string, number>),
    keywordsFrequency: searchResults.reduce((acc, result) => {
      acc[result.keyword] = (acc[result.keyword] || 0) + 1
      return acc
    }, {} as Record<string, number>),
    // New statistics
    totalDomains: new Set(searchResults.map(r => r.domain)).size,
    totalKeywords: new Set(searchResults.map(r => r.keyword)).size,
    recentThreats: searchResults.filter(r => {
      const date = new Date(r.timestamp)
      const now = new Date()
      const diffHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60)
      return diffHours <= 24
    }).length,
    threatTrend: searchResults.reduce((acc, result) => {
      const date = new Date(result.timestamp).toDateString()
      acc[date] = (acc[date] || 0) + 1
      return acc
    }, {} as Record<string, number>)
  }

  // Derived lists for filters (include subdomains from results)
  const uniqueDomains = Array.from(new Set(searchResults.map(r => r.domain))).sort((a, b) => a.localeCompare(b))
  const uniqueKeywords = Array.from(new Set(searchResults.map(r => r.keyword))).sort((a, b) => a.localeCompare(b))

  const chartData = Object.entries(dashboardStats.threatsByDomain).map(([domain, count]) => ({ name: domain, total: count }))
  const keywordChartData = Object.entries(dashboardStats.keywordsFrequency).map(([keyword, count]) => ({ name: keyword, total: count }))
  const trendChartData = Object.entries(dashboardStats.threatTrend).map(([date, count]) => ({ name: date, total: count }))

  // Calculate percentages
  const domainPercentages = Object.entries(dashboardStats.threatsByDomain).map(([domain, count]) => ({
    name: domain,
    total: count,
    percentage: dashboardStats.totalThreats > 0 ? Math.round((count / dashboardStats.totalThreats) * 100) : 0
  }))

  const keywordPercentages = Object.entries(dashboardStats.keywordsFrequency).map(([keyword, count]) => ({
    name: keyword,
    total: count,
    percentage: dashboardStats.totalThreats > 0 ? Math.round((count / dashboardStats.totalThreats) * 100) : 0
  }))

  // Sort by count (descending)
  const sortedDomainData = domainPercentages.sort((a, b) => b.total - a.total)
  const sortedKeywordData = keywordPercentages.sort((a, b) => b.total - a.total)


  if (!isAuthenticated) {
    return <AdminLogin onLogin={handleLogin} />
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <ShieldCheck className="w-8 h-8 text-purple-600" />
              <div>
                <h1 className="text-lg font-semibold text-gray-800">Eye Guard</h1>
                <p className="text-xs text-gray-500">Monitor your website for suspicious keywords</p>
              </div>
              <Badge variant="outline">Admin Access</Badge>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="outline" size="sm" onClick={() => setActiveTab('configuration')}>
                <Settings className="w-4 h-4 mr-2" />
                Configuration
              </Button>
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="monitoring"><Bell className="w-4 h-4 mr-2" />Monitoring</TabsTrigger>
            <TabsTrigger value="dashboard"><BarChart className="w-4 h-4 mr-2" />Dashboard</TabsTrigger>
            <TabsTrigger value="history"><History className="w-4 h-4 mr-2" />Results History</TabsTrigger>
          </TabsList>
          
          <TabsContent value="monitoring" className="mt-6">
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center text-base font-semibold"><SearchIcon className="w-5 h-5 mr-2 text-gray-500" />Domain Input</CardTitle>
                    <CardDescription>Enter the website domain you want to monitor</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                        <div>
                            <Label htmlFor="website-domain" className="text-xs font-semibold">Website Domain</Label>
                            <Input id="website-domain" placeholder="example.com" value={domainInput} onChange={e => setDomainInput(e.target.value)} />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <Label htmlFor="interval" className="text-xs font-semibold">Interval (Hours)</Label>
                                <Select value={String(monitoringInterval)} onValueChange={(val) => setMonitoringInterval(Number(val))}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select interval" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="1">1 Hour</SelectItem>
                                        <SelectItem value="6">6 Hours</SelectItem>
                                        <SelectItem value="12">12 Hours</SelectItem>
                                        <SelectItem value="24">24 Hours</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="flex flex-col justify-end">
                                <Button variant="outline" onClick={addDomainToMonitoring}>
                                    <Bell className="w-4 h-4 mr-2" />
                                    Add to Monitoring
                                </Button>
                            </div>
                        </div>
                        <Button className="w-full bg-gray-700 hover:bg-gray-800" onClick={() => runCheck(domainInput)} disabled={loading}>
                            {loading ? 'Checking...' : 'Run Check Now'}
                        </Button>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center text-base font-semibold"><Clock className="w-5 h-5 mr-2 text-gray-500" />Auto-Monitoring Domains</CardTitle>
                        <CardDescription>Domains that are automatically checked based on your refresh interval</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {monitoredDomains.length > 0 ? (
                            <ul className="space-y-2">
                                {monitoredDomains.map(d => (
                                    <li key={d.id} className="flex justify-between items-center text-sm p-2 rounded-md hover:bg-gray-100">
                                        <div>
                                            <span>{d.domain}</span>
                                            <span className="text-xs text-gray-500 ml-2">({d.monitoringIntervalHours}h)</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Badge variant={d.active ? 'default' : 'secondary'}>{d.active ? 'Active' : 'Inactive'}</Badge>
                                            <Button variant="ghost" size="icon" onClick={() => removeMonitoredDomain(d.id)}>
                                                <Trash2 className="w-4 h-4 text-red-500" />
                                            </Button>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-sm text-gray-500 text-center py-4">No domains configured for auto-monitoring. Add a domain above.</p>
                        )}
                    </CardContent>
                </Card>
              </div>
              <Card>
                <CardHeader>
                    <CardTitle className="flex items-center text-base font-semibold"><AlertTriangle className="w-5 h-5 mr-2 text-gray-500" />Keywords to Monitor</CardTitle>
                    <CardDescription>Manage the list of suspicious keywords</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex space-x-2 mb-4">
                        <Input placeholder="Add new keyword (use comma for multiple)" value={newKeyword} onChange={e => setNewKeyword(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAddKeyword()} />
                        <Button size="icon" className="bg-gray-800 hover:bg-gray-900" onClick={handleAddKeyword}><Plus className="w-4 h-4" /></Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {keywords.map(k => (
                            <Badge key={k} variant="outline" className="flex items-center gap-2 text-xs bg-gray-100">
                                {k}
                                <button onClick={() => handleRemoveKeyword(k)} className="rounded-full hover:bg-gray-300 p-0.5">
                                    <Trash2 className="w-3 h-3" />
                                </button>
                            </Badge>
                        ))}
                    </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="dashboard" className="mt-6">
            {/* Enhanced Statistics Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
                <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200 dashboard-card">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-red-800">Total Threats</CardTitle>
                        <div className="p-2 bg-red-200 rounded-full">
                            <AlertTriangle className="h-4 w-4 text-red-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-red-800 stat-number">{dashboardStats.totalThreats}</div>
                        <p className="text-xs text-red-600 mt-1">Suspicious results detected</p>
                        {dashboardStats.recentThreats > 0 && (
                            <p className="text-xs text-red-500 mt-1">+{dashboardStats.recentThreats} in last 24h</p>
                        )}
                    </CardContent>
                </Card>
                
                <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200 dashboard-card">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-blue-800">Active Domains</CardTitle>
                        <div className="p-2 bg-blue-200 rounded-full">
                            <ShieldCheck className="h-4 w-4 text-blue-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-blue-800 stat-number">{monitoredDomains.length}</div>
                        <p className="text-xs text-blue-600 mt-1">Under active monitoring</p>
                        <p className="text-xs text-blue-500 mt-1">{dashboardStats.totalDomains} domains affected</p>
                    </CardContent>
                </Card>
                
                <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200 dashboard-card">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-purple-800">Keywords</CardTitle>
                        <div className="p-2 bg-purple-200 rounded-full">
                            <SearchIcon className="h-4 w-4 text-purple-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-purple-800 stat-number">{keywords.length}</div>
                        <p className="text-xs text-purple-600 mt-1">In monitoring list</p>
                        <p className="text-xs text-purple-500 mt-1">{dashboardStats.totalKeywords} unique found</p>
                    </CardContent>
                </Card>
                
                <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200 dashboard-card">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-green-800">Security Score</CardTitle>
                        <div className="p-2 bg-green-200 rounded-full">
                            <ShieldCheck className="h-4 w-4 text-green-600" />
            </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-green-800 stat-number">
                            {
                              (
                                dashboardStats.totalThreats === 0
                                  ? 100
                                  : Math.max(
                                      0,
                                      100 - Math.min(100, Math.round((dashboardStats.totalThreats / 10) * 100))
                                    )
                              )
                            }%
                        </div>
                        <p className="text-xs text-green-600 mt-1">Overall security</p>
                        <p className="text-xs text-green-500 mt-1">
                            {dashboardStats.totalThreats === 0 ? 'No threats detected' : 
                             `${dashboardStats.totalThreats} threats found`}
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Enhanced Charts Section */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-6">
                {/* Threats by Domain Chart */}
                <Card className="lg:col-span-2 dashboard-card">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                            Threats by Domain
                        </CardTitle>
                        <CardDescription>Distribution of threats across monitored domains</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {sortedDomainData.length > 0 ? (
                            <div className="space-y-4">
                                <ResponsiveContainer width="100%" height={300}>
                                    <RechartsBarChart data={sortedDomainData}>
                                        <XAxis 
                                            dataKey="name" 
                                            stroke="#888888" 
                                            fontSize={12} 
                                            tickLine={false} 
                                            axisLine={false}
                                            angle={-45}
                                            textAnchor="end"
                                            height={80}
                                        />
                                        <YAxis 
                                            stroke="#888888" 
                                            fontSize={12} 
                                            tickLine={false} 
                                            axisLine={false} 
                                            tickFormatter={(value) => `${value}`} 
                                        />
                                        <RechartsBar 
                                            dataKey="total" 
                                            fill="#ef4444" 
                                            radius={[4, 4, 0, 0]}
                                            className="fill-red-500"
                                        />
                            </RechartsBarChart>
                        </ResponsiveContainer>
                                
                                {/* Domain Statistics */}
                                <div className="grid grid-cols-2 gap-4 mt-4">
                                    {sortedDomainData.slice(0, 4).map((item, index) => (
                                        <div key={item.name} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                            <div>
                                                <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
                                                <p className="text-xs text-gray-500">{item.total} threats</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-lg font-bold text-red-600">{item.percentage}%</p>
                                                <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                                                    <div 
                                                        className="h-full bg-red-500 rounded-full progress-bar" 
                                                        style={{ width: `${item.percentage}%` }}
                                                    ></div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="flex items-center justify-center h-64 text-gray-500">
                                <div className="text-center">
                                    <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                                    <p>No threats detected yet</p>
                                    <p className="text-sm">Run a check to see results here</p>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Keyword Analysis */}
                <Card className="dashboard-card">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                            Keyword Analysis
                        </CardTitle>
                        <CardDescription>Most detected keywords</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {sortedKeywordData.length > 0 ? (
                        <div className="space-y-4">
                                {sortedKeywordData.slice(0, 6).map((item, index) => (
                                    <div key={item.name} className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-medium text-gray-900 truncate">{item.name}</span>
                                            <span className="text-sm font-bold text-purple-600">{item.total}</span>
                                        </div>
                                        <div className="w-full bg-gray-200 rounded-full h-2">
                                            <div 
                                                className="bg-gradient-to-r from-purple-400 to-purple-600 h-2 rounded-full progress-bar" 
                                                style={{ width: `${item.percentage}%` }}
                                            ></div>
                                        </div>
                                        <div className="flex justify-between text-xs text-gray-500">
                                            <span>{item.percentage}% of total</span>
                                            <span>#{index + 1} most common</span>
                                        </div>
                                </div>
                            ))}
                                
                                {sortedKeywordData.length > 6 && (
                                    <div className="pt-2 border-t">
                                        <p className="text-xs text-gray-500 text-center">
                                            +{sortedKeywordData.length - 6} more keywords
                                        </p>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="flex items-center justify-center h-48 text-gray-500">
                                <div className="text-center">
                                    <SearchIcon className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                                    <p className="text-sm">No keywords found</p>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Threat Trend & Additional Stats */}
            <div className="grid gap-6 md:grid-cols-2">
                {/* Threat Trend Chart */}
                <Card className="dashboard-card">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                            Threat Trend (Last 7 Days)
                        </CardTitle>
                        <CardDescription>Daily threat detection pattern</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {trendChartData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={250}>
                                <RechartsBarChart data={trendChartData}>
                                    <XAxis 
                                        dataKey="name" 
                                        stroke="#888888" 
                                        fontSize={11} 
                                        tickLine={false} 
                                        axisLine={false}
                                    />
                                    <YAxis 
                                        stroke="#888888" 
                                        fontSize={11} 
                                        tickLine={false} 
                                        axisLine={false} 
                                        tickFormatter={(value) => `${value}`} 
                                    />
                                    <RechartsBar 
                                        dataKey="total" 
                                        fill="#3b82f6" 
                                        radius={[4, 4, 0, 0]}
                                        className="fill-blue-500"
                                    />
                                </RechartsBarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-48 text-gray-500">
                                <div className="text-center">
                                    <BarChart className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                                    <p className="text-sm">No trend data available</p>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Quick Statistics */}
                <Card className="dashboard-card">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                            Quick Statistics
                        </CardTitle>
                        <CardDescription>Key security metrics</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-green-200 rounded-full">
                                        <ShieldCheck className="h-4 w-4 text-green-600" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-gray-900">Active Monitoring</p>
                                        <p className="text-xs text-gray-500">{monitoredDomains.length} domains</p>
                                    </div>
                                </div>
                                <Badge variant="secondary" className="bg-green-100 text-green-800">
                                    Active
                                </Badge>
                            </div>

                            <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-blue-200 rounded-full">
                                        <Clock className="h-4 w-4 text-blue-600" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-gray-900">Recent Activity</p>
                                        <p className="text-xs text-gray-500">Last 24 hours</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-lg font-bold text-blue-600">{dashboardStats.recentThreats}</p>
                                    <p className="text-xs text-blue-500">threats</p>
                                </div>
                            </div>

                            <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-purple-200 rounded-full">
                                        <SearchIcon className="h-4 w-4 text-purple-600" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-gray-900">Unique Keywords</p>
                                        <p className="text-xs text-gray-500">Detected in results</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-lg font-bold text-purple-600">{dashboardStats.totalKeywords}</p>
                                    <p className="text-xs text-purple-500">keywords</p>
                                </div>
                            </div>

                            <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-orange-200 rounded-full">
                                        <AlertTriangle className="h-4 w-4 text-orange-600" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-gray-900">Threat Density</p>
                                        <p className="text-xs text-gray-500">Per domain average</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-lg font-bold text-orange-600">
                                        {dashboardStats.totalDomains > 0 ? 
                                         Math.round(dashboardStats.totalThreats / dashboardStats.totalDomains) : 0}
                                    </p>
                                    <p className="text-xs text-orange-500">avg/threat</p>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
          </TabsContent>

          <TabsContent value="history" className="mt-6">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <History className="w-5 h-5" />
                        Results History
                        <Badge variant="secondary" className="ml-2">
                            {enhancedFilteredResults.length} results
                        </Badge>
                    </CardTitle>
                    <CardDescription>Filter and review past security alerts with advanced options.</CardDescription>
                </CardHeader>
                <CardContent>
                    {/* Enhanced Filter Section */}
                    <div className="space-y-3 mb-6 p-4 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl border border-gray-200 shadow-sm">
                        <div className="flex items-center gap-2 mb-3">
                            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                            <h3 className="text-sm font-semibold text-gray-700">Advanced Filters</h3>
                            <Badge variant="outline" className="ml-auto text-xs">
                                {enhancedFilteredResults.length} results found
                            </Badge>
                        </div>
                        
                        {/* Main Filters Row - Compact and Aligned */}
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                            <div className="space-y-1 md:col-span-2">
                                <Label htmlFor="filter-domain" className="text-xs font-medium text-gray-600">Domain</Label>
                            <Select value={historyFilterDomain} onValueChange={(v) => { setHistoryFilterDomain(v); setCurrentPage(1) }}>
                                    <SelectTrigger className="w-full h-7 bg-white border-gray-300 hover:border-gray-400 focus:border-blue-500 text-xs">
                                        <SelectValue placeholder="All Domains" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Domains</SelectItem>
                                    {uniqueDomains.map(domain => (
                                        <SelectItem key={domain} value={domain}>{domain}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                            
                            <div className="space-y-1 md:col-span-6 min-w-0">
                                <Label htmlFor="filter-keyword" className="text-xs font-medium text-gray-600">Keyword</Label>
                                <Select value={historyFilterKeyword || 'all'} onValueChange={(v) => { setHistoryFilterKeyword(v); setCurrentPage(1) }}>
                                    <SelectTrigger className="w-full h-7 bg-white border-gray-300 hover:border-gray-400 focus:border-blue-500 text-xs">
                                        <SelectValue placeholder="All Keywords" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Keywords</SelectItem>
                                        {uniqueKeywords.map(k => (
                                            <SelectItem key={k} value={k}>{k}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                        </div>
                            
                            <div className="space-y-1 md:col-span-2">
                                <Label htmlFor="filter-status" className="text-xs font-medium text-gray-600">Status</Label>
                                <Select value={historyFilterStatus} onValueChange={(v) => { setHistoryFilterStatus(v); setCurrentPage(1) }}>
                                    <SelectTrigger className="w-full h-7 bg-white border-gray-300 hover:border-gray-400 focus:border-blue-500 text-xs">
                                        <SelectValue placeholder="All Results" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Results</SelectItem>
                                        <SelectItem value="recent">Recent (24h)</SelectItem>
                                        <SelectItem value="old">Older (>24h)</SelectItem>
                                    </SelectContent>
                                </Select>
                    </div>
                            
                            <div className="space-y-1 md:col-span-2">
                                <Label htmlFor="sort-by" className="text-xs font-medium text-gray-600">Sort By</Label>
                                <Select value={historySortBy} onValueChange={(v) => { setHistorySortBy(v); setCurrentPage(1) }}>
                                    <SelectTrigger className="w-full h-7 bg-white border-gray-300 hover:border-gray-400 focus:border-blue-500 text-xs">
                                        <SelectValue placeholder="Date & Time" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="timestamp">Date & Time</SelectItem>
                                        <SelectItem value="domain">Domain</SelectItem>
                                        <SelectItem value="keyword">Keyword</SelectItem>
                                        <SelectItem value="title">Title</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        
                        {/* Date Range and Sort Order Row */}
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-gray-200 items-end">
                            <div className="space-y-1 md:col-span-4">
                                <Label htmlFor="date-from" className="text-xs font-medium text-gray-600">Date From</Label>
                                <Input 
                                    id="date-from" 
                                    type="date" 
                                    value={historyFilterDateFrom} 
                                    onChange={e => setHistoryFilterDateFrom(e.target.value)}
                                    className="w-full h-7 bg-white border-gray-300 hover:border-gray-400 focus:border-blue-500 text-xs"
                                />
                            </div>
                            
                            <div className="space-y-1 md:col-span-4">
                                <Label htmlFor="date-to" className="text-xs font-medium text-gray-600">Date To</Label>
                                <Input 
                                    id="date-to" 
                                    type="date" 
                                    value={historyFilterDateTo} 
                                    onChange={e => setHistoryFilterDateTo(e.target.value)}
                                    className="w-full h-7 bg-white border-gray-300 hover:border-gray-400 focus:border-blue-500 text-xs"
                                />
                            </div>
                            
                            <div className="space-y-1 md:col-span-4">
                                <Label className="text-xs font-medium text-gray-600">Sort Order</Label>
                                <Button 
                                    variant="outline" 
                                    onClick={() => setHistorySortOrder(historySortOrder === 'asc' ? 'desc' : 'asc')}
                                    className="w-full h-7 bg-white border-gray-300 hover:border-gray-400 hover:bg-gray-50 text-xs"
                                >
                                    <span className="mr-1 flex items-center">
                                        {historySortOrder === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                                    </span>
                                    {historySortOrder === 'asc' ? 'Ascending' : 'Descending'}
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* Results Count and Export Section */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                        <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1.5">
                                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                <span className="text-sm font-medium text-gray-700">Results Summary</span>
                            </div>
                            <Badge variant="secondary" className="bg-blue-100 text-blue-800 border-blue-200 text-xs">
                                {enhancedFilteredResults.length} of {searchResults.length} total
                            </Badge>
                        </div>
                        
                        <div className="flex flex-wrap gap-1.5">
                            <Button 
                                variant="outline" 
                                size="sm"
                                onClick={exportToTXT} 
                                disabled={isExporting || enhancedFilteredResults.length === 0}
                                className="bg-white border-gray-300 hover:border-gray-400 hover:bg-gray-50 h-7 px-2 text-xs"
                            >
                                {isExporting ? (
                                    <div className="flex items-center gap-1">
                                        <div className="w-3 h-3 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                                        <span className="text-xs">Exporting...</span>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-1">
                                        <span className="text-sm">📄</span>
                                        <span className="text-xs">TXT</span>
                                    </div>
                                )}
                            </Button>
                            
                            <Button 
                                variant="outline" 
                                size="sm"
                                onClick={exportToCSV} 
                                disabled={isExporting || enhancedFilteredResults.length === 0}
                                className="bg-white border-gray-300 hover:border-gray-400 hover:bg-gray-50 h-7 px-2 text-xs"
                            >
                                {isExporting ? (
                                    <div className="flex items-center gap-1">
                                        <div className="w-3 h-3 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                                        <span className="text-xs">Exporting...</span>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-1">
                                        <span className="text-sm">📊</span>
                                        <span className="text-xs">CSV</span>
                                    </div>
                                )}
                            </Button>
                            
                            <Button 
                                variant="outline" 
                                size="sm"
                                onClick={exportToXLSX} 
                                disabled={isExporting || enhancedFilteredResults.length === 0}
                                className="bg-white border-gray-300 hover:border-gray-400 hover:bg-gray-50 h-7 px-2 text-xs"
                            >
                                {isExporting ? (
                                    <div className="flex items-center gap-1">
                                        <div className="w-3 h-3 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                                        <span className="text-xs">Exporting...</span>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-1">
                                        <span className="text-sm">📈</span>
                                        <span className="text-xs">XLSX</span>
                                    </div>
                                )}
                            </Button>
                            
                            {/* Clear History (with confirmation) */}
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button 
                                  variant="destructive" 
                                  size="sm"
                                  className="h-7 px-2 text-xs"
                                >
                                  <Trash2 className="w-3.5 h-3.5 mr-1" />
                                  Clear History
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Clear History</DialogTitle>
                                  <DialogDescription>
                                    Are you sure you want to clear all monitoring results? This action cannot be undone.
                                  </DialogDescription>
                                </DialogHeader>
                                <div className="flex justify-end gap-2 mt-2">
                                  <DialogClose asChild>
                                    <Button variant="outline" size="sm">Cancel</Button>
                                  </DialogClose>
                                  <DialogClose asChild>
                                    <Button 
                                      variant="destructive" 
                                      size="sm"
                                      onClick={() => {
                                        try {
                                          localStorage.setItem('results', '[]')
                                          setSearchResults([])
                                          setCurrentPage(1)
                                          toast({ title: 'Cleared', description: 'All results history deleted.' })
                                        } catch (e) {
                                          toast({ variant: 'destructive', title: 'Error', description: 'Failed to clear history.' })
                                        }
                                      }}
                                    >
                                      Clear All
                                    </Button>
                                  </DialogClose>
                                </div>
                              </DialogContent>
                            </Dialog>

                            <Button 
                                variant="outline" 
                                size="sm"
                                onClick={clearAllFilters}
                                className="hidden"
                            >
                                <div className="flex items-center gap-1">
                                    <span className="text-sm">🗑️</span>
                                    <span className="text-xs">Clear</span>
                                </div>
                            </Button>
                        </div>
                    </div>

                    {/* Results List with Pagination */}
                    <div className="space-y-4">
                        {paginatedResults.length > 0 ? paginatedResults.map((result, index) => (
                            <Card key={result.id} className="hover:shadow-lg transition-all duration-200 border border-gray-200 hover:border-gray-300">
                                <CardContent className="p-4">
                                    <div className="flex gap-3">
                                        {/* Image Preview */}
                                        {result.imageUrl && (
                                            <div className="flex-shrink-0">
                                                <img 
                                                    src={result.imageUrl} 
                                                    alt={result.title}
                                                    className="w-16 h-16 object-cover rounded-lg border border-gray-200 shadow-sm"
                                                    onError={(e) => {
                                                        e.currentTarget.style.display = 'none'
                                                    }}
                                                />
                                        </div>
                                        )}
                                        
                                        {/* Content */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between items-start mb-2">
                                                <div className="space-y-1 flex-1 min-w-0">
                                                    <a 
                                                        href={result.url} 
                                                        target="_blank" 
                                                        rel="noopener noreferrer" 
                                                        className="font-semibold text-blue-600 hover:text-blue-800 hover:underline block truncate text-sm"
                                                        title={result.title}
                                                    >
                                                        {result.title}
                                                    </a>
                                                    <p className="text-xs text-gray-500 truncate font-medium">
                                                        {result.displayedLink || result.url}
                                                    </p>
                                                    <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">{result.snippet}</p>
                                    </div>
                                                <div className="flex flex-col items-end gap-1 ml-3">
                                                    <Badge variant="destructive" className="flex-shrink-0 text-xs px-1.5 py-0.5">
                                                        {result.keyword}
                                                    </Badge>
                                                    <Badge variant="outline" className="text-xs px-1.5 py-0.5 bg-gray-50">
                                                        #{startIndex + index + 1}
                                                    </Badge>
                                        </div>
                                            </div>
                                            
                                            <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
                                                <div className="flex items-center gap-1">
                                                    <ShieldCheck className="w-3 h-3 text-blue-500" />
                                                    <span className="font-medium text-gray-700">{result.domain}</span>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <Clock className="w-3 h-3 text-gray-400" />
                                                    <span className="text-gray-600">{new Date(result.timestamp).toLocaleString()}</span>
                                                </div>
                                            </div>
                                            
                                            {/* Highlighted words if available */}
                                            {result.highlightedWords && result.highlightedWords.length > 0 && (
                                                <div className="flex flex-wrap gap-1 pt-1 border-t border-gray-100">
                                                    <span className="text-xs text-gray-500 mr-1">Keywords found:</span>
                                                    {result.highlightedWords.map((word, wordIndex) => (
                                                        <span 
                                                            key={wordIndex} 
                                                            className="text-xs bg-yellow-100 text-yellow-800 px-1.5 py-0.5 rounded-full border border-yellow-200"
                                                        >
                                                            {word}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        )) : (
                            <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                                <History className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                                <h3 className="text-base font-medium text-gray-600 mb-2">No results found</h3>
                                <p className="text-sm text-gray-500 mb-3">Try adjusting your filter criteria or run a new check</p>
                                <Button 
                                    variant="outline" 
                                    onClick={clearAllFilters}
                                    className="bg-white border-gray-300 hover:border-gray-400 text-xs"
                                >
                                    Clear All Filters
                                </Button>
                    </div>
                        )}
                    </div>

                    {/* Pagination Controls */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-between mt-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-gray-600">
                                    Showing {startIndex + 1} to {Math.min(endIndex, enhancedFilteredResults.length)} of {enhancedFilteredResults.length} results
                                </span>
                            </div>
                            
                            <div className="flex items-center gap-1">
                                <Button 
                                    variant="outline" 
                                    size="sm"
                                    onClick={goToPrevPage}
                                    disabled={currentPage === 1}
                                    className="h-8 w-8 p-0 text-xs"
                                >
                                    ←
                                </Button>
                                
                                {/* Page Numbers */}
                                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                    let pageNum
                                    if (totalPages <= 5) {
                                        pageNum = i + 1
                                    } else if (currentPage <= 3) {
                                        pageNum = i + 1
                                    } else if (currentPage >= totalPages - 2) {
                                        pageNum = totalPages - 4 + i
                                    } else {
                                        pageNum = currentPage - 2 + i
                                    }
                                    
                                    return (
                                        <Button
                                            key={pageNum}
                                            variant={currentPage === pageNum ? "default" : "outline"}
                                            size="sm"
                                            onClick={() => goToPage(pageNum)}
                                            className="h-8 w-8 p-0 text-xs"
                                        >
                                            {pageNum}
                                        </Button>
                                    )
                                })}
                                
                                <Button 
                                    variant="outline" 
                                    size="sm"
                                    onClick={goToNextPage}
                                    disabled={currentPage === totalPages}
                                    className="h-8 w-8 p-0 text-xs"
                                >
                                    →
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="configuration" className="mt-6">
            <Card className={configSaved ? 'border-green-500 bg-green-50/50' : ''}>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Settings className="w-5 h-5" />
                        Configuration
                        {configSaved && (
                            <Badge variant="secondary" className="ml-2 bg-green-100 text-green-800 border-green-200">
                                ✓ Saved
                            </Badge>
                        )}
                    </CardTitle>
                    <CardDescription>Manage API keys and integration settings.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div>
                        <Label htmlFor="telegramToken">Telegram Bot Token</Label>
                        <Input 
                            id="telegramToken" 
                            value={config.apiKey} 
                            onChange={e => setConfig({...config, apiKey: e.target.value})} 
                            placeholder="Enter your Telegram bot token (e.g., 1234567890:ABCdefGHIjklMNOpqrsTUVwxyz)" 
                            className={configSaved ? 'border-green-300 bg-green-50' : ''}
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            Get this from @BotFather on Telegram
                        </p>
                    </div>
                    <div>
                        <Label htmlFor="telegramChatId">Telegram Chat ID / Username</Label>
                        <Input 
                            id="telegramChatId" 
                            value={config.telegramId} 
                            onChange={e => setConfig({...config, telegramId: e.target.value})} 
                            placeholder="@username or chat ID (e.g., @yourusername or 123456789)" 
                            className={configSaved ? 'border-green-300 bg-green-50' : ''}
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            Use numeric chat ID for users. For public channels/groups use @username. Make sure you have started a chat with the bot or added it to the group/channel.
                        </p>
                    </div>
                    <div>
                        <Label htmlFor="searchApiToken">SearchAPI.io Token(s)</Label>
                        <Textarea 
                            id="searchApiToken" 
                            value={config.searchApiToken} 
                            onChange={e => setConfig({...config, searchApiToken: e.target.value})} 
                            placeholder="Enter one or more SearchAPI.io tokens. Separate by comma or new line."
                            className={configSaved ? 'border-green-300 bg-green-50' : ''}
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            Pisahkan beberapa token dengan koma atau baris baru. Dapatkan token dari 
                            <a href="https://searchapi.io" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline"> searchapi.io</a>.
                        </p>
                    </div>
                </CardContent>
                <CardContent className="px-6 pb-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Button 
                                onClick={handleSaveConfig} 
                                disabled={isSavingConfig}
                                className={configSaved ? 'bg-green-600 hover:bg-green-700' : ''}
                            >
                                {isSavingConfig ? (
                                    <div className="flex items-center gap-2">
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                        Saving...
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-2">
                                        {configSaved ? '✓ Configuration Saved' : 'Save Configuration'}
                                    </div>
                                )}
                            </Button>
                            {configSaved && (
                                <>
                                    <Button 
                                        variant="outline" 
                                        onClick={() => setConfigSaved(false)}
                                        className="border-gray-300 text-gray-700 hover:bg-gray-50"
                                    >
                                        Edit Configuration
                                    </Button>
                                    <Button 
                                        variant="outline" 
                                        onClick={testTelegramConnection}
                                        className={`border-blue-300 text-blue-700 hover:bg-blue-50 ${telegramTested ? 'bg-blue-50 border-blue-400' : ''}`}
                                    >
                                        {telegramTested ? '✓ Tested' : 'Test Telegram'}
                                    </Button>
                                </>
                            )}
                        </div>
                        {configSaved && (
                            <div className="flex items-center gap-2 text-green-600">
                                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                                <span className="text-sm font-medium">Configuration saved successfully!</span>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}
