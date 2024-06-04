import React, { useEffect, useState } from "react"

import { Storage } from "@plasmohq/storage"

import useWikidataStore from "~stores/useWikidataStore"
import { type WikidataItem } from "~types/types"
import { preprocessUrl } from "~utils/url"

import LoadingSpinner from "./LoadingSpinner"

const EntityDisplay: React.FC<{ pageURL: string }> = ({ pageURL }) => {
  const { entityData, setEntityData } = useWikidataStore()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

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

  useEffect(() => {
    // preprocess the URL

    const processedURL = preprocessUrl(pageURL)
    const query = generateEntityQuery(processedURL)
    fetchWikidata(query)
  }, [pageURL])

  const fetchWikidata = async (query: string) => {
    const encodedQuery = encodeURIComponent(query)
    const endpoint = `https://query.wikidata.org/sparql?query=${encodedQuery}&format=json`

    setLoading(true)
    setError("")

    try {
      const response = await fetch(endpoint, {
        headers: { Accept: "application/sparql-results+json" }
      })

      const jsonData = await response.json()

      const extractedData: WikidataItem[] = jsonData.results.bindings.map(
        (item) => ({
          iri: item.iri.value,
          iriLabel: item.iriLabel.value,
          property: item.prop.value
        })
      )

      // Store the data in the local storage, only if the data is not empty
      if (extractedData.length > 0) {
        setEntityData(extractedData)
        storage.set("wikidata-iri", extractedData)
        // send message to background script to change the icon
        // chrome.runtime.sendMessage({ action: "changeIcon" })
      } else {
        setEntityData([])
      }
    } catch (e) {
      setError(`Failed to fetch data: ${e.message}`)
    } finally {
      setLoading(false)
    }
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto p-5 border rounded-lg shadow mb-2">
        <p className="text-center text-red-500">{error}</p>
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
    <div className="max-w-xl mx-auto p-5 border rounded-lg shadow mb-2">
      {entityData && entityData.length > 0 ? (
        <div className="space-y-4">
          {entityData.map((item, index) => (
            <div key={index} className="bg-gray-100 p-4 rounded-md shadow">
              <p className="font-bold text-lg">{item.iriLabel}</p>
              <a
                href={item.iri}
                className="text-blue-600 hover:text-blue-800"
                target="_blank"
                rel="noopener noreferrer">
                {item.iri}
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
