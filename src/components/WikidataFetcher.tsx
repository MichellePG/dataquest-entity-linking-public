import React, { useEffect, useState } from "react"

const WikidataFetcher = ({ pageURL }) => {
  const genQuery = (url) => `SELECT ?iri ?iriLabel WHERE {
        BIND(URI("${url}") AS ?uri)
        ?iri wdt:P2699|wdt:P856|wdt:P854|wdt:P1065|wdt:P1581|wdt:P973|wdt:P8214|wdt:P7014|wdt:P6378|wdt:P7101|wdt:P2888 ?uri .
        SERVICE wikibase:label { bd:serviceParam wikibase:language "en" }
      }
      LIMIT 100`

  const [query, setQuery] = useState("")
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    setQuery(genQuery(pageURL))
  }, [pageURL])

  const fetchWikidata = async () => {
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
      const extractedData = jsonData.results.bindings.map((item) => {
        return {
          iri: item.iri.value,
          label: item.iriLabel.value
        }
      })
      setData(extractedData)
    } catch (e) {
      setError(`Failed to fetch data: ${e.message}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <textarea
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Your SPARQL query will appear here"
        rows={10}
        style={{ width: "100%" }}
        disabled
      />
      <button onClick={fetchWikidata} disabled={loading || !pageURL}>
        {loading ? "Loading..." : "Fetch Data"}
      </button>
      {error && <p style={{ color: "red" }}>{error}</p>}
      {data && <pre>{JSON.stringify(data, null, 2)}</pre>}
    </div>
  )
}

export default WikidataFetcher
