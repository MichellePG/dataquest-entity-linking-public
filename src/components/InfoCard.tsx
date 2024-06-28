import { IconExternalLink } from "@tabler/icons-react"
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
    <div className="w-full p-6 bg-gray-100 rounded-lg shadow-lg">
      <div className="flex items-start justify-between mb-2">
        <div className="w-1/2 space-y-1">
          <p className="text-xl font-semibold">{data?.item}</p>
          <p className="text-lg text-gray-600">{data?.itemLabel}</p>
          <a
            href={iri}
            target="_blank"
            rel="noreferrer"
            className="flex items-center space-x-2 text-blue-500">
            <span>{iri.split("/").pop()}</span>
            <IconExternalLink size={16} />
          </a>
        </div>
        {data?.image && (
          <div className="w-1/2 flex justify-end items-center">
            <img
              src={data?.image}
              alt="Entity Image"
              className="w-auto h-24 rounded-lg shadow-md"
            />
          </div>
        )}
      </div>
    </div>
  )
}

export default InfoCard
