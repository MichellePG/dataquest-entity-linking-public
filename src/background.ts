import { linkText } from "~services/entityLinking"
import {
  cacheEntities,
  getCachedEntities
} from "~entityLinking/sessionCache"
import { fetchEntityMetadata } from "~services/wikidataMetadata"
import { fetchWikipediaMetadata } from "~services/wikipediaMetadata"
import type {
  EntityLinkingMessageRequest,
  EntityLinkingMessageResult,
  EntityMetadataMessageRequest,
  EntityMetadataMessageResult
} from "~types/entityLinking"

const linkTextWithSessionCache = async (
  text: string,
  provider: EntityLinkingMessageRequest["provider"]
) => {
  try {
    const cached = await getCachedEntities(text, provider)

    if (cached !== null) {
      console.log("[Pipeline 2 Cache] HIT")
      return { entities: cached }
    }

    console.log("[Pipeline 2 Cache] MISS")
  } catch (error: unknown) {
    console.warn("[Pipeline 2 Cache] Read failed; using backend")
  }

  const result = await linkText(text, provider)

  try {
    await cacheEntities(text, provider, result.entities)
  } catch (error: unknown) {
    console.warn("[Pipeline 2 Cache] Write failed; result returned")
  }

  return result
}

chrome.runtime.onMessage.addListener(
  (
    message: EntityLinkingMessageRequest,
    _sender,
    sendResponse: (result: EntityLinkingMessageResult) => void
  ) => {
    if (message?.type !== "entity-linking:link") return false

    if (typeof message.text !== "string") {
      sendResponse({ ok: false, error: "Invalid Entity Linking text" })
      return false
    }

    linkTextWithSessionCache(message.text, message.provider)
      .then(({ entities }) => sendResponse({ ok: true, entities }))
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : "Unknown error"
        sendResponse({ ok: false, error: message })
      })

    return true
  }
)

chrome.runtime.onMessage.addListener(
  (
    message: EntityMetadataMessageRequest,
    _sender,
    sendResponse: (result: EntityMetadataMessageResult) => void
  ) => {
    if (message?.type !== "entity-linking:metadata") return false

    if (typeof message.qid !== "string") {
      sendResponse({ ok: false, error: "Invalid Wikidata QID" })
      return false
    }

    fetchEntityMetadata(message.qid)
      .then((metadata) => sendResponse({ ok: true, metadata }))
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : "Unknown error"
        sendResponse({ ok: false, error: message })
      })

    return true
  }
)

type WikipediaMetadataMessageRequest = {
  type: "entity-linking:wikipedia-metadata"
  wikipediaUrl: string
}

chrome.runtime.onMessage.addListener(
  (
    message: WikipediaMetadataMessageRequest,
    _sender,
    sendResponse
  ) => {
    if (message?.type !== "entity-linking:wikipedia-metadata") return false

    if (typeof message.wikipediaUrl !== "string") {
      sendResponse({ ok: false, error: "Invalid Wikipedia URL" })
      return false
    }

    fetchWikipediaMetadata(message.wikipediaUrl)
      .then((metadata) => sendResponse({ ok: true, metadata }))
      .catch((error: unknown) => {
        const message =
          error instanceof Error ? error.message : "Unknown error"
        sendResponse({ ok: false, error: message })
      })

    return true
  }
)

type SparqlBinding = {
  s: { type: string; value: string }
  o: { type: string; value: string }
}
type SparqlResults = {
  head: { vars: string[] }
  results: { bindings: SparqlBinding[] }
}

// Prefix for storage keys - each domain gets its own key
const STORAGE_KEY_PREFIX = "wdqsDomain:"
// Key to store list of all domain keys for cleanup/enumeration
const DOMAIN_INDEX_KEY = "wdqsDomainIndex"
const WDQS_ENDPOINT = "https://query.wikidata.org/sparql"

const QUERY = `
  SELECT DISTINCT ?s ?o WHERE {
    ?s p:P1630/ps:P1630 ?o
  }
`

async function executeSparqlQuery(): Promise<SparqlResults> {
  const params = new URLSearchParams({ query: QUERY, format: "json" })
  const url = `${WDQS_ENDPOINT}?${params.toString()}`

  // In browser context we cannot set User-Agent. Only set Accept.
  const res = await fetch(url, {
    headers: {
      Accept: "application/sparql-results+json, application/json"
    },
    credentials: "omit",
    cache: "no-store"
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`WDQS error ${res.status}: ${text}`)
  }

  return (await res.json()) as SparqlResults
}

