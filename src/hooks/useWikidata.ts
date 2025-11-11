import { useQuery } from "@tanstack/react-query"
import { useEffect } from "react"

import { Storage } from "@plasmohq/storage"

import useWikidataStore from "~stores/useWikidataStore"
import { getPrefix, preprocessUrl } from "~utils/url"

const storage = new Storage({ area: "local" })

const STORAGE_KEY_PREFIX = "wdqsDomain:"

/**
 * Fetch formatter URLs for the domain of the given URL from chrome.storage
 * @param originalUrl - The original URL with protocol (before preprocessing)
 */
const getFormatterUrlsForUrl = async (
  originalUrl: string
): Promise<Array<[string, string]> | null> => {
  // Get the domain prefix from the original URL
  const domain = getPrefix(originalUrl)
  const storageKey = `${STORAGE_KEY_PREFIX}${domain}`

  // Fetch from chrome.storage.local
  const result = await chrome.storage.local.get(storageKey)
  return result[storageKey] || null
}

/**
 * Generate SPARQL query using pre-seeded formatter URLs
 */
const generateEntityQuery = (
  url: string,
  formatterUrls: Array<[string, string]>
) => {
  // Build VALUES clause for properties and their formatter URLs
  const valuesClause = formatterUrls
    .map(([property, formatterUrl]) => {
      // Escape quotes in the formatter URL
      const escapedUrl = formatterUrl.replace(/"/g, '\\"')
      return `    (<${property}> "${escapedUrl}")`
    })
    .join("\n")

  return `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX wikibase: <http://wikiba.se/ontology#>

  SELECT DISTINCT ?entityLabel ?entity ?property WHERE {
  hint:Query hint:optimizer "None".
  VALUES (?inputUrl) { ("${url}") }
  VALUES (?property ?formatterRaw) {
${valuesClause}
  }
  BIND(REPLACE(?formatterRaw, "^https?://(?:www\\\\.)?", "", "i") AS ?formatterUrl)
  BIND(STRBEFORE(?formatterUrl, "$1") AS ?formatterPrefix)
  BIND(STRAFTER(?formatterUrl, "$1") AS ?formatterSuffix)
  FILTER(STRSTARTS(?inputUrl, ?formatterPrefix))
  FILTER(STRENDS(?inputUrl, ?formatterSuffix))
  BIND(REPLACE(?inputUrl, CONCAT("^", ?formatterPrefix, "(.*)", ?formatterSuffix, "$"), "$1") AS ?rawId)
  {
    ?property p:P2302 ?constraint.
    ?constraint ps:P2302 wd:Q21502404;
      pq:P1793 ?idPattern.
  }
  BIND(REPLACE(?rawId, CONCAT("(", ?idPattern, ").*"), "$1", "i") AS ?capturedId)
  ?property wikibase:directClaim ?directClaimProp.
  ?entity ?directClaimProp ?capturedId.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
`
}

const fetchWikidata = async (originalURL: string, processedURL: string) => {
  // Get formatter URLs for this domain using the original URL
  const formatterUrls = await getFormatterUrlsForUrl(originalURL)

  // If no formatter URLs found, return empty results
  if (!formatterUrls || formatterUrls.length === 0) {
    console.log(
      `[useWikidata] No formatter URLs found for domain: ${getPrefix(
        originalURL
      )}`
    )
    return { results: { bindings: [] } }
  }

  const query = generateEntityQuery(processedURL, formatterUrls)
  const encodedQuery = encodeURIComponent(query)
  const endpoint = `https://query.wikidata.org/sparql?query=${encodedQuery}&format=json`
  const response = await fetch(endpoint, {
    headers: { Accept: "application/sparql-results+json" }
  })
  console.log("Wikidata response:", response)
  if (!response.ok) {
    throw new Error("Network response was not ok")
  }
  return response.json()
}

const useWikidata = (pageURL) => {
  const { setEntityData } = useWikidataStore()

  const { data, error, isLoading } = useQuery({
    queryKey: ["wikidata", pageURL],
    queryFn: () => fetchWikidata(pageURL, preprocessUrl(pageURL))
  })

  useEffect(() => {
    if (data) {
      const extractedData = data.results.bindings.map((item) => ({
        iri: item.entity.value,
        iriLabel: item.entityLabel.value,
        property: item.property.value
      }))

      if (extractedData.length > 0) {
        setEntityData(extractedData)
        storage.set("wikidata-iri", extractedData)
        chrome.runtime.sendMessage({ action: "changeIcon" })
      } else {
        setEntityData([])
      }
    }
  }, [data, setEntityData])

  return { data, error, isLoading }
}

export default useWikidata
