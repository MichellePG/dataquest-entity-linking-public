import type { PlasmoCSConfig } from "plasmo"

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
  const request: EntityLinkingMessageRequest = {
    type: "entity-linking:link",
    text: paragraph.textContent
  }

  chrome.runtime
    .sendMessage<EntityLinkingMessageRequest, EntityLinkingMessageResult>(request)
    .then((result) => {
      if (result.ok === true) {
        console.log("[Pipeline 2] Entity Linking result:", result.entities)
      } else {
        console.error(`[Pipeline 2] Entity Linking failed: ${result.error}`)
      }
    })
    .catch((error: unknown) => {
      console.error("[Pipeline 2] Entity Linking failed:", error)
    })
}
