import { db } from './db'

export async function initializeDatabase() {
  try {
    // Initialize default keywords
    const defaultKeywords = [
      'judol',
      'slot', 
      'casino',
      'poker',
      'judi online',
      'togel'
    ]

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

    console.log('Database initialization completed')
  } catch (error) {
    console.error('Database initialization error:', error)
  }
}