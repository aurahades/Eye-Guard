export interface Keyword {
  id: string
  text: string
}

export interface SearchResult {
  id: string
  timestamp: string
  keyword: string
  title: string
  link: string
  snippet: string
  domain: string
  imageUrl?: string
  cachedPageUrl?: string
  highlightedWords?: string[]
}

export interface Config {
  telegramToken: string
  telegramChatId: string
  searchApiKey: string
  monitoringInterval: number // in hours
}

export interface MonitoredDomain {
  id: string
  domain: string
  active: boolean
  interval: number
}
