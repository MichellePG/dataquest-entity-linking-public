export interface LinkedEntity {
  mention: string
  start: number
  end: number
  qid: string | null
  confidence: number | null
  source: string
}

export interface LinkResponse {
  entities: LinkedEntity[]
}

export interface EntityLinkingMessageRequest {
  type: "entity-linking:link"
  text: string
}

export type EntityLinkingMessageResult =
  | { ok: true; entities: LinkedEntity[] }
  | { ok: false; error: string }
