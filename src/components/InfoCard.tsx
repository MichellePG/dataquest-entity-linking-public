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
    <div>
      <h1>InfoCard</h1>
      <p>
        {iri}
        {data?.item}
        {data?.itemLabel}
        {data?.image}
      </p>
    </div>
  )
}

export default InfoCard
