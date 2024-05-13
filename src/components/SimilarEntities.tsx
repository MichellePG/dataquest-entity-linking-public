import wikidataIcon from "data-base64:assets/wikidata-logo.png"
import React, { useEffect, useState } from "react"

import LoadingSpinner from "./LoadingSpinner"

function SimilarEntities({ iri }: { iri: string }) {
  const [similarEntities, setSimilarEntities] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  let url: URL
  try {
    url = new URL(iri)
  } catch (error) {
    return null
  }

  const pathNames = url.pathname.split("/")
  const entity = pathNames.pop()

  const fetchSimilarEntities = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(
        `https://wembedder.toolforge.org/api/most-similar/${entity}`
      )
      if (!response.ok) {
        throw new Error(`No similar entities found for ${entity}`)
      }
      const data = await response.json()
      setSimilarEntities(data.most_similar)
    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSimilarEntities()
  }, [iri])

  if (error) {
    return (
      <div className="text-lg flex justify-center items-center h-32">
        {error}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-32">
        <LoadingSpinner />
      </div>
    )
  }

  return (
    <div className="w-full p-6 bg-gray-100 rounded-lg shadow-lg">
      <p className="text-xl font-semibold mb-4">Similar Entities</p>
      <div className="grid grid-cols-2 gap-4">
        {similarEntities.map((entity, index) => (
          <div key={index} className="flex flex-col items-start">
            <a
              href={`https://www.wikidata.org/wiki/${entity.item}`}
              className="flex items-center text-lg font-semibold hover:text-blue-500 transition-colors"
              target="_blank"
              rel="noopener noreferrer">
              <img
                src={wikidataIcon}
                alt="Wikidata logo"
                className="w-4 h-4 mr-2"
              />
              {entity.item}
            </a>
          </div>
        ))}
      </div>
    </div>
  )
}

export default SimilarEntities
