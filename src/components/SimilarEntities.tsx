import wikidataIcon from "data-base64:assets/wikidata-logo.png"
import React, { useEffect, useState } from "react"

import LoadingSpinner from "./LoadingSpinner"
import SimilarEntitiesHover from "./SimilarEntitiesHover"

function SimilarEntities({ iri }) {
  const [similarEntities, setSimilarEntities] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  let url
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
      await fetchEntityNames(data.most_similar.map((e) => e.item))
    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchEntityNames = async (entityIds) => {
    const ids = entityIds.join("|")
    const url = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids}&format=json&props=labels&languages=en`
    try {
      const response = await fetch(url)
      const data = await response.json()
      const entitiesWithNames = entityIds.map((id) => ({
        item: id,
        label: data.entities[id].labels.en.value
      }))
      setSimilarEntities(entitiesWithNames)
    } catch (error) {
      setError("Failed to fetch entity names.")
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
          <div key={index} className="relative group">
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
              {entity.label}
            </a>
            <div className="absolute hidden group-hover:block bg-white p-4 shadow-lg rounded-lg mt-2 z-10">
              <SimilarEntitiesHover
                entity={`http://www.wikidata.org/entity/${entity.item}`}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default SimilarEntities
