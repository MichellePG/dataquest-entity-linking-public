import { useEffect, useState } from "react"

import { extractQID } from "~utils/url"
import { formatSiteName } from "~utils/wikimedia"

import LoadingSpinner from "./LoadingSpinner"

type WikiSiteLink = {
  article: string
}

const WikiSiteLinks = ({ iri }: { iri: string }) => {
  const qid = extractQID(iri)

  const [data, setData] = useState<WikiSiteLink[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const generateWikiSiteLinksQuery = (qid: string) => `
        SELECT DISTINCT ?article WHERE {
        ?article schema:about wd:${qid};
          schema:inLanguage "en".
      }
    `

  const fetchWikiSiteLinks = async () => {
    setLoading(true)
    setError("")

    try {
      const query = generateWikiSiteLinksQuery(qid)
      const encodedQuery = encodeURIComponent(query)
      const endpoint = `https://query.wikidata.org/sparql?query=${encodedQuery}&format=json`
      const response = await fetch(endpoint, {
        headers: { Accept: "application/sparql-results+json" }
      })

      const jsonData = await response.json()
      const extractedData: WikiSiteLink[] = jsonData.results.bindings.map(
        (item) => ({
          article: item?.article?.value || ""
        })
      )
      setData(extractedData)
    } catch (error) {
      setError("Failed to fetch wiki site links.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchWikiSiteLinks()
  }, [iri])

  if (loading) {
    return (
      <div className="flex justify-center items-center h-32">
        <LoadingSpinner />
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-lg flex justify-center items-center h-32">
        {error}
      </div>
    )
  }

  return (
    <div className="w-full p-6 bg-gray-100 rounded-lg shadow-lg">
      <h2 className="text-xl font-semibold">Wiki Site Links</h2>
      <ul className="list-disc list-inside">
        {data.map((item, index) => (
          <li key={index}>
            <a
              href={item.article}
              target="_blank"
              rel="noreferrer"
              className="text-blue-600 hover:underline">
              {formatSiteName(item.article)}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default WikiSiteLinks
