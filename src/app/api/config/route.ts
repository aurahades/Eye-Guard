import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const revalidate = 0

interface ConfigData {
  telegramToken: string
  telegramChatId: string
  searchApiKey: string
  autoRefreshEnabled: boolean
  refreshInterval: number
}

// In-memory storage for config with default values
const defaultConfig: ConfigData = {
  telegramToken: '',
  telegramChatId: '',
  searchApiKey: '',
  autoRefreshEnabled: false,
  refreshInterval: 6
}

let localConfig: ConfigData = { ...defaultConfig }

export async function GET(request: NextRequest) {
  try {
    // Check authorization
    const authHeader = request.headers.get('Authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    return NextResponse.json(localConfig, {
      headers: {
        'Cache-Control': 'no-store',
      }
    })
  } catch (err) {
    const error = err as Error
    console.error('Config fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    // Check authorization
    const authHeader = request.headers.get('Authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    console.log('Received config:', body)

    // Validate and ensure all required fields
    const newConfig: ConfigData = {
      telegramToken: String(body.telegramToken || ''),
      telegramChatId: String(body.telegramChatId || ''),
      searchApiKey: String(body.searchApiKey || ''),
      autoRefreshEnabled: Boolean(body.autoRefreshEnabled),
      refreshInterval: Number(body.refreshInterval) || 6
    }

    // Update local config
    localConfig = newConfig
    console.log('Config saved successfully:', localConfig)
    return NextResponse.json(localConfig, { headers: { 'Cache-Control': 'no-store' } })
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Internal server error'
    console.error('Config save error:', err)
    return NextResponse.json(
      { error: errorMessage },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    )
  }
}
