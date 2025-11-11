import { useQuery } from "@tanstack/react-query"
import { useEffect } from "react"

import { Storage } from "@plasmohq/storage"

import useWikidataStore from "~stores/useWikidataStore"
import { extractRawIdsFromUrl, getPrefix, preprocessUrl } from "~utils/url"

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
 * Generate SPARQL query using pre-computed property-rawId pairs
 * This simplified query only handles constraint pattern matching and entity lookup
 */
const generateEntityQuery = (
  propertyRawIdPairs: Array<{ property: string; rawId: string }>
) => {
  // Build VALUES clause for properties and their raw IDs
  const valuesClause = propertyRawIdPairs
    .map(({ property, rawId }) => {
      // Escape quotes in the raw ID
      const escapedId = rawId.replace(/"/g, '\\"')
      return `    (<${property}> "${escapedId}")`
    })
    .join("\n")

  return `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX wikibase: <http://wikiba.se/ontology#>

  SELECT DISTINCT ?entityLabel ?entity ?property WHERE {
  hint:Query hint:optimizer "None".
  VALUES (?property ?rawId) {
${valuesClause}
  }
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

  // Extract raw IDs from the URL using formatter patterns (client-side)
  const propertyRawIdPairs = extractRawIdsFromUrl(processedURL, formatterUrls)

  // If no matches found, return empty results
  if (propertyRawIdPairs.length === 0) {
    console.log(
      `[useWikidata] No formatter pattern matches for URL: ${processedURL}`
    )
    return { results: { bindings: [] } }
  }

  console.log(
    `[useWikidata] Found ${propertyRawIdPairs.length} property-rawId matches:`,
    propertyRawIdPairs
  )

  // Generate and execute SPARQL query with pre-computed property-rawId pairs
  const query = generateEntityQuery(propertyRawIdPairs)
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
