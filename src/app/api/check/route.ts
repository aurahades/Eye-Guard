import { NextRequest, NextResponse } from 'next/server'
import { TTLCache, searchCacheKey } from '@/lib/cache'
import { getClientIP, checkRateLimit, sanitizeInput, validateDomain } from '@/lib/security'

export const dynamic = 'force-dynamic'
export const revalidate = 0

interface CheckRequest {
  domain: string
  keywords: string[]
  config: {
    // Can be a single string (optionally comma/newline separated) or an array
    searchApiKey?: string
    searchApiKeys?: string[]
    telegramToken?: string
    telegramChatId?: string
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
  imageUrl?: string
  cachedPageUrl?: string
  highlightedWords?: string[]
  source?: string
  displayedLink?: string
}

async function searchWithAPI(domain: string, keyword: string, apiKey: string): Promise<SearchResult[]> {
  try {
    const query = `site:${domain} ${keyword}`
    const url = `https://www.searchapi.io/api/v1/search?api_key=${apiKey}&engine=google&q=${encodeURIComponent(query)}`
    
    console.log(`Searching for "${keyword}" on ${domain} with URL: ${url}`)
    
    const response = await fetch(url, { cache: 'no-store' })
    
    if (!response.ok) {
      const errorText = await response.text()
      console.error(`SearchAPI error for "${keyword}" on ${domain}:`, {
        status: response.status,
        statusText: response.statusText,
        error: errorText
      })
      throw new Error(`SearchAPI error: ${response.status} ${response.statusText}`)
    }
    
    const data = await response.json()
    if ((data as any)?.error) {
      throw new Error(String((data as any).error))
    }
    console.log(`SearchAPI response for "${keyword}" on ${domain}:`, {
      hasOrganicResults: !!data.organic_results,
      organicResultsCount: data.organic_results?.length || 0,
      searchMetadata: data.search_metadata
    })
    
    if (!data.organic_results || !Array.isArray(data.organic_results)) {
      console.log(`No organic results found for "${keyword}" on ${domain}`)
      return []
    }

    return data.organic_results.map((result: any) => ({
      id: Math.random().toString(36).substring(2),
      timestamp: new Date().toISOString(),
      domain,
      keyword,
      title: result.title || '',
      link: result.link || '',
      snippet: result.snippet || '',
      imageUrl: result.image_url || result.thumbnail || result.favicon || '',
      cachedPageUrl: result.cached_page_url || '',
      highlightedWords: result.highlighted_words || [],
      source: result.source || '',
      displayedLink: result.displayed_link || result.link || ''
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

// 10 minutes TTL cache for search results
const searchCache = new TTLCache<string, SearchResult[]>(10 * 60 * 1000, 300)

async function searchWithFallback(domain: string, keyword: string, apiKeys: string[]): Promise<SearchResult[]> {
  const cacheKey = searchCacheKey(domain, keyword)
  const cached = searchCache.get(cacheKey)
  if (cached) {
    return cached
  }
  let lastError: unknown = null
  for (const key of apiKeys) {
    try {
      const results = await searchWithAPI(domain, keyword, key)
      // Cache even empty arrays to avoid hammering the API
      searchCache.set(cacheKey, results)
      return results
    } catch (err) {
      lastError = err
      // Try next key
      continue
    }
  }
  if (lastError) throw lastError
  return []
}

export async function POST(request: NextRequest) {
  try {
    const { domain, keywords, config } = await request.json() as CheckRequest

    // Basic rate limit by IP
    const ip = getClientIP(request)
    if (!checkRateLimit(ip)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429, headers: { 'Cache-Control': 'no-store' } })
    }

    // Validate and sanitize inputs
    if (!domain || !validateDomain(domain)) {
      return NextResponse.json({ error: 'Invalid domain' }, { status: 400, headers: { 'Cache-Control': 'no-store' } })
    }
    const cleanKeywords = (keywords || []).map(k => sanitizeInput(String(k))).filter(Boolean)
    const apiKeys = parseApiKeys(config.searchApiKeys ?? config.searchApiKey)

    if (!cleanKeywords.length || apiKeys.length === 0) {
      return NextResponse.json(
        { error: 'Missing required parameters' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    let allResults: SearchResult[] = []

    // Process each keyword
    for (const raw of cleanKeywords) {
      const keyword = raw
      try {
        const results = await searchWithFallback(domain, keyword, apiKeys)
        
        // If we found results, send them to Telegram
        if (results.length > 0 && config.telegramToken && config.telegramChatId && config.telegramToken.length > 0 && config.telegramChatId.length > 0) {
          try {
            // Format message for Telegram with better formatting
            const message = results.map(r => (
              `🚨 <b>Security Alert - Keyword Found</b>\n\n` +
              `<b>Domain:</b> ${r.domain}\n` +
              `<b>Keyword:</b> ${r.keyword}\n` +
              `<b>Title:</b> ${r.title}\n` +
              `<b>Link:</b> ${r.link}\n` +
              `<b>Preview:</b> ${r.snippet}\n\n` +
              `<b>Time:</b> ${new Date().toLocaleString()}`
            )).join('\n\n---\n\n')

            // Send to Telegram
            const telegramUrl = `https://api.telegram.org/bot${config.telegramToken}/sendMessage`
            const telegramResponse = await fetch(telegramUrl, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                chat_id: config.telegramChatId,
                text: message,
                parse_mode: 'HTML'
              })
            })

            if (!telegramResponse.ok) {
              console.error('Telegram notification failed:', await telegramResponse.text())
            } else {
              console.log(`Telegram notification sent for ${results.length} results`)
            }
          } catch (error) {
            console.error('Error sending Telegram notification:', error)
          }
        }

        allResults = [...allResults, ...results]
        console.log(`Found ${results.length} results for keyword "${keyword}" on ${domain}`)
        
      } catch (error) {
        console.error(`Error processing keyword "${keyword}" on ${domain}:`, error)
        // Continue with other keywords even if one fails
      }
      
      // Add a small delay between requests to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 1000))
    }

    return NextResponse.json({
      matches: allResults,
      totalFound: allResults.length,
      domain: domain,
      keywordsChecked: keywords,
      timestamp: new Date().toISOString()
    }, { headers: { 'Cache-Control': 'no-store' } })

  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Internal server error'
    console.error('Check error:', err)
    return NextResponse.json(
      { error: errorMessage },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    )
  }
}
