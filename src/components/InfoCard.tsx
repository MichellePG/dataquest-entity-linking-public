import { useEffect, useState } from "react"

type EntityDescription = {
  item: string
  itemLabel: string
  image: string
}

const InfoCard = ({ iri }: { iri: string }) => {
  const [data, setData] = useState<EntityDescription | null>(null)

  useEffect(() => {
    const generateItemQuery = (iri: string) => `
    PREFIX schema: <http://schema.org/>
    SELECT DISTINCT ?itemLabel ?itemDesc ?image WHERE {
	OPTIONAL {<${iri}> rdfs:label ?itemLabel.
	FILTER(LANG(?itemLabel) = "en")}
	OPTIONAL {<${iri}> schema:description ?itemDesc.
	FILTER ( lang(?itemDesc) = "en" )}
    OPTIONAL {
      ?subProperties wdt:P1647* wd:P18.
      ?subProperties wikibase:directClaim ?propertyRel.
      <${iri}> ?propertyRel ?image
    }
    } 
    ORDER BY ASC(xsd:integer(STRAFTER(STR(?subProperties), "P")))
    LIMIT 1
    `
    const query = generateItemQuery(iri)
    fetchWikidata(query)
  }, [iri])

  const fetchWikidata = async (query: string) => {
    const encodedQuery = encodeURIComponent(query)
    const endpoint = `https://query.wikidata.org/sparql?query=${encodedQuery}&format=json`

    const response = await fetch(endpoint)
    const data = await response.json()
    const item = data.results.bindings[0]
    setData({
      item: item?.itemLabel?.value || "",
      itemLabel: item?.itemDesc?.value || "",
      image: item?.image?.value || ""
    })
  }

  return (
    <div className="max-w-xl w-full border border-gray-700 p-4">
      <div className="flex items-start justify-between mt-2">
        <div className="w-1/2">
          <p className="text-sm">{data?.item}</p>
          <p className="text-sm text-gray-500">{data?.itemLabel}</p>
        </div>
        {data?.image && (
          <div className="w-1/2 flex justify-end items-center">
            <img src={data?.image} alt="Entity Image" className="w-auto h-24" />
          </div>
        )}
      </div>
    </div>
  )
}

export default InfoCard
