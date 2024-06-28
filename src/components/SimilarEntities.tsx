import React, { useEffect, useState } from "react"

import useWikidataStore from "~stores/useWikidataStore"
import { extractQID } from "~utils/url"

import LoadingSpinner from "./LoadingSpinner"
import SimilarEntitiesHover from "./SimilarEntitiesHover"

function SimilarEntities({ iri }) {
  const [similarEntities, setSimilarEntities] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const { entityData } = useWikidataStore()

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
      const entitiesWithNames = await Promise.all(
        entityIds.map(async (entity) => {
          const label = data.entities[entity].labels.en.value
          return {
            item: entity,
            label: label,
            url: await fetchFormatterURL(entity)
          }
        })
      )
      setSimilarEntities(entitiesWithNames)
    } catch (error) {
      setError("Failed to fetch entity names.")
    }
  }

  const fetchFormatterURL = async (entityID) => {
    const property = extractQID(entityData[0]?.property)

    const query = `
      SELECT ?clickableURL WHERE {
      wd:${entityID} wdt:${property} ?imdbID.                  
      wd:${property} wdt:P1630 ?formatterURL.  
      BIND(REPLACE(?formatterURL, "\\\\$1", ?imdbID) AS ?clickableURL)
      }
    `
    const encodedQuery = encodeURIComponent(query)
    const endpoint = `https://query.wikidata.org/sparql?query=${encodedQuery}&format=json`
    try {
      const response = await fetch(endpoint)
      if (!response.ok) {
        throw new Error("Network response was not ok")
      }
      const data = await response.json()
      return data.results.bindings[0].clickableURL.value
    } catch (error) {
      // fallback to wikidata
      return `https://www.wikidata.org/wiki/${entityID}`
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
      <div className="flex justify-between items-center mb-4">
        <p className="text-xl font-semibold">Similar Entities</p>
        <p className="text-sm">
          Powered by:{" "}
          <a
            href="https://wembedder.toolforge.org/"
            className="text-blue-500 hover:underline"
            target="_blank"
            rel="noopener noreferrer">
            Wembedder
          </a>
        </p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        {similarEntities.map((entity, index) => (
          <div key={index} className="relative group">
            <a
              href={entity.url}
              className="flex items-center text-lg font-semibold hover:text-blue-500 transition-colors"
              target="_blank"
              rel="noopener noreferrer">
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
