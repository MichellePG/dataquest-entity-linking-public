import type { PlasmoCSConfig } from "plasmo"

import {
  annotateDomTextRange,
  getDomTextMap
} from "~entityLinking/domText"
import { setupEntityLinkingHover } from "~entityLinking/hover"
import type {
  EntityLinkingMessageRequest,
  EntityLinkingMessageResult,
  EntityMetadata,
  EntityMetadataMessageRequest,
  EntityMetadataMessageResult,
  LinkedEntity
} from "~types/entityLinking"

export const config: PlasmoCSConfig = {
  matches: [
    "http://127.0.0.1:8080/entity-linking.html",
    "https://www.reuters.com/*",
    "https://www.theguardian.com/*",
    "https://en.wikipedia.org/*",
    "https://medlineplus.gov/*"
  ]
}

const metadataRequests = new Map<string, Promise<EntityMetadata>>()

const getEntityMetadata = (qid: string): Promise<EntityMetadata> => {
  const cachedRequest = metadataRequests.get(qid)

  if (cachedRequest) {
    return cachedRequest
  }

  const request: EntityMetadataMessageRequest = {
    type: "entity-linking:metadata",
    qid
  }

  const metadataRequest = chrome.runtime
    .sendMessage<
      EntityMetadataMessageRequest,
      EntityMetadataMessageResult
    >(request)
    .then((result) => {
      if (result.ok === true) {
        return result.metadata
      }

      throw new Error(result.error)
    })
    .catch((error: unknown) => {
      metadataRequests.delete(qid)
      throw error
    })

  metadataRequests.set(qid, metadataRequest)

  return metadataRequest
}

const paragraphs = Array.from(
  document.querySelectorAll<HTMLParagraphElement>("p")
).filter((paragraph) => (paragraph.textContent ?? "").trim().length > 0)

if (paragraphs.length === 0) {
  console.error("[Pipeline 2] Entity Linking failed: no paragraphs found")
} else {
  const { text } = getDomTextMap(paragraphs)

  console.log(
    `[Pipeline 2] Processing ${paragraphs.length} paragraphs (${text.length} characters)`
  )

  const request: EntityLinkingMessageRequest = {
    type: "entity-linking:link",
    text
  }

  chrome.runtime
    .sendMessage<EntityLinkingMessageRequest, EntityLinkingMessageResult>(request)
    .then((result) => {
      if (result.ok === true) {
        console.log("[Pipeline 2] Entity Linking result:", result.entities)

        const entitiesById = new Map<string, LinkedEntity>()

        result.entities
          .map((entity, index) => ({ entity, index }))
          .sort((a, b) => b.entity.start - a.entity.start)
          .forEach(({ entity, index }) => {
            const { mention, start, end, qid } = entity
            const entityId = `entity-${index}-${start}-${end}`
            const currentRanges = getDomTextMap(paragraphs).ranges
            const annotated = annotateDomTextRange(
              currentRanges,
              start,
              end,
              entityId,
              qid,
              entity.status
            )

            if (annotated) {
              entitiesById.set(entityId, entity)
              return
            }

            console.error(
              "[Pipeline 2] Entity Linking DOM annotation could not be created:",
              { mention, start, end }
            )
          })

        setupEntityLinkingHover(
          document.body,
          entitiesById,
          getEntityMetadata
        )
      } else {
        console.error(`[Pipeline 2] Entity Linking failed: ${result.error}`)
      }
    })
    .catch((error: unknown) => {
      console.error("[Pipeline 2] Entity Linking failed:", error)
    })
}
