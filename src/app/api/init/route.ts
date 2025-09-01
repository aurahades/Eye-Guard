import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

const defaultKeywords = [
  'judol',
  'slot', 
  'casino',
  'poker',
  'judi online',
  'togel'
]

export async function POST() {
  try {
    console.log('Starting database initialization...')
    
    // Add default keywords if they don't exist
    for (const keyword of defaultKeywords) {
      const existing = await db.monitoringKeyword.findFirst({
        where: {
          keyword: keyword.toLowerCase()
        }
      })

      if (!existing) {
        await db.monitoringKeyword.create({
          data: {
            keyword: keyword.toLowerCase()
          }
        })
        console.log(`Added default keyword: ${keyword}`)
      }
    }

    // Initialize default config if none exists
    const existingConfig = await db.monitoringConfig.findFirst()
    if (!existingConfig) {
      await db.monitoringConfig.create({
        data: {
          telegramToken: null,
          telegramChatId: null,
          searchApiKey: null,
          autoRefreshEnabled: false,
          refreshInterval: 6
        }
      })
      console.log('Created default configuration')
    }

    console.log('Database initialization completed successfully')
    return NextResponse.json({ 
      message: 'Database initialized successfully' 
    })
  } catch (error) {
    console.error('Initialization error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}