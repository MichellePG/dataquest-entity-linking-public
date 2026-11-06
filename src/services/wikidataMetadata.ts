import type { EntityMetadata } from "~types/entityLinking"

const WIKIDATA_API_ENDPOINT = "https://www.wikidata.org/w/api.php"

type LanguageValue = {
  value?: string
}

type Sitelink = {
  title?: string
  url?: string
}

type Claim = {
  mainsnak?: {
    datavalue?: {
      value?: unknown
    }
  }
}

type WikidataEntity = {
  labels?: Record<string, LanguageValue>
  descriptions?: Record<string, LanguageValue>
  sitelinks?: Record<string, Sitelink>
  claims?: Record<string, Claim[]>
}

type WikidataResponse = {
  entities?: Record<string, WikidataEntity>
}

const isQid = (qid: string): boolean => /^Q[1-9]\d*$/.test(qid)

const getImageUrls = (
  entity: WikidataEntity
): {
  imageUrl: string | null
  originalImageUrl: string | null
} => {
  const value = entity.claims?.P18?.[0]?.mainsnak?.datavalue?.value

  if (typeof value !== "string" || !value.trim()) {
    return {
      imageUrl: null,
      originalImageUrl: null
    }
  }

  const encodedFilename = encodeURIComponent(value)

  return {
    imageUrl:
      `https://commons.wikimedia.org/w/index.php?title=Special:Redirect/file/${encodedFilename}&width=160`,
    originalImageUrl:
      `https://commons.wikimedia.org/wiki/Special:FilePath/${encodedFilename}`
  }
}

export const fetchEntityMetadata = async (
  qid: string
): Promise<EntityMetadata> => {
  if (!isQid(qid)) {
    throw new Error("Invalid Wikidata QID")
  }

  const params = new URLSearchParams({
    action: "wbgetentities",
    ids: qid,
    props: "labels|descriptions|sitelinks/urls|claims",
    languages: "en|mul",
    sitefilter: "enwiki",
    format: "json",
    formatversion: "2"
  })

  const response = await fetch(
    `${WIKIDATA_API_ENDPOINT}?${params.toString()}`,
    {
      headers: {
        Accept: "application/json"
      },
      credentials: "omit",
      cache: "no-store"
    }
  )

  if (!response.ok) {
    throw new Error(
      `Wikidata metadata request returned HTTP ${response.status}`
    )
  }

  const data = (await response.json()) as WikidataResponse
  const entity = data.entities?.[qid]

  if (!entity) {
    throw new Error(`Wikidata entity ${qid} was not found`)
  }

  const wikipediaSitelink = entity.sitelinks?.enwiki
  const imageUrls = getImageUrls(entity)

  return {
    qid,
    label:
      entity.labels?.en?.value ??
      entity.labels?.mul?.value ??
      wikipediaSitelink?.title ??
      null,
    description: entity.descriptions?.en?.value ?? null,
    imageUrl: imageUrls.imageUrl,
    originalImageUrl: imageUrls.originalImageUrl,
    wikidataUrl: `https://www.wikidata.org/wiki/${qid}`,
    wikipediaUrl: wikipediaSitelink?.url ?? null
  }
}