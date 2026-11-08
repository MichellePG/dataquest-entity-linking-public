const WIKIPEDIA_API_ENDPOINT = "https://en.wikipedia.org/w/api.php"

export interface WikipediaMetadata {
  extract: string | null
  thumbnailUrl: string | null
}

interface WikipediaPage {
  missing?: boolean
  extract?: string
  thumbnail?: {
    source?: string
  }
}

interface WikipediaResponse {
  query?: {
    pages?: WikipediaPage[]
  }
}

export const fetchWikipediaMetadata = async (
  wikipediaUrl: string
): Promise<WikipediaMetadata> => {
  const url = new URL(wikipediaUrl)

  if (
    url.protocol !== "https:" ||
    url.hostname !== "en.wikipedia.org" ||
    !url.pathname.startsWith("/wiki/")
  ) {
    throw new Error("Invalid English Wikipedia URL")
  }

  const title = decodeURIComponent(url.pathname.slice("/wiki/".length))

  if (!title) {
    throw new Error("Missing Wikipedia article title")
  }

  const params = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    redirects: "1",
    prop: "extracts|pageimages",
    titles: title,
    exintro: "1",
    pithumbsize: "160",
    pilicense: "free"
  })

  const response = await fetch(
    `${WIKIPEDIA_API_ENDPOINT}?${params.toString()}`,
    {
      headers: {
        Accept: "application/json",
        "Api-User-Agent": "DataQuest-EntityLinking/0.1.0"
      },
      credentials: "omit"
    }
  )

  if (!response.ok) {
    throw new Error(
      `Wikipedia metadata request returned HTTP ${response.status}`
    )
  }

  const data = (await response.json()) as WikipediaResponse
  const page = data.query?.pages?.[0]

  if (!page || page.missing) {
    return {
      extract: null,
      thumbnailUrl: null
    }
  }

  return {
    extract: page.extract?.trim() || null,
    thumbnailUrl: page.thumbnail?.source ?? null
  }
}
