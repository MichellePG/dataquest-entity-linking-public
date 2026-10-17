import type {
  EntityAlternative,
  EntityLinkingProvider,
  EntityLinkingStatus,
  LinkResponse,
  LinkedEntity
} from "~types/entityLinking"

const ENTITY_LINKING_ENDPOINT = "https://dataquest.dcc.uchile.cl/link"
const ENTITY_LINKING_TIMEOUT_MS = 180_000

const ENTITY_LINKING_STATUSES: EntityLinkingStatus[] = [
  "agreement",
  "refined_only",
  "opentapioca_only",
  "conflict"
]

const isNullableString = (value: unknown): value is string | null =>
  value === null || typeof value === "string"

const isNullableNumber = (value: unknown): value is number | null =>
  value === null || (typeof value === "number" && Number.isFinite(value))

const isEntityAlternative = (value: unknown): value is EntityAlternative => {
  if (typeof value !== "object" || value === null) return false

  const alternative = value as Record<string, unknown>

  return (
    typeof alternative.source === "string" &&
    isNullableString(alternative.qid) &&
    isNullableNumber(alternative.confidence)
  )
}

const isEntityLinkingStatus = (
  value: unknown
): value is EntityLinkingStatus =>
  typeof value === "string" &&
  ENTITY_LINKING_STATUSES.includes(value as EntityLinkingStatus)

const isLinkedEntity = (
  value: unknown,
  textLength: number
): value is LinkedEntity => {
  if (typeof value !== "object" || value === null) return false

  const entity = value as Record<string, unknown>
  const { start, end, status, alternatives } = entity

  return (
    typeof entity.mention === "string" &&
    Number.isInteger(start) &&
    Number.isInteger(end) &&
    (start as number) >= 0 &&
    (start as number) < (end as number) &&
    (end as number) <= textLength &&
    isNullableString(entity.qid) &&
    isNullableNumber(entity.confidence) &&
    typeof entity.source === "string" &&
    (status === undefined ||
      status === null ||
      isEntityLinkingStatus(status)) &&
    (alternatives === undefined ||
      alternatives === null ||
      (Array.isArray(alternatives) &&
        alternatives.every(isEntityAlternative)))
  )
}

const parseLinkResponse = (value: unknown, textLength: number): LinkResponse => {
  if (typeof value !== "object" || value === null) {
    throw new Error("Invalid Entity Linking response")
  }

  const entities = (value as Record<string, unknown>).entities
  if (
    !Array.isArray(entities) ||
    !entities.every((entity) => isLinkedEntity(entity, textLength))
  ) {
    throw new Error("Invalid entities in Entity Linking response")
  }

  return { entities }
}

let requestSequence = 0

export const linkText = async (
  text: string,
  provider: EntityLinkingProvider = "combined"
): Promise<LinkResponse> => {
  const requestId = ++requestSequence
  const startedAt = performance.now()
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), ENTITY_LINKING_TIMEOUT_MS)

  console.log(
    `[Pipeline 2 HTTP] Request ${requestId} started (${text.length} characters)`
  )

  try {
    const url = new URL(ENTITY_LINKING_ENDPOINT)
    url.searchParams.set("provider", provider)

    const response = await fetch(url.toString(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal: controller.signal
    })

    console.log(
      `[Pipeline 2 HTTP] Request ${requestId}: HTTP ${response.status} ` +
        `after ${((performance.now() - startedAt) / 1000).toFixed(2)}s`
    )

    if (!response.ok) {
      throw new Error(`Entity Linking backend returned HTTP ${response.status}`)
    }

    return parseLinkResponse(await response.json(), text.length)
  } catch (error: unknown) {
    const name = error instanceof Error ? error.name : typeof error
    const message = error instanceof Error ? error.message : String(error)

    console.error(
      `[Pipeline 2 HTTP] Request ${requestId} failed ` +
        `after ${((performance.now() - startedAt) / 1000).toFixed(2)}s:`,
      { name, message }
    )

    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("Entity Linking request timed out")
    }

    throw error
  } finally {
    clearTimeout(timeout)

    console.log(
      `[Pipeline 2 HTTP] Request ${requestId} finished ` +
        `after ${((performance.now() - startedAt) / 1000).toFixed(2)}s`
    )
  }
}
