import { useQuery } from "@tanstack/react-query"
import React, { useEffect } from "react"

import { Storage } from "@plasmohq/storage"

import useWikidataStore from "~stores/useWikidataStore"
import { preprocessUrl } from "~utils/url"

import LoadingSpinner from "./LoadingSpinner"

const EntityDisplay: React.FC<{ pageURL: string }> = ({ pageURL }) => {
  const { setEntityData } = useWikidataStore()
  const storage = new Storage({ area: "local" })

  const generateEntityQuery = (url: string) => `
  PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
  PREFIX wd: <http://www.wikidata.org/entity/>
  PREFIX wdt: <http://www.wikidata.org/prop/direct/>
  PREFIX wikibase: <http://wikiba.se/ontology#>
  SELECT DISTINCT ?iriLabel ?iri ?prop WHERE {
  hint:Query hint:optimizer "None".
  VALUES ( ?test_url ) { ('${url}') }
  {?prop p:P1630/ps:P1630 ?formatter_url0 .}  UNION  {?prop p:P3303/ps:P3303 ?formatter_url0 .}
  BIND (REPLACE(?formatter_url0,"^https://","") AS ?formatter_url1)
  BIND (REPLACE(?formatter_url1,"^http://","") AS ?formatter_url2)
  BIND (REPLACE(?formatter_url2,"^www.","") AS ?formatter_url)
  FILTER (CONTAINS( ?formatter_url, "$1" ) )
  BIND (STRBEFORE( ?formatter_url, "$1" ) AS ?f_url_start )
  BIND (STRAFTER( ?formatter_url, "$1" ) AS ?f_url_end )
  FILTER(STRSTARTS( ?test_url, ?f_url_start ))
  FILTER(STRENDS( ?test_url, ?f_url_end ))
  BIND ( SUBSTR( ?test_url, 1+STRLEN(?f_url_start), STRLEN(?test_url)-STRLEN(?f_url_start)-STRLEN(?f_url_end) ) AS ?id_uncut )
  {?prop p:P1793/ps:P1793 ?regex .}
  UNION
  {?prop p:P2302 ?statement .
   ?statement ?ps wd:Q21502404 .
   ?statement pq:P1793 ?regex .}
  BIND ( REPLACE (?id_uncut, CONCAT("(",?regex,").*"),"$1","i") AS ?id )
  BIND ( LCASE(?id) AS ?lcid)
  ?prop wikibase:directClaim ?propRel .
  {?iri ?propRel ?id .} UNION {?iri ?propRel ?lcid .}
  SERVICE wikibase:label { bd:serviceParam wikibase:language 'en' } .
  }
  ORDER BY ASC(?name)
  `

  const fetchWikidata = async (processedURL: string) => {
    const query = generateEntityQuery(processedURL)
    const encodedQuery = encodeURIComponent(query)
    const endpoint = `https://query.wikidata.org/sparql?query=${encodedQuery}&format=json`
    const response = await fetch(endpoint, {
      headers: { Accept: "application/sparql-results+json" }
    })
    if (!response.ok) {
      throw new Error("Network response was not ok")
    }
    return response.json()
  }

  const { data, error, isLoading } = useQuery({
    queryKey: ["wikidata", pageURL],
    queryFn: () => fetchWikidata(preprocessUrl(pageURL))
  })

  useEffect(() => {
    if (data) {
      const extractedData = data.results.bindings.map((item) => ({
        iri: item.iri.value,
        iriLabel: item.iriLabel.value,
        property: item.prop.value
      }))

      if (extractedData.length > 0) {
        setEntityData(extractedData)
        storage.set("wikidata-iri", extractedData)
      } else {
        setEntityData([])
      }
    }
  }, [data]) // useEffect depends on `data`, so it runs whenever `data` changes

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-32">
        <LoadingSpinner />
      </div>
    )
  }

  if (error) {
    return (
      <div className="error-message">
        {`Failed to fetch data: ${
          error instanceof Error ? error.message : "Unknown error"
        }`}
      </div>
    )
  }

  return (
    <div className="max-w-xl mx-auto p-5 border rounded-lg shadow mb-2">
      {data?.results?.bindings.length > 0 ? (
        <div className="space-y-4">
          {data.results.bindings.map((item, index) => (
            <div key={index} className="bg-gray-100 p-4 rounded-md shadow">
              <p className="font-bold text-lg">{item.iriLabel.value}</p>
              <a
                href={item.iri.value}
                className="text-blue-600 hover:text-blue-800"
                target="_blank"
                rel="noopener noreferrer">
                {item.iri.value}
              </a>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-center text-gray-600">
          No results found for the provided URL.
        </p>
      )}
    </div>
  )
}

export default EntityDisplay
