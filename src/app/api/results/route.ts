import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    const results = await db.monitoringResult.findMany({
      orderBy: {
        timestamp: 'desc'
      },
      take: limit,
      skip: offset
    })

    const formattedResults = results.map(result => ({
      id: result.id,
      timestamp: result.timestamp.toISOString(),
      keyword: result.keyword,
      title: result.title,
      link: result.link,
      snippet: result.snippet,
      domain: result.domain
    }))

    return NextResponse.json(formattedResults)
  } catch (error) {
    console.error('Results fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}