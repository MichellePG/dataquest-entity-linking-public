import { useEffect, useState } from "react"

import { extractQID } from "~utils/url"

import LoadingSpinner from "./LoadingSpinner"

type ExternalLinks = {
  property: string
  valueuri: string
  url: string
}

const ExternalLinks = ({ iri }: { iri: string }) => {
  const qid = extractQID(iri)

  const [data, setData] = useState<ExternalLinks[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const generateExternalLinksQuery = (qid: string) => `
        SELECT DISTINCT ?property ?valueuri ?url WHERE {
            wd:${qid} ?propertyUri ?valueuri.
            ?genProp wikibase:directClaim ?propertyUri.
            ?genProp rdfs:label ?property.
            FILTER(substr(str(?propertyUri),1,36)="http://www.wikidata.org/prop/direct/")
            FILTER(LANG(?property) = "en")
            FILTER(substr(str(?valueuri),1,31)!="http://www.wikidata.org/entity/")
            ?genProp wdt:P1630 ?fmt_URL .
            BIND (REPLACE( STR(?fmt_URL), "\\\\$1", ?valueuri ) AS ?url)
            FILTER(BOUND(?url))
        }
      ORDER BY ASC(?property)
    `

  const fetchExternalLinks = async () => {
    setLoading(true)
    setError("")
    try {
      const query = generateExternalLinksQuery(qid)
      const encodedQuery = encodeURIComponent(query)
      const endpoint = `https://query.wikidata.org/sparql?query=${encodedQuery}&format=json`
      const response = await fetch(endpoint, {
        headers: { Accept: "application/sparql-results+json" }
      })
      const jsonData = await response.json()
      const extractedData: ExternalLinks[] = jsonData.results.bindings.map(
        (item) => ({
          property: item?.property?.value || "",
          valueuri: item?.valueuri?.value || "",
          url: item?.url?.value || ""
        })
      )
      setData(extractedData)
    } catch (error) {
      setError("Failed to fetch external links.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchExternalLinks()
  }, [iri])

  if (loading) {
    return (
      <div className="flex justify-center items-center h-32">
        <LoadingSpinner />
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-lg flex justify-center items-center h-32">
        {error}
      </div>
    )
  }

  return (
    <div className="w-full px-4 py-2">
      <div className="text-lg font-bold text-center mb-4">External Links</div>
      <div className="space-y-2">
        {data.map((item, index) => (
          <div
            key={index}
            className="flex flex-row justify-between items-center border-b pb-2">
            <div className="text-lg font-semibold">{item.property}</div>
            <a
              href={item.url}
              target="_blank"
              rel="noreferrer"
              className="text-blue-500 hover:text-blue-700 underline">
              {item.valueuri}
            </a>
          </div>
        ))}
      </div>
    </div>
  )
}

export default ExternalLinks