function getPrefix(rawUrl: string): string {
  try {
    // Ensure scheme exists so URL parsing is consistent
    let u = rawUrl
    if (!/^https?:\/\//i.test(u)) u = "https://" + u
    const parsed = new URL(u)
    const parts = parsed.hostname.split(".")

    const secondLevelDomains = new Set([
      "co.uk",
      "com.au",
      "gov.uk",
      "ac.uk",
      "org.uk",
      "co.il",
      "co.nz",
      "com.ar"
    ])

    if (
      parts.length >= 3 &&
      secondLevelDomains.has(
        `${parts[parts.length - 2]}.${parts[parts.length - 1]}`
      )
    ) {
      return `${parts[parts.length - 3]}.${parts[parts.length - 2]}.${
        parts[parts.length - 1]
      }`
    } else if (parts.length >= 2) {
      return `${parts[parts.length - 2]}.${parts[parts.length - 1]}`
    } else {
      return "other"
    }
  } catch {
    return "other"
  }
}

function groupUrls(
  data: SparqlResults
): Record<string, Array<[string, string]>> {
  const urlDict: Record<string, Array<[string, string]>> = {}
  for (const item of data.results.bindings) {
    const identifier = item.s.value
    const url = item.o.value
    const prefix = getPrefix(url)
    if (!urlDict[prefix]) urlDict[prefix] = []
    urlDict[prefix].push([identifier, url])
  }
  return urlDict
}

/**
 * Clear old domain data before storing new data
 */
async function clearOldDomainData(): Promise<void> {
  try {
    // Get existing domain index
    const result = await chrome.storage.local.get(DOMAIN_INDEX_KEY)
    const existingDomains = result[DOMAIN_INDEX_KEY] as string[] | undefined

    if (existingDomains && existingDomains.length > 0) {
      // Create keys to remove
      const keysToRemove = existingDomains.map(
        (domain) => `${STORAGE_KEY_PREFIX}${domain}`
      )
      keysToRemove.push(DOMAIN_INDEX_KEY)

      // Remove all old domain data and index
      await chrome.storage.local.remove(keysToRemove)
      console.log(`[WDQS] Cleared ${existingDomains.length} old domain entries`)
    }

    // Also try to remove the old single-key storage if it exists
    await chrome.storage.local.remove("wdqsDomainMap")
  } catch (err) {
    console.error("[WDQS] Error clearing old data:", err)
  }
}

/**
 * Store data in smaller chunks by domain
 */
async function storeDomainData(
  grouped: Record<string, Array<[string, string]>>
): Promise<void> {
  // Clear old data first
  await clearOldDomainData()

  const domains = Object.keys(grouped)
  const storageData: Record<string, unknown> = {}

  // Create storage entries for each domain
  for (const domain of domains) {
    const storageKey = `${STORAGE_KEY_PREFIX}${domain}`
    storageData[storageKey] = grouped[domain]
  }

  // Add the domain index
  storageData[DOMAIN_INDEX_KEY] = domains

  // Store all data
  await chrome.storage.local.set(storageData)

  console.log(
    `[WDQS] Stored ${domains.length} domain groups with ${Object.values(
      grouped
    ).reduce((sum, arr) => sum + arr.length, 0)} total mappings`
  )
}

/**
 * Get formatter URLs for a specific domain
 */
async function getFormatterUrlsForDomain(
  domain: string
): Promise<Array<[string, string]> | null> {
  const storageKey = `${STORAGE_KEY_PREFIX}${domain}`
  const result = await chrome.storage.local.get(storageKey)
  return result[storageKey] || null
}

/**
 * Get all domains that have stored data
 */
async function getAllDomains(): Promise<string[]> {
  const result = await chrome.storage.local.get(DOMAIN_INDEX_KEY)
  return result[DOMAIN_INDEX_KEY] || []
}

/**
 * Get formatter URLs for multiple domains at once
 */
async function getFormatterUrlsForDomains(
  domains: string[]
): Promise<Record<string, Array<[string, string]>>> {
  const storageKeys = domains.map((d) => `${STORAGE_KEY_PREFIX}${d}`)
  const result = await chrome.storage.local.get(storageKeys)

  const output: Record<string, Array<[string, string]>> = {}
  for (const domain of domains) {
    const key = `${STORAGE_KEY_PREFIX}${domain}`
    if (result[key]) {
      output[domain] = result[key]
    }
  }
  return output
}

/**
 * Main routine: fetch, group, store in domain-based chunks
 */
async function buildAndStoreMap() {
  console.log("[WDQS] Starting fetch of formatter URLs...")
  try {
    const data = await executeSparqlQuery()
    const grouped = groupUrls(data)
    await storeDomainData(grouped)

    // Log some statistics
    const domainStats = Object.entries(grouped)
      .map(([domain, urls]) => ({ domain, count: urls.length }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)

    console.log("[WDQS] Top 5 domains by URL count:", domainStats)
  } catch (err) {
    console.error("[WDQS] Failed to build/store map:", err)
  }
}

chrome.runtime.onInstalled.addListener(() => {
  // Do not await top-level; start async work
  buildAndStoreMap().catch((e) => console.error("[WDQS] build error:", e))
})

// Export utility functions for use in other parts of the extension
export {
  getFormatterUrlsForDomain,
  getAllDomains,
  getFormatterUrlsForDomains,
  buildAndStoreMap
}
