import { parseLinkResponse } from "~services/entityLinking"
import type {
  EntityLinkingProvider,
  LinkedEntity
} from "~types/entityLinking"

const CACHE_STORAGE_KEY = "dataquestEntityLinkingCacheV1"
const MAX_ENTRIES = 40
const MAX_BYTES = 1024 * 1024

interface CacheEntry {
  entities: LinkedEntity[]
}

type CacheEntries = Record<string, CacheEntry>

const encoder = new TextEncoder()

const getCacheKey = async (
  text: string,
  provider: EntityLinkingProvider
): Promise<string> => {
  const input = encoder.encode(`${provider}\0${text}`)
  const digest = await crypto.subtle.digest("SHA-256", input)

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
}

const isValidEntry = (
  value: unknown,
  textLength: number
): value is CacheEntry => {
  try {
    parseLinkResponse(value, textLength)
    return true
  } catch {
    return false
  }
}

const readEntries = async (): Promise<CacheEntries> => {
  const stored = await chrome.storage.session.get(CACHE_STORAGE_KEY)
  const value = stored[CACHE_STORAGE_KEY]

  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return {}
  }

  return value as CacheEntries
}

let pendingWrite: Promise<void> = Promise.resolve()

export const getCachedEntities = async (
  text: string,
  provider: EntityLinkingProvider
): Promise<LinkedEntity[] | null> => {
  await pendingWrite

  const key = await getCacheKey(text, provider)
  const entries = await readEntries()
  const entry = entries[key]

  if (!isValidEntry(entry, text.length)) return null

  return entry.entities
}

export const cacheEntities = async (
  text: string,
  provider: EntityLinkingProvider,
  entities: LinkedEntity[]
): Promise<void> => {
  const operation = pendingWrite.catch(() => {}).then(async () => {
    const key = await getCacheKey(text, provider)
    const entries = await readEntries()

    // Reinsert the entry so insertion order tracks recent writes.
    delete entries[key]
    entries[key] = { entities }

    while (
      Object.keys(entries).length > MAX_ENTRIES ||
      encoder.encode(JSON.stringify(entries)).byteLength > MAX_BYTES
    ) {
      const oldestKey = Object.keys(entries)[0]
      if (!oldestKey) break

      delete entries[oldestKey]
    }

    await chrome.storage.session.set({
      [CACHE_STORAGE_KEY]: entries
    })
  })

  pendingWrite = operation.catch(() => {})
  await operation
}
