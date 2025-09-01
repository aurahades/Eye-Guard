'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ChartContainer } from '@/components/ui/chart'
import * as RechartsPrimitive from "recharts"
import { AlertCircle, CheckCircle, Ban, PieChart, TrendingUp, BarChart } from 'lucide-react'

interface DashboardProps {
  searchResults: Array<{
    domain: string
    keyword: string
    timestamp: string
  }>
}

export function Dashboard({ searchResults }: DashboardProps) {
  // Calculate statistics
  const totalThreats = searchResults.length
  const threatsLast24h = searchResults.filter(r => {
    const timestamp = new Date(r.timestamp)
    const now = new Date()
    const diffHours = (now.getTime() - timestamp.getTime()) / (1000 * 60 * 60)
    return diffHours <= 24
  }).length

  const threatsLast7d = searchResults.filter(r => {
    const timestamp = new Date(r.timestamp)
    const now = new Date()
    const diffDays = (now.getTime() - timestamp.getTime()) / (1000 * 60 * 60 * 24)
    return diffDays <= 7
  }).length

  // Group threats by domain
  const threatsByDomain = searchResults.reduce((acc, result) => {
    acc[result.domain] = (acc[result.domain] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  // Group threats by keyword
  const threatsByKeyword = searchResults.reduce((acc, result) => {
    acc[result.keyword] = (acc[result.keyword] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  // Group by time (last 7 days)
  const last7Days = new Array(7).fill(0).map((_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - i)
    return date.toISOString().split('T')[0]
  }).reverse()

  const threatsByDay = last7Days.map(day => ({
    name: day,
    count: searchResults.filter(r => r.timestamp.startsWith(day)).length
  }))

  // Calculate threat severity
  const highSeverity = Object.values(threatsByDomain).filter(count => count > 5).length
  const mediumSeverity = Object.values(threatsByDomain).filter(count => count > 2 && count <= 5).length
  const lowSeverity = Object.values(threatsByDomain).filter(count => count <= 2).length

  return (
    <div className="space-y-6">
      {/* Threat Summary Cards */}
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-gradient-to-br from-red-500/10 to-red-600/10">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Threats</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalThreats}</div>
            <p className="text-xs text-muted-foreground mt-1">All detected threats</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-yellow-500/10 to-yellow-600/10">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Last 24 Hours</CardTitle>
            <TrendingUp className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{threatsLast24h}</div>
            <p className="text-xs text-muted-foreground mt-1">Recent threats</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-500/10 to-blue-600/10">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Last 7 Days</CardTitle>
            <PieChart className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{threatsLast7d}</div>
            <p className="text-xs text-muted-foreground mt-1">Weekly total</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-500/10 to-green-600/10">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Threat Severity</CardTitle>
            <Ban className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Badge variant="destructive" className="bg-red-500">{highSeverity}</Badge>
              <Badge variant="secondary" className="bg-yellow-500 text-white">{mediumSeverity}</Badge>
              <Badge variant="secondary" className="bg-green-500 text-white">{lowSeverity}</Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-1">High / Medium / Low</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart className="w-5 h-5 text-blue-500" />
              Daily Threats
            </CardTitle>
            <CardDescription>
              Threat detection trend over the last 7 days
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <ChartContainer
              className="aspect-[4/3]"
              config={{
                threats: {
                  theme: {
                    light: "hsl(215 100% 50% / 0.6)",
                    dark: "hsl(215 100% 50% / 0.6)"
                  }
                }
              }}
            >
              <RechartsPrimitive.AreaChart
                data={threatsByDay}
                margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
              >
                <RechartsPrimitive.CartesianGrid strokeDasharray="3 3" />
                <RechartsPrimitive.XAxis dataKey="name" />
                <RechartsPrimitive.YAxis allowDecimals={false} />
                <RechartsPrimitive.Tooltip />
                <RechartsPrimitive.Area
                  type="monotone"
                  dataKey="count"
                  stroke="#3b82f6"
                  fill="url(#colorCount)"
                />
                <RechartsPrimitive.Tooltip content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-background border rounded-lg shadow-lg p-3">
                        <p className="text-sm font-medium">{label}</p>
                        <p className="text-sm text-muted-foreground">
                          Threats: {payload[0].value}
                        </p>
                      </div>
                    )
                  }
                  return null
                }} />
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
              </RechartsPrimitive.AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="w-5 h-5 text-purple-500" />
              Threats by Keyword
            </CardTitle>
            <CardDescription>
              Distribution of detected threats by keyword
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <ChartContainer
              className="aspect-[4/3]"
              config={{
                keywords: {
                  theme: {
                    light: "hsl(270 100% 50% / 0.6)",
                    dark: "hsl(270 100% 50% / 0.6)"
                  }
                }
              }}
            >
              <RechartsPrimitive.PieChart>
                <RechartsPrimitive.Pie
                  data={Object.entries(threatsByKeyword).map(([name, value]) => ({ name, value }))}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label
                >
                  {Object.entries(threatsByKeyword).map((entry, index) => (
                    <RechartsPrimitive.Cell
                      key={`cell-${index}`}
                      fill={[
                        '#3b82f6',
                        '#8b5cf6',
                        '#ec4899',
                        '#f43f5e',
                        '#f97316',
                        '#a855f7',
                      ][index % 6]}
                    />
                  ))}
                </RechartsPrimitive.Pie>
                <RechartsPrimitive.Tooltip content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-background border rounded-lg shadow-lg p-3">
                        <p className="text-sm font-medium">{payload[0].name}</p>
                        <p className="text-sm text-muted-foreground">
                          Count: {payload[0].value}
                        </p>
                      </div>
                    )
                  }
                  return null
                }} />
                <RechartsPrimitive.Legend />
              </RechartsPrimitive.PieChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
