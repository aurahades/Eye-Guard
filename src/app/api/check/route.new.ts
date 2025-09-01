import { NextRequest, NextResponse } from 'next/server'

interface CheckRequest {
  domain: string
  keywords: string[]
  config: {
    searchApiKey?: string
    searchApiKeys?: string[]
  }
}

interface SearchResult {
  id: string
  timestamp: string
  domain: string
  keyword: string
  title: string
  link: string
  snippet: string
}

async function searchWithAPI(domain: string, keyword: string, apiKey: string): Promise<SearchResult[]> {
  try {
    const query = `site:${domain} ${keyword}`
    const url = `https://www.searchapi.io/api/v1/search?api_key=${apiKey}&engine=google&q=${encodeURIComponent(query)}`
    
    const response = await fetch(url)
    const data = await response.json()
    if ((data as any)?.error) {
      throw new Error(String((data as any).error))
    }
    
    if (!data.organic_results) {
      return []
    }

    return data.organic_results.map((result: any) => ({
      id: Math.random().toString(36).substring(2),
      timestamp: new Date().toISOString(),
      domain,
      keyword,
      title: result.title || '',
      link: result.link || '',
      snippet: result.snippet || ''
    }))
  } catch (error) {
    console.error(`Error searching for "${keyword}" on ${domain}:`, error)
    throw error
  }
}

function parseApiKeys(input?: string | string[]): string[] {
  if (Array.isArray(input)) return input.map(k => k.trim()).filter(Boolean)
  if (!input) return []
  return input
    .split(/[\n,]+/)
    .map(k => k.trim())
    .filter(Boolean)
}

async function searchWithFallback(domain: string, keyword: string, apiKeys: string[]): Promise<SearchResult[]> {
  let lastError: unknown = null
  for (const key of apiKeys) {
    try {
      return await searchWithAPI(domain, keyword, key)
    } catch (err) {
      lastError = err
      continue
    }
  }
  if (lastError) throw lastError
  return []
}

export async function POST(request: NextRequest) {
  try {
    const { domain, keywords, config } = await request.json() as CheckRequest
    const apiKeys = parseApiKeys(config.searchApiKeys ?? config.searchApiKey)

    if (!domain || !keywords || !keywords.length || apiKeys.length === 0) {
      return NextResponse.json(
        { error: 'Missing required parameters' },
        { status: 400 }
      )
    }

    let allResults: SearchResult[] = []

    // Process each keyword
    for (const keyword of keywords) {
      try {
        const results = await searchWithFallback(domain, keyword, apiKeys)
        allResults = [...allResults, ...results]
      } catch {
        // continue if all keys failed for this keyword
      }
      
      // Add a small delay between requests
      await new Promise(resolve => setTimeout(resolve, 1000))
    }

    return NextResponse.json(allResults)

  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Internal server error'
    console.error('Check error:', err)
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}

