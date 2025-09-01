import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Globe2, ExternalLink, Archive, Clock } from 'lucide-react'
import { SearchResult } from '@/types'

interface MonitoringResultsProps {
  results: SearchResult[]
}

export function MonitoringResults({ results }: MonitoringResultsProps) {
  return (
    <div className="space-y-4">
      {results.length === 0 ? (
        <Card>
          <CardContent className="text-center py-6 text-muted-foreground">
            <div className="mb-2">
              <Globe2 className="w-12 h-12 mx-auto text-muted-foreground/50" />
            </div>
            No monitoring results yet. Run a check to see results.
          </CardContent>
        </Card>
      ) : (
        results.map(result => (
          <Card key={result.id}>
            <CardHeader>
              <div className="flex justify-between">
                <CardTitle className="text-lg font-semibold">
                  <a href={result.link} target="_blank" rel="noopener noreferrer" className="hover:underline">
                    {result.title}
                  </a>
                </CardTitle>
                <Badge 
                  variant={result.highlightedWords?.length ? "destructive" : "outline"}
                  className="ml-2"
                >
                  {result.keyword}
                </Badge>
              </div>
              <CardDescription className="flex items-center gap-2">
                <Globe2 className="w-4 h-4" />
                {result.domain}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="ghost" className="p-0 h-auto">
                      <div className="w-40 h-40 rounded-md overflow-hidden bg-muted hover:opacity-90 transition-opacity cursor-pointer group relative flex items-center justify-center">
                        {result.imageUrl ? (
                          <img 
                            src={result.imageUrl} 
                            alt={result.title}
                            className="w-full h-full object-cover transition-transform group-hover:scale-110"
                          />
                        ) : (
                          <div className="w-full h-full bg-muted flex items-center justify-center p-4">
                            <Globe2 className="w-12 h-12 text-muted-foreground/50" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <ExternalLink className="w-6 h-6 text-white" />
                        </div>
                      </div>
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2">
                        <Globe2 className="w-5 h-5" />
                        {result.title}
                      </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      {result.imageUrl && (
                        <div className="aspect-video relative bg-muted rounded-lg overflow-hidden">
                          <img 
                            src={result.imageUrl} 
                            alt={result.title}
                            className="w-full h-full object-contain"
                          />
                        </div>
                      )}
                      <div className="space-y-2">
                        <h3 className="font-medium">Preview Content:</h3>
                        <div className="p-4 rounded-lg border bg-muted/50">
                          <p className="text-sm text-muted-foreground">{result.snippet}</p>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <h3 className="font-medium">Page Information:</h3>
                        <div className="space-y-1 text-sm">
                          <p><span className="font-medium">Domain:</span> {result.domain}</p>
                          <p><span className="font-medium">Found on:</span> {new Date(result.timestamp).toLocaleString()}</p>
                          <p><span className="font-medium">Keyword:</span> {result.keyword}</p>
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        {result.cachedPageUrl && (
                          <a 
                            href={result.cachedPageUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
                          >
                            <Archive className="w-4 h-4 mr-2" />
                            View Cached
                          </a>
                        )}
                        <a 
                          href={result.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
                        >
                          <ExternalLink className="w-4 h-4 mr-2" />
                          Visit Website
                        </a>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
                <div className="flex-1 space-y-3">
                  <p className="text-sm text-muted-foreground">{result.snippet}</p>
                  {result.highlightedWords && result.highlightedWords.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-destructive">Detected keywords:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {result.highlightedWords.map((word, i) => (
                          <Badge key={i} variant="destructive" className="text-xs">{word}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {new Date(result.timestamp).toLocaleString()}
                    </span>
                    {result.cachedPageUrl && (
                      <a 
                        href={result.cachedPageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-blue-500 hover:underline"
                      >
                        <Archive className="w-3.5 h-3.5" />
                        View Cached
                      </a>
                    )}
                    <a 
                      href={result.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-blue-500 hover:underline ml-auto"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Visit Site
                    </a>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  )
}
