import type { PlasmoCSConfig } from "plasmo"

import {
  annotateDomTextRange,
  getDomTextMap
} from "~entityLinking/domText"
import { setupEntityLinkingHover } from "~entityLinking/hover"
import type {
  EntityLinkingMessageRequest,
  EntityLinkingMessageResult,
  LinkedEntity
} from "~types/entityLinking"

export const config: PlasmoCSConfig = {
  matches: [
    "http://127.0.0.1:8080/entity-linking.html",
    "https://www.reuters.com/*",
    "https://www.theguardian.com/*"
  ]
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
              qid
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

        setupEntityLinkingHover(document.body, entitiesById)
      } else {
        console.error(`[Pipeline 2] Entity Linking failed: ${result.error}`)
      }
    })
    .catch((error: unknown) => {
      console.error("[Pipeline 2] Entity Linking failed:", error)
    })
}
