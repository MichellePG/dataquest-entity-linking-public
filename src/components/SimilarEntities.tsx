import wikidataIcon from "data-base64:assets/wikidata-logo.png"
import React, { useEffect, useState } from "react"

function SimilarEntities({ iri }: { iri: string }) {
  const [similarEntities, setSimilarEntities] = useState([])

  const url = new URL(iri)
  const pathNames = url.pathname.split("/")
  const entity = pathNames.pop()

  const fetchSimilarEntities = async () => {
    const response = await fetch(
      `https://wembedder.toolforge.org/api/most-similar/${entity}`
    )
    const data = await response.json()
    setSimilarEntities(data.most_similar)
  }

  useEffect(() => {
    fetchSimilarEntities()
  }, [iri])

  return (
    <div className="w-full p-6 bg-gray-100 rounded-lg shadow-lg">
      <p className="text-xl font-semibold mb-4">Similar Entities</p>
      <div className="grid grid-cols-2 gap-4">
        {similarEntities.map((entity, index) => (
          <div key={index} className="flex flex-col items-start">
            {/* Flex container for logo and text */}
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
