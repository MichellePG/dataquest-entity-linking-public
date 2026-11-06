export interface EntityAlternative {
  source: string
  qid: string | null
  confidence: number | null
}

export type EntityLinkingStatus =
  | "agreement"
  | "refined_only"
  | "opentapioca_only"
  | "conflict"

export interface LinkedEntity {
  mention: string
  start: number
  end: number
  qid: string | null
  confidence: number | null
  source: string
  status?: EntityLinkingStatus | null
  alternatives?: EntityAlternative[] | null
}

export interface LinkResponse {
  entities: LinkedEntity[]
}

export type EntityLinkingProvider = "refined" | "opentapioca" | "combined"

export interface EntityLinkingProgress {
  status: "idle" | "processing" | "completed" | "error"
  completedBatches: number
  totalBatches: number
  error: string | null
  provider: EntityLinkingProvider | null
  batchSize: number | null
}

export interface EntityLinkingMessageRequest {
  type: "entity-linking:link"
  text: string
  provider: EntityLinkingProvider
}

export type EntityLinkingMessageResult =
  | { ok: true; entities: LinkedEntity[] }
  | { ok: false; error: string }

export interface EntityMetadata {
  qid: string
  label: string | null
  description: string | null
  imageUrl: string | null
  originalImageUrl: string | null
  wikidataUrl: string
  wikipediaUrl: string | null
}

export interface EntityMetadataMessageRequest {
  type: "entity-linking:metadata"
  qid: string
}

export type EntityMetadataMessageResult =
  | { ok: true; metadata: EntityMetadata }
  | { ok: false; error: string }
