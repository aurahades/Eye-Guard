// Simple in-memory TTL cache with max size (LRU-ish)

type CacheEntry<V> = { value: V; expiresAt: number }

export class TTLCache<K, V> {
  private store = new Map<K, CacheEntry<V>>()
  constructor(private ttlMs: number, private maxSize = 200) {}

  get(key: K): V | undefined {
    const e = this.store.get(key)
    if (!e) return undefined
    if (Date.now() > e.expiresAt) {
      this.store.delete(key)
      return undefined
    }
    // touch
    this.store.delete(key)
    this.store.set(key, e)
    return e.value
  }

  set(key: K, value: V): void {
    // evict oldest if over size
    if (this.store.size >= this.maxSize) {
      const firstKey = this.store.keys().next().value
      if (firstKey !== undefined) this.store.delete(firstKey)
    }
    this.store.set(key, { value, expiresAt: Date.now() + this.ttlMs })
  }

  has(key: K): boolean {
    return this.get(key) !== undefined
  }
}

// helpers for search caching
export function searchCacheKey(domain: string, keyword: string) {
  return `${domain.toLowerCase()}::${keyword.toLowerCase()}`
}

