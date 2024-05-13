import { useEffect, useState } from "react"

type WikidataPropery = {
  property: string
  value: string
}

const PropertyDisplay = ({ iri }: { iri: string }) => {
  const [data, setData] = useState<WikidataPropery[]>([])

  useEffect(() => {
    const generateItemQuery = (iri: string) => `
    SELECT DISTINCT ?property ?value WHERE {
        <${iri}> ?propertyUri ?valueUri.
        ?valueUri rdfs:label ?value.
        ?genProp wikibase:directClaim ?propertyUri;
          rdfs:label ?property.
        FILTER((SUBSTR(STR(?propertyUri), 1 , 36 )) = "http://www.wikidata.org/prop/direct/")
        FILTER((LANG(?property)) = "en")
        FILTER((LANG(?value)) = "en")
      }
      ORDER BY (?property)
    `
    const query = generateItemQuery(iri)
    fetchWikidata(query)
  }, [iri])

  const fetchWikidata = async (query: string) => {
    const encodedQuery = encodeURIComponent(query)
    const endpoint = `https://query.wikidata.org/sparql?query=${encodedQuery}&format=json`

    const response = await fetch(endpoint)
    const data = await response.json()
    const propertiesMap = new Map()

    data.results.bindings.forEach((item) => {
      const propName = item?.property?.value || ""
      const propValue = item?.value?.value || ""
      if (!propertiesMap.has(propName)) {
        propertiesMap.set(propName, [])
      }
      propertiesMap.get(propName).push(propValue)
    })

    const groupedProperties = Array.from(
      propertiesMap,
      ([property, value]) => ({
        property,
        value
      })
    )

    setData(groupedProperties)
  }

  return (
    <div className="w-full p-6 bg-gray-100 rounded-lg shadow-lg">
      <p className="text-xl font-semibold mb-4">Properties</p>
      <div className="grid grid-cols-2 gap-4">
        {data.map((property, index) => (
          <div key={index} className="flex flex-col">
            <span className="font-bold">{property.property}:</span>
            {Array.isArray(property.value) ? (
              property.value.map((val, idx) => (
                <span key={idx} className="text-gray-600 ml-2">
                  {val}
                </span>
              ))
            ) : (
              <span className="text-gray-600 ml-2">{property.value}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export default PropertyDisplay
