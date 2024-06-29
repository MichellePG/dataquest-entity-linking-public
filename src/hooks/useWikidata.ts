import { useQuery } from "@tanstack/react-query"
import { useEffect } from "react"

import { Storage } from "@plasmohq/storage"

import useWikidataStore from "~stores/useWikidataStore"
import { preprocessUrl } from "~utils/url"

const storage = new Storage({ area: "local" })

const generateEntityQuery = (url) => `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX wikibase: <http://wikiba.se/ontology#>

  SELECT DISTINCT ?entityLabel ?entity ?property WHERE {
  hint:Query hint:optimizer "None".
  VALUES (?inputUrl) { ("${url}") }
  { ?property (p:P1630/ps:P1630) ?formatterRaw. }
  UNION
  { ?property (p:P3303/ps:P3303) ?formatterRaw. }
  BIND(REPLACE(?formatterRaw, "^https?://(www\\.)?", "", "i") AS ?formatterUrl)
  BIND(STRBEFORE(?formatterUrl, "$1") AS ?formatterPrefix)
  BIND(STRAFTER(?formatterUrl, "$1") AS ?formatterSuffix)
  FILTER(STRSTARTS(?inputUrl, ?formatterPrefix))
  FILTER(STRENDS(?inputUrl, ?formatterSuffix))
  BIND(REPLACE(?inputUrl, CONCAT("^", ?formatterPrefix, "(.*)", ?formatterSuffix, "$"), "$1") AS ?rawId)
  {
    ?property p:P2302 ?constraint.
    ?constraint ps:P2302 wd:Q21502404;
      pq:P1793 ?idPattern.
  }
  BIND(REPLACE(?rawId, CONCAT("(", ?idPattern, ").*"), "$1", "i") AS ?capturedId)
  ?property wikibase:directClaim ?directClaimProp.
  ?entity ?directClaimProp ?capturedId.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
`

const fetchWikidata = async (processedURL) => {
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

const useWikidata = (pageURL) => {
  const { setEntityData } = useWikidataStore()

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
        chrome.runtime.sendMessage({ action: "changeIcon" })
      } else {
        setEntityData([])
      }
    }
  }, [data, setEntityData])

  return { data, error, isLoading }
}

export default useWikidata
