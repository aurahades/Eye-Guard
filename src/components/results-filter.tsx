import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Globe2, Search, Clock, Trash2, AlertTriangle } from 'lucide-react'
import { SearchResult } from '@/types'

interface ResultsFilterProps {
  searchResults: SearchResult[]
  setSearchResults: (results: SearchResult[]) => void
}

export function ResultsFilter({ searchResults, setSearchResults }: ResultsFilterProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle className="text-lg font-semibold">Filter Results</CardTitle>
            <CardDescription>Filter and manage your monitoring results</CardDescription>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="destructive" className="flex items-center gap-2">
                <Trash2 className="w-4 h-4" />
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
              <div className="flex justify-end gap-3 mt-4">
                <DialogTrigger asChild>
                  <Button variant="outline">Cancel</Button>
                </DialogTrigger>
                <Button
                  variant="destructive"
                  onClick={() => {
                    localStorage.setItem('results', '[]')
                    setSearchResults([])
                  }}
                >
                  Clear All
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Globe2 className="w-4 h-4 text-muted-foreground" />
              <Label>Filter by Domain</Label>
            </div>
            <Select 
              onValueChange={(value) => {
                const filtered = value === 'all' ? 
                  JSON.parse(localStorage.getItem('results') || '[]') :
                  searchResults.filter(r => r.domain === value)
                setSearchResults(filtered)
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select domain" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Domains</SelectItem>
                {Array.from(new Set(searchResults.map(r => r.domain))).map(domain => (
                  <SelectItem key={domain} value={domain}>{domain}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-muted-foreground" />
              <Label>Filter by Keyword</Label>
            </div>
            <Select 
              onValueChange={(value) => {
                const filtered = value === 'all' ? 
                  JSON.parse(localStorage.getItem('results') || '[]') :
                  searchResults.filter(r => r.keyword === value)
                setSearchResults(filtered)
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select keyword" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Keywords</SelectItem>
                {Array.from(new Set(searchResults.map(r => r.keyword))).map(keyword => (
                  <SelectItem key={keyword} value={keyword}>{keyword}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <Label>Filter by Time</Label>
            </div>
            <Select 
              onValueChange={(value) => {
                const now = new Date()
                const allResults = JSON.parse(localStorage.getItem('results') || '[]')
                let filtered = allResults
                
                if (value === 'today') {
                  filtered = allResults.filter(r => {
                    const date = new Date(r.timestamp)
                    return date.toDateString() === now.toDateString()
                  })
                } else if (value === 'week') {
                  const weekAgo = new Date(now.setDate(now.getDate() - 7))
                  filtered = allResults.filter(r => new Date(r.timestamp) >= weekAgo)
                } else if (value === 'month') {
                  const monthAgo = new Date(now.setMonth(now.getMonth() - 1))
                  filtered = allResults.filter(r => new Date(r.timestamp) >= monthAgo)
                }
                
                setSearchResults(filtered)
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select time period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="week">Last 7 Days</SelectItem>
                <SelectItem value="month">Last 30 Days</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex items-center justify-between border-t pt-4 mt-4">
          <div className="text-sm text-muted-foreground">
            Showing {searchResults.length} results
          </div>
          <Button
            variant="outline"
            onClick={() => {
              const allResults = JSON.parse(localStorage.getItem('results') || '[]')
              setSearchResults(allResults)
            }}
            className="flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4" />
            Reset Filters
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
