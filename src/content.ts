import type { PlasmoCSConfig } from "plasmo"

import {
  annotateDomTextRange,
  getDomTextMap
} from "~entityLinking/domText"
import { splitTextIntoBatches } from "~entityLinking/batching"
import { setupEntityLinkingHover } from "~entityLinking/hover"
import type {
  EntityLinkingMessageRequest,
  EntityLinkingMessageResult,
  EntityMetadata,
  EntityMetadataMessageRequest,
  EntityMetadataMessageResult,
  EntityLinkingProgress,
  EntityLinkingProvider,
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

let isProcessing = false
let hasProcessed = false
let hoverInitialized = false

const progress: EntityLinkingProgress = {
  status: "idle",
  completedBatches: 0,
  totalBatches: 0,
  error: null,
  provider: null
}

const entitiesById = new Map<string, LinkedEntity>()

const processPage = async (
  provider: EntityLinkingProvider
): Promise<void> => {
  if (isProcessing || hasProcessed) {
    return
  }

  isProcessing = true
  progress.status = "processing"
  progress.completedBatches = 0
  progress.totalBatches = 0
  progress.error = null
  progress.provider = provider

  let completedBatches = 0

  try {
    const paragraphs = Array.from(
      document.querySelectorAll<HTMLParagraphElement>("p")
    ).filter((paragraph) => (paragraph.textContent ?? "").trim().length > 0)

    if (paragraphs.length === 0) {
      throw new Error("No paragraphs found on this page")
    }

    const { text } = getDomTextMap(paragraphs)
    const batches = splitTextIntoBatches(
      paragraphs.map((paragraph) => paragraph.textContent ?? ""),
      7500
    )

    progress.totalBatches = batches.length

    console.log(
      `[Pipeline 2] Processing ${paragraphs.length} paragraphs ` +
        `(${text.length} characters) in ${batches.length} batches`
    )

    if (!hoverInitialized) {
      setupEntityLinkingHover(document.body, entitiesById, getEntityMetadata)
      hoverInitialized = true
    }

    for (const [batchIndex, batch] of batches.entries()) {
      console.log(
        `[Pipeline 2] Batch ${batchIndex + 1}/${batches.length}: ` +
          `${batch.text.length} characters`
      )

      const request: EntityLinkingMessageRequest = {
        type: "entity-linking:link",
        text: batch.text,
        provider
      }

      const result = await chrome.runtime.sendMessage<
        EntityLinkingMessageRequest,
        EntityLinkingMessageResult
      >(request)

      if (result.ok !== true) {
        throw new Error(result.error)
      }

      const globalEntities: LinkedEntity[] = result.entities.map(
        (entity) => ({
          ...entity,
          start: batch.start + entity.start,
          end: batch.start + entity.end
        })
      )

      globalEntities
        .map((entity, index) => ({ entity, index }))
        .sort((a, b) => b.entity.start - a.entity.start)
        .forEach(({ entity, index }) => {
          const { mention, start, end, qid } = entity
          const entityId =
            `entity-${batchIndex}-${index}-${start}-${end}`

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
          } else {
            console.error(
              "[Pipeline 2] Entity Linking DOM annotation " +
                "could not be created:",
              { mention, start, end }
            )
          }
        })

      completedBatches += 1
      progress.completedBatches = completedBatches

      console.log(
        `[Pipeline 2] Completed batch ${completedBatches}/${batches.length} ` +
          `(${globalEntities.length} entities)`
      )
    }

    hasProcessed = true
    progress.status = "completed"

    console.log(
      `[Pipeline 2] Processing completed: ${completedBatches} batches`
    )
  } catch (error: unknown) {
    progress.status = "error"
    progress.error =
      error instanceof Error ? error.message : "Unknown processing error"

    console.error(
      `[Pipeline 2] Processing failed after ${completedBatches} batches:`,
      error
    )

    if (completedBatches > 0) {
      hasProcessed = true
      console.warn(
        "[Pipeline 2] Partial annotations retained; " +
          "reload the page before retrying"
      )
    }
  } finally {
    isProcessing = false
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "entity-linking:get-status") {
    sendResponse({ ...progress })
    return false
  }

  if (message?.type !== "entity-linking:process-page") {
    return false
  }

  if (isProcessing || hasProcessed) {
    sendResponse({ ok: false, error: "Page already processing or processed" })
    return false
  }

  const provider = message.provider ?? "combined"

  if (!["refined", "opentapioca", "combined"].includes(provider)) {
    sendResponse({ ok: false, error: "Invalid Entity Linking provider" })
    return false
  }

  processPage(provider as EntityLinkingProvider)
  sendResponse({ ok: true })
  return false
})
