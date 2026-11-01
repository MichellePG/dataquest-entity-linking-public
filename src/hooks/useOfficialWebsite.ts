import { useEffect, useState } from "react"

import { Storage } from "@plasmohq/storage"

import useWikidataStore from "~stores/useWikidataStore"

const useOfficialWebsite = (pageURL) => {
  const { officialWebsiteData, setOfficialWebsiteData } = useWikidataStore()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const storage = new Storage({ area: "local" })

  useEffect(() => {
    const sanitizeUrl = (rawUrl: string): string | null => {
      try {
        const url = new URL(rawUrl)

        if (!["http:", "https:"].includes(url.protocol)) {
          return null
        }

        url.username = ""
        url.password = ""
        url.search = ""
        url.hash = ""

        return url.href
      } catch {
        return null
      }
    }

    const generateDefaultQuery = (url: string) => {
      const alternativeUrl = url.endsWith("/")
        ? url.slice(0, -1)
        : `${url}/`

      const formatIri = (value: string) =>
        `<${value.replace(/[<>"{}|^`\\\\]/g, (char) =>
          encodeURIComponent(char)
        )}>`

      return `
SELECT ?iri ?iriLabel WHERE {
  VALUES ?uri {
    ${formatIri(url)}
    ${formatIri(alternativeUrl)}
  }
  
  ?iri wdt:P2699|wdt:P856|wdt:P854|wdt:P1065|wdt:P1581|wdt:P973|wdt:P8214|wdt:P7014|wdt:P6378|wdt:P7101|wdt:P2888 ?uri .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en" }
}
LIMIT 100
    `
    }

    const sanitizedUrl = sanitizeUrl(pageURL)

    if (!sanitizedUrl) {
      setOfficialWebsiteData([])
      return
    }

    const query = generateDefaultQuery(sanitizedUrl)
    fetchWikidata(query)
  }, [pageURL])

  const fetchWikidata = async (query) => {
    const encodedQuery = encodeURIComponent(query)
    const endpoint = `https://query.wikidata.org/sparql?query=${encodedQuery}&format=json`

    setLoading(true)
    setError("")

    try {
      const response = await fetch(endpoint, {
        headers: { Accept: "application/sparql-results+json" }
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const jsonData = await response.json()

      const extractedData = jsonData.results.bindings.map((item) => ({
        iri: item.iri.value,
        iriLabel: item.iriLabel.value
      }))

      // Store the data in the local storage, only if the data is not empty
      if (extractedData.length > 0) {
        setOfficialWebsiteData(extractedData)
        storage.set("wikidata-iri", extractedData)
      } else {
        setOfficialWebsiteData([])
      }
    } catch (e) {
      setError(`Failed to fetch data: ${e.message}`)
    } finally {
      setLoading(false)
    }
  }

  return { officialWebsiteData, loading, error }
}

export default useOfficialWebsite
