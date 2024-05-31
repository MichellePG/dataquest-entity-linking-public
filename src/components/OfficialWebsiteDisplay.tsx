import React, { useEffect, useState } from "react"

import { Storage } from "@plasmohq/storage"

import useWikidataStore from "~stores/useWikidataStore"

import LoadingSpinner from "./LoadingSpinner"

type WikidataItem = {
  iri: string
  iriLabel: string
}

const OfficialWebsiteDisplay: React.FC<{ pageURL: string }> = ({ pageURL }) => {
  // const [data, setData] = useState<WikidataItem[]>([])
  const { officialWebsiteData, setOfficialWebsiteData } = useWikidataStore()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const storage = new Storage({ area: "local" })

  useEffect(() => {
    // Function to generate the default SPARQL query with the given URL
    const generateDefaultQuery = (url: string) => `
SELECT ?iri ?iriLabel WHERE {
  VALUES ?uri {
    <${url}>
    <${url.slice(0, -1)}>
  }
  
  ?iri wdt:P2699|wdt:P856|wdt:P854|wdt:P1065|wdt:P1581|wdt:P973|wdt:P8214|wdt:P7014|wdt:P6378|wdt:P7101|wdt:P2888 ?uri .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en" }
}
LIMIT 100
    `

    const query = generateDefaultQuery(pageURL)
    fetchWikidata(query)
  }, [pageURL])

  const fetchWikidata = async (query: string) => {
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

      const extractedData: WikidataItem[] = jsonData.results.bindings.map(
        (item) => ({
          iri: item.iri.value,
          iriLabel: item.iriLabel.value
        })
      )

      // Store the data in the local storage, only if the data is not empty
      if (extractedData.length > 0) {
        setOfficialWebsiteData(extractedData)
        storage.set("wikidata-iri", extractedData)
        // send message to background script to change the icon
        // chrome.runtime.sendMessage({ action: "changeIcon" })
      } else {
        setOfficialWebsiteData([])
      }
    } catch (e) {
      setError(`Failed to fetch data: ${e.message}`)
    } finally {
      setLoading(false)
    }
  }

  //

  if (loading || error || officialWebsiteData.length > 0) {
    return (
      <div className="max-w-xl mx-auto my-10 p-5 border rounded-lg shadow">
        {loading && <LoadingSpinner />}
        {error && <p className="text-center text-red-500">{error}</p>}
        {officialWebsiteData.length > 0 ? (
          <div className="space-y-4">
            {officialWebsiteData.map((item, index) => (
              <div key={index} className="bg-gray-100 p-4 rounded-md shadow">
                <p className="font-bold text-lg">{item.iriLabel}</p>
                <a
                  href={item.iri}
                  className="text-blue-600 hover:text-blue-800"
                  target="_blank"
                  rel="noopener noreferrer">
                  {item.iri}
                </a>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-gray-600">
            No results found for the provided URL.
          </p>
        )}
      </div>
    )
  } else {
    return null
  }
}

export default OfficialWebsiteDisplay
