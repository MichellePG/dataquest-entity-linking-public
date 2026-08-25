import type { PlasmoCSConfig } from "plasmo"

import {
  getDomTextRanges,
  getRangeFromOffsets
} from "~entityLinking/domText"
import type {
  EntityLinkingMessageRequest,
  EntityLinkingMessageResult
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

  console.log("[Pipeline 2] Entity Linking DOM text map:", textRanges)

  const request: EntityLinkingMessageRequest = {
    type: "entity-linking:link",
    text: paragraph.textContent
  }

  chrome.runtime
    .sendMessage<EntityLinkingMessageRequest, EntityLinkingMessageResult>(request)
    .then((result) => {
      if (result.ok === true) {
        console.log("[Pipeline 2] Entity Linking result:", result.entities)

        result.entities.forEach(({ mention, start, end }) => {
          const range = getRangeFromOffsets(textRanges, start, end)

          if (!range) {
            console.error(
              "[Pipeline 2] Entity Linking DOM range could not be created:",
              { mention, start, end }
            )
            return
          }

          console.log("[Pipeline 2] Entity Linking DOM range:", {
            mention,
            start,
            end,
            range: range.toString()
          })
        })
      } else {
        console.error(`[Pipeline 2] Entity Linking failed: ${result.error}`)
      }
    })
    .catch((error: unknown) => {
      console.error("[Pipeline 2] Entity Linking failed:", error)
    })
}
