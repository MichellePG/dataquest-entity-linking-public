import { useEffect, useState } from "react"

import { extractQID } from "~utils/url"

interface PropertyDisplayProps {
  iri: string
  property?: string
}

interface ValueObject {
  value: string
  url?: string
}

interface PropertyObject {
  property: string
  value: ValueObject[]
  hasClickableURL?: boolean
}

const PropertyDisplay = ({ iri, property }: PropertyDisplayProps) => {
  const [data, setData] = useState<PropertyObject[]>([])
  const [collapsed, setCollapsed] = useState<{ [key: string]: boolean }>({})

  const cleanedProperty = extractQID(property)
  const qid = extractQID(iri)

  const generateItemQuery = (iri: string, property?: string) => {
    // if a property is passed, then we want to filter by that property

    if (property) {
      return `
      SELECT DISTINCT ?property ?value (REPLACE(?imdbURL, "\\\\$1", ?imdbID) AS ?clickableURL) WHERE {
        wd:${qid} ?propertyUri ?castMemberUri.
        ?castMemberUri rdfs:label ?value.
        OPTIONAL {
            ?castMemberUri wdt:${cleanedProperty} ?imdbID.
            wd:${cleanedProperty} wdt:P1630 ?imdbURL.
        }
        ?genProp wikibase:directClaim ?propertyUri;
                 rdfs:label ?property.
        FILTER((SUBSTR(STR(?propertyUri), 1, 36)) = "http://www.wikidata.org/prop/direct/")
        FILTER((LANG(?property)) = "en")
        FILTER((LANG(?value)) = "en")
    }
    ORDER BY ?property
      `
    } else {
      return `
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
    }
  }

  useEffect(() => {
    const query = generateItemQuery(iri, property)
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
      const propURL = item?.clickableURL?.value || ""
      if (!propertiesMap.has(propName)) {
        propertiesMap.set(propName, {
          values: [],
          hasClickableURL: false
        })
      }
      propertiesMap
        .get(propName)
        .values.push({ value: propValue, url: propURL })
      if (propURL) {
        propertiesMap.get(propName).hasClickableURL = true
      }
    })

    const groupedProperties = Array.from(
      propertiesMap,
      ([property, { values, hasClickableURL }]) => ({
        property,
        value: values,
        hasClickableURL
      })
    )

    setData(groupedProperties)

    // initally set all properties to be collapsed

    setCollapsed(
      groupedProperties.reduce((acc, curr) => {
        acc[curr.property] = true
        return acc
      }, {})
    )
  }

  const toggleCollapse = (property: string) => {
    setCollapsed((prev) => ({
      ...prev,
      [property]: !prev[property]
    }))
  }

  return (
    <div className="w-full p-6 bg-gray-100 rounded-lg shadow-lg">
      <div className="grid grid-cols-2 gap-4">
        {data.map((property, index) => (
          <div key={index} className="flex flex-col">
            <button
              className="font-bold text-left hover:text-blue-500 transition-colors"
              onClick={() => toggleCollapse(property.property)}
              aria-expanded={!collapsed[property.property]}>
              <span
                className={`inline-block mr-2 transform transition-transform ${
                  collapsed[property.property] ? "rotate-0" : "rotate-90"
                }`}>
                ►
              </span>
              {property.property}
              {property.hasClickableURL && (
                <span className="inline-block text-blue-500 mr-2 ml-1">🔗</span>
              )}
            </button>
            {!collapsed[property.property] &&
              property.value.map((val, idx) => (
                <span
                  key={idx}
                  className="ml-4 mt-1 text-sm text-gray-800 block pl-4 border-l-2 border-gray-300">
                  {val.url ? (
                    <a
                      href={val.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-600 hover:underline hover:text-blue-700 transition-colors">
                      {val.value}
                    </a>
                  ) : (
                    val.value
                  )}
                </span>
              ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export default PropertyDisplay
