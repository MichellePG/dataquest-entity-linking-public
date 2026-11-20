import type { PlasmoCSConfig } from "plasmo"
import type { WikipediaMetadata } from "~services/wikipediaMetadata"

import {
  annotateDomTextRange,
  clearEntityLinkingAnnotations,
  getDomTextMap
} from "~entityLinking/domText"
import { splitTextIntoBatches } from "~entityLinking/batching"
import { isCommonWordMention } from "~entityLinking/commonWordFilter"
import { hasValidMentionBoundaries } from "~entityLinking/mentionBoundaries"
import {
  setupEntityLinkingHover,
  type EntityLinkingHoverController
} from "~entityLinking/hover"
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
  matches: ["*://*/*"]
}

type WikipediaMetadataMessageRequest = {
  type: "entity-linking:wikipedia-metadata"
  wikipediaUrl: string
}

type WikipediaMetadataMessageResult =
  | { ok: true; metadata: WikipediaMetadata }
  | { ok: false; error: string }

const wikipediaMetadataRequests = new Map<
  string,
  Promise<WikipediaMetadata>
>()

const getWikipediaMetadata = (
  wikipediaUrl: string
): Promise<WikipediaMetadata> => {
  const cachedRequest = wikipediaMetadataRequests.get(wikipediaUrl)

  if (cachedRequest) {
    return cachedRequest
  }

  const request: WikipediaMetadataMessageRequest = {
    type: "entity-linking:wikipedia-metadata",
    wikipediaUrl
  }

  const metadataRequest = chrome.runtime
    .sendMessage<
      WikipediaMetadataMessageRequest,
      WikipediaMetadataMessageResult
    >(request)
    .then((result) => {
      if (result.ok === true) {
        return result.metadata
      }

      throw new Error(result.error)
    })
    .catch((error: unknown) => {
      wikipediaMetadataRequests.delete(wikipediaUrl)
      throw error
    })

  wikipediaMetadataRequests.set(wikipediaUrl, metadataRequest)

  return metadataRequest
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
let hoverController: EntityLinkingHoverController | null = null

const progress: EntityLinkingProgress = {
  status: "idle",
  completedBatches: 0,
  totalBatches: 0,
  error: null,
  provider: null,
  batchSize: null
}

const entitiesById = new Map<string, LinkedEntity>()

const clearPreviousAnnotations = (): number => {
  hoverController?.clear()

  const removed = clearEntityLinkingAnnotations(document.body)
  entitiesById.clear()

  console.log(
    `[Pipeline 2] Cleared ${removed} previous annotation spans`
  )

  return removed
}

const processPage = async (
  provider: EntityLinkingProvider,
  batchSize: number
): Promise<void> => {
  if (isProcessing) {
    return
  }

  isProcessing = true
  let completedBatches = 0

  try {
    if (hasProcessed || entitiesById.size > 0) {
      clearPreviousAnnotations()
      hasProcessed = false
    }

    progress.status = "processing"
    progress.completedBatches = 0
    progress.totalBatches = 0
    progress.error = null
    progress.provider = provider
    progress.batchSize = batchSize
    const paragraphs = Array.from(
      document.querySelectorAll<HTMLParagraphElement>("p")
    ).filter((paragraph) => (paragraph.textContent ?? "").trim().length > 0)

    if (paragraphs.length === 0) {
      throw new Error("No paragraphs found on this page")
    }

    const { text } = getDomTextMap(paragraphs)
    const batches = splitTextIntoBatches(
      paragraphs.map((paragraph) => paragraph.textContent ?? ""),
      batchSize
    )

    progress.totalBatches = batches.length

    console.log(
      `[Pipeline 2] Processing ${paragraphs.length} paragraphs ` +
        `(${text.length} characters) in ${batches.length} batches`
    )

    if (!hoverController) {
      hoverController = setupEntityLinkingHover(
        document.body,
        entitiesById,
        getEntityMetadata,
        getWikipediaMetadata
      )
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
        .filter((entity) => hasValidMentionBoundaries(text, entity))
        .filter((entity) => !isCommonWordMention(entity.mention))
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
              { start, end }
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
      error instanceof Error ? error.name : "UnknownError"
    )

    if (completedBatches > 0) {
      hasProcessed = true
      console.warn(
        "[Pipeline 2] Partial annotations retained; " +
          "retry processing to replace them"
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

  if (isProcessing) {
    sendResponse({ ok: false, error: "Page is already processing" })
    return false
  }

  const provider = message.provider ?? "combined"

  if (!["refined", "opentapioca", "combined"].includes(provider)) {
    sendResponse({ ok: false, error: "Invalid Entity Linking provider" })
    return false
  }

  const batchSize = message.batchSize ?? 5000
  const allowedBatchSizes = [2500, 5000, 8000, 12000]

  if (!allowedBatchSizes.includes(batchSize)) {
    sendResponse({ ok: false, error: "Invalid batch size" })
    return false
  }

  processPage(provider as EntityLinkingProvider, batchSize)
  sendResponse({ ok: true })
  return false
})
