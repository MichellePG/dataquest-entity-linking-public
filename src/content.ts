import type { PlasmoCSConfig } from "plasmo"

import { annotateDomTextRange, getDomTextRanges } from "~entityLinking/domText"
import { setupEntityLinkingHover } from "~entityLinking/hover"
import type {
  EntityLinkingMessageRequest,
  EntityLinkingMessageResult,
  LinkedEntity
} from "~types/entityLinking"

export const config: PlasmoCSConfig = {
  matches: ["http://127.0.0.1:8080/entity-linking.html"]
}

const paragraph = document.querySelector<HTMLParagraphElement>(
  "#entity-linking-test-paragraph"
)

if (!paragraph) {
  console.error(
    "[Pipeline 2] Entity Linking failed: controlled paragraph not found"
  )
} else {
  const textRanges = getDomTextRanges(paragraph)
  const mappedText = textRanges.map(({ node }) => node.data).join("")

  if (mappedText !== paragraph.textContent) {
    console.error(
      "[Pipeline 2] Entity Linking DOM text map does not match paragraph.textContent"
    )
  }

  const request: EntityLinkingMessageRequest = {
    type: "entity-linking:link",
    text: paragraph.textContent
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
            const annotated = annotateDomTextRange(
              getDomTextRanges(paragraph),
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

        setupEntityLinkingHover(paragraph, entitiesById)
      } else {
        console.error(`[Pipeline 2] Entity Linking failed: ${result.error}`)
      }
    })
    .catch((error: unknown) => {
      console.error("[Pipeline 2] Entity Linking failed:", error)
    })
}
