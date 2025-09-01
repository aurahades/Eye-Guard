import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const revalidate = 0
import { db } from '@/lib/db'

interface SearchResult {
  title: string
  link: string
  snippet: string
}

async function searchWithSearchAPIOnce(query: string, apiKey: string): Promise<SearchResult[]> {
  const searchUrl = new URL('https://www.searchapi.io/api/v1/search')
  searchUrl.searchParams.append('engine', 'google')
  searchUrl.searchParams.append('q', query)
  searchUrl.searchParams.append('api_key', apiKey)

  const response = await fetch(searchUrl.toString(), { cache: 'no-store' })
  const data = await response.json()

  if (data?.error) {
    throw new Error(String(data.error))
  }

  return (data.organic_results || []).map((result: any) => ({
    title: result.title || '',
    link: result.link || '',
    snippet: result.snippet || ''
  }))
}

function parseApiKeys(input?: string | string[]): string[] {
  if (Array.isArray(input)) return input.map(k => k.trim()).filter(Boolean)
  if (!input) return []
  return input
    .split(/[\n,]+/)
    .map(k => k.trim())
    .filter(Boolean)
}

async function searchWithSearchAPIFallback(query: string, apiKeys: string[]): Promise<SearchResult[]> {
  let lastError: unknown = null
  for (const key of apiKeys) {
    try {
      return await searchWithSearchAPIOnce(query, key)
    } catch (err) {
      lastError = err
      continue
    }
  }
  if (lastError) throw lastError
  return []
}

async function sendTelegramNotification(
  token: string,
  chatId: string,
  message: string
): Promise<void> {
  try {
    const url = `https://api.telegram.org/bot${token}/sendMessage`
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'HTML'
      })
    })

    if (!response.ok) {
      console.error('Telegram notification failed:', await response.text())
    }
  } catch (error) {
    console.error('Telegram notification error:', error)
  }
}

export async function POST(request: NextRequest) {
  try {
    // Get configuration
    const config = await db.monitoringConfig.findFirst({
      orderBy: {
        createdAt: 'desc'
      }
    })

    if (!config || !config.autoRefreshEnabled || !config.searchApiKey) {
      return NextResponse.json({ 
        message: 'Auto-refresh is disabled or not configured' 
      })
    }
    const apiKeys = parseApiKeys(config.searchApiKey)

    // Get all active domains and keywords
    const domains = await db.monitoredDomain.findMany({
      where: { active: true }
    })

    const keywords = await db.monitoringKeyword.findMany({
      where: { active: true }
    })

    if (!domains.length || !keywords.length) {
      return NextResponse.json({ 
        message: 'No domains or keywords configured for monitoring' 
      })
    }

    const results = []

    // Check each domain for each keyword
    for (const domain of domains) {
      for (const keyword of keywords) {
        const searchQuery = `site:${domain.domain} ${keyword}`
        let searchResults: SearchResult[] = []
        try {
          searchResults = await searchWithSearchAPIFallback(searchQuery, apiKeys)
        } catch {
          // If all keys fail for this query, skip to next
          continue
        }
        
        for (const result of searchResults) {
          // Save to database
          const savedResult = await db.monitoringResult.create({
            data: {
              domain: domain.domain,
              keyword: keyword.keyword,
              title: result.title,
              link: result.link,
              snippet: result.snippet,
              timestamp: new Date()
            }
          })

          results.push({
            id: savedResult.id,
            timestamp: savedResult.timestamp.toISOString(),
            keyword: keyword.keyword,
            title: result.title,
            link: result.link,
            snippet: result.snippet,
            domain: domain.domain
          })

          // Send Telegram notification if configured
          if (config.telegramToken && config.telegramChatId) {
            const message = `
🚨 <b>Security Alert - Auto Check</b>

<b>Domain:</b> ${domain.domain}
<b>Keyword Found:</b> ${keyword.keyword}
<b>Title:</b> ${result.title}
<b>Link:</b> ${result.link}
<b>Snippet:</b> ${result.snippet}

<b>Time:</b> ${new Date().toLocaleString()}
            `.trim()

            await sendTelegramNotification(config.telegramToken, config.telegramChatId, message)
          }
        }
      }
    }

    return NextResponse.json({ 
      message: `Auto-check completed. Found ${results.length} results.`,
      results 
    })
  } catch (error) {
    console.error('Auto-refresh error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
