import { Storage } from "@plasmohq/storage"

const storage = new Storage({ area: "local" })

async function callAPI() {
  const response = await fetch("https://jsonplaceholder.typicode.com/todos/1")
  const json = await response.json()
  console.log("Background script", json)
  storage.set("data", json)
}

// Call the API on install

chrome.runtime.onInstalled.addListener(() => {
  callAPI()
})

chrome.runtime.onMessage.addListener((message) => {
  if (message.action === "changeIcon") {
    chrome.action.setIcon(
      {
        path: "/icon-green.png"
      },
      () => {
        console.log("Icon changed")
      }
    )
  }
})

// Reset the icon to default on tab change

chrome.tabs.onActivated.addListener(() => {
  chrome.action.setIcon(
    {
      path: "/icon-normal.png"
    },
    () => {
      console.log("Icon reset to default")
    }
  )
})

type SparqlBinding = {
  s: { type: string; value: string }
  o: { type: string; value: string }
}
type SparqlResults = {
  head: { vars: string[] }
  results: { bindings: SparqlBinding[] }
}

// Key we store the domain -> [[propertyIri, formatterUrl], ...] map under.
const STORAGE_KEY = "wdqsDomainMap"
const WDQS_ENDPOINT = "https://query.wikidata.org/sparql"

// The same SPARQL as your Python example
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
    const identifier = item.s.value // property node (statement subject in your Python)
    const url = item.o.value // formatter URL
    const prefix = getPrefix(url)
    if (!urlDict[prefix]) urlDict[prefix] = []
    urlDict[prefix].push([identifier, url])
  }
  return urlDict
}

/**
 * Main routine: fetch, group, store
 */
async function buildAndStoreMap() {
  console.log("[WDQS] Starting fetch of formatter URLs...")
  try {
    const data = await executeSparqlQuery()
    const grouped = groupUrls(data)
    await chrome.storage.local.set({ [STORAGE_KEY]: grouped })
    console.log(
      `[WDQS] Stored domain map with ${
        Object.keys(grouped).length
      } keys under "${STORAGE_KEY}"`
    )
  } catch (err) {
    console.error("[WDQS] Failed to build/store map:", err)
  }
}

chrome.runtime.onInstalled.addListener(() => {
  // Do not await top-level; start async work
  buildAndStoreMap().catch((e) => console.error("[WDQS] build error:", e))
})
