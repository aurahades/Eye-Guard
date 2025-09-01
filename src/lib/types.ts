export interface MonitoredDomain {
  id: string;
  domain: string;
  addedAt: string;
  active: boolean;
  monitoringIntervalHours: number;
}

export interface SearchResult {
  id: string;
  domain: string;
  url: string;
  title: string;
  snippet: string;
  keyword: string;
  highlightedWords?: string[];
  timestamp: string;
  imageUrl?: string;
  cachedPageUrl?: string;
  source?: string;
  displayedLink?: string;
}

export interface AdminData {
  username: string;
  loginTime: string;
}

