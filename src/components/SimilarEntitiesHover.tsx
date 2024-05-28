import React, { useEffect, useState } from "react"

function SimilarEntitiesHover({ entity }) {
  const [details, setDetails] = useState({ label: "", desc: "", image: "" })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const fetchDetails = async () => {
    setLoading(true)
    const query = `
        PREFIX schema: <http://schema.org/>
        SELECT DISTINCT ?itemLabel ?itemDesc ?image WHERE {
          OPTIONAL {<${entity}> rdfs:label ?itemLabel. FILTER(LANG(?itemLabel) = "en")}
          OPTIONAL {<${entity}> schema:description ?itemDesc. FILTER(LANG(?itemDesc) = "en")}
          OPTIONAL {
            ?subProperties wdt:P1647* wd:P18.
            ?subProperties wikibase:directClaim ?propertyRel.
            <${entity}> ?propertyRel ?image
          }
        } LIMIT 1
      `
    const url =
      "https://query.wikidata.org/sparql?query=" +
      encodeURIComponent(query) +
      "&format=json"

    try {
      const response = await fetch(url)
      const data = await response.json()
      const result = data.results.bindings[0]
      setDetails({
        label: result.itemLabel?.value,
        desc: result.itemDesc?.value,
        image: result.image?.value
      })
    } catch (error) {
      setError("Failed to fetch entity details.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDetails()
  }, [entity])

  if (error) {
    return <div>{error}</div>
  }

  if (loading) {
    return <div>Loading...</div>
  }

  return (
    <div className="border p-4 rounded">
      <p>
        <strong>Label:</strong> {details.label}
      </p>
      <p>
        <strong>Description:</strong> {details.desc}
      </p>
      {details.image && <img src={details.image} alt={details.label} />}
    </div>
  )
}

export default SimilarEntitiesHover
