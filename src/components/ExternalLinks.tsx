import { useEffect, useState } from "react"

import { extractQID } from "~utils/url"

import ExternalLinkItem from "./ExternalLinkItem"
import LoadingSpinner from "./LoadingSpinner"

type ExternalLink = {
  property: string
  valueuri: string
  url: string
  iconurl?: string
}

const ExternalLinks = ({ iri }: { iri: string }) => {
  const qid = extractQID(iri)
  const [rawData, setRawData] = useState<ExternalLink[]>([]) // To store unsorted data
  const [data, setData] = useState<ExternalLink[]>([]) // To store sorted data
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [favorites, setFavorites] = useState<string[]>([])

  useEffect(() => {
    const savedFavorites = localStorage.getItem("favorites")
    if (savedFavorites) {
      setFavorites(JSON.parse(savedFavorites))
    }
  }, [])

  const generateExternalLinksQuery = (qid: string) => `
    SELECT DISTINCT ?property ?valueuri ?url ?iconurl WHERE {
        wd:${qid} ?propertyUri ?valueuri.
        ?genProp wikibase:directClaim ?propertyUri.
        ?genProp rdfs:label ?property.
        FILTER(substr(str(?propertyUri),1,36)="http://www.wikidata.org/prop/direct/")
        FILTER(LANG(?property) = "en")
        FILTER(substr(str(?valueuri),1,31)!="http://www.wikidata.org/entity/")
        ?genProp wdt:P1630 ?fmt_URL .
        BIND (REPLACE( STR(?fmt_URL), "\\\\$1", ?valueuri ) AS ?url)
        FILTER(BOUND(?url))
        OPTIONAL {
          ?genProp wdt:P2910 ?iconurl
        }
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
      const extractedData: ExternalLink[] = jsonData.results.bindings.map(
        (item) => ({
          property: item?.property?.value || "",
          valueuri: item?.valueuri?.value || "",
          url: item?.url?.value || "",
          iconurl: item?.iconurl?.value || ""
        })
      )
      setRawData(extractedData)
    } catch (error) {
      setError("Failed to fetch external links.")
    } finally {
      setLoading(false)
    }
  }

  // Separate effect for sorting data
  useEffect(() => {
    const sortedData = [...rawData].sort((a, b) => {
      const isAFavorite = favorites.includes(a.property) ? 1 : 0
      const isBFavorite = favorites.includes(b.property) ? 1 : 0
      return isBFavorite - isAFavorite
    })
    setData(sortedData)
  }, [rawData, favorites]) // Only rerun sorting when rawData or favorites change

  useEffect(() => {
    fetchExternalLinks()
  }, [iri]) // Only refetch data when IRI changes

  const toggleFavorite = (property: string) => {
    const updatedFavorites = favorites.includes(property)
      ? favorites.filter((fav) => fav !== property)
      : [...favorites, property]
    setFavorites(updatedFavorites)
    localStorage.setItem("favorites", JSON.stringify(updatedFavorites))
  }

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

  const favoriteItems = data.filter((item) => favorites.includes(item.property))
  const nonFavoriteItems = data.filter(
    (item) => !favorites.includes(item.property)
  )

  return (
    <div className="w-full p-4 bg-gray-50">
      <div className="text-xl font-bold text-center mb-8 text-gray-700">
        External Links
      </div>
      {favoriteItems.length > 0 && (
        <div className="mb-8 p-4 bg-white shadow rounded-lg">
          <div className="text-lg font-semibold mb-4 text-gray-700 text-center">
            Quick Links
          </div>
          <div className="grid grid-cols-1 gap-4">
            {favoriteItems.map((item, index) => (
              <ExternalLinkItem
                key={`fav-${index}`}
                item={item}
                isFavorite={true}
                toggleFavorite={toggleFavorite}
              />
            ))}
          </div>
        </div>
      )}
      <div className="space-y-4">
        {nonFavoriteItems.map((item, index) => (
          <ExternalLinkItem
            key={index}
            item={item}
            isFavorite={false}
            toggleFavorite={toggleFavorite}
          />
        ))}
      </div>
    </div>
  )
}

export default ExternalLinks
