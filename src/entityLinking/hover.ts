import type { WikipediaMetadata } from "~services/wikipediaMetadata"
import type {
  EntityMetadata,
  LinkedEntity
} from "~types/entityLinking"

type EntityMetadataLoader = (qid: string) => Promise<EntityMetadata>
type WikipediaMetadataLoader = (
  wikipediaUrl: string
) => Promise<WikipediaMetadata>

const getAnnotation = (
  root: HTMLElement,
  target: EventTarget | null
): HTMLElement | null => {
  if (!(target instanceof Element)) return null

  const annotation = target.closest<HTMLElement>("[data-entity-linking]")

  return annotation && root.contains(annotation) ? annotation : null
}

const createExternalLink = (
  text: string,
  url: string
): HTMLAnchorElement => {
  const link = document.createElement("a")

  link.textContent = text
  link.href = url
  link.target = "_blank"
  link.rel = "noopener noreferrer"
  link.style.color = "#3366cc"
  link.style.textDecoration = "none"
  link.style.cursor = "pointer"
  link.style.display = "inline-flex"
  link.style.alignItems = "center"
  link.style.gap = "4px"
  link.style.whiteSpace = "nowrap"

  const svgNS = "http://www.w3.org/2000/svg"
  const icon = document.createElementNS(svgNS, "svg")
  icon.setAttribute("viewBox", "0 0 24 24")
  icon.setAttribute("width", "12")
  icon.setAttribute("height", "12")
  icon.setAttribute("fill", "none")
  icon.setAttribute("stroke", "currentColor")
  icon.setAttribute("stroke-width", "1.8")
  icon.setAttribute("stroke-linecap", "round")
  icon.setAttribute("stroke-linejoin", "round")
  icon.setAttribute("aria-hidden", "true")
  icon.style.flexShrink = "0"

  const path = document.createElementNS(svgNS, "path")
  path.setAttribute(
    "d",
    "M15 3h6v6 M10 14 21 3 M21 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h6"
  )

  icon.appendChild(path)
  link.appendChild(icon)

  return link
}

const getStatusLabel = (entity: LinkedEntity): string | null => {
  switch (entity.status) {
    case "agreement":
      return "ReFinED + OpenTapioca"
    case "refined_only":
      return "ReFinED"
    case "opentapioca_only":
      return "OpenTapioca"
    case "conflict":
      return "Different entities identified"
    default:
      return null
  }
}

const appendConflictAlternatives = (
  card: HTMLDivElement,
  entity: LinkedEntity
): void => {
  if (entity.status !== "conflict" || !entity.alternatives) return

  const section = document.createElement("div")
  section.style.marginTop = "10px"
  section.style.paddingTop = "10px"
  section.style.borderTop = "1px solid #eaecf0"

  const heading = document.createElement("div")
  heading.textContent = "Alternatives"
  heading.style.fontSize = "13px"
  heading.style.fontWeight = "600"
  heading.style.marginBottom = "8px"
  section.appendChild(heading)

  entity.alternatives.forEach((alternative, index) => {
    const row = document.createElement("div")
    row.setAttribute("data-entity-alternative", String(index))
    row.style.backgroundColor = "#f8f9fa"
    row.style.borderRadius = "6px"
    row.style.padding = "9px 11px"
    row.style.marginTop = index === 0 ? "0" : "8px"
    row.style.lineHeight = "1.45"
    row.style.overflowWrap = "break-word"
    row.style.fontFamily = "inherit"

    const source =
      alternative.source === "refined"
        ? "ReFinED"
        : alternative.source === "opentapioca"
          ? "OpenTapioca"
          : alternative.source

    const provider = document.createElement("div")
    provider.textContent = source
    provider.style.fontSize = "12px"
    provider.style.fontWeight = "600"
    provider.style.color = "#54595d"
    row.appendChild(provider)

    if (alternative.qid) {
      const label = document.createElement("div")
      label.setAttribute("data-entity-alternative-label", "")
      label.textContent = alternative.qid
      label.style.fontSize = "13px"
      label.style.fontWeight = "500"
      label.style.marginTop = "4px"
      label.style.color = "#202122"
      row.appendChild(label)

      const links = document.createElement("div")
      links.style.display = "flex"
      links.style.flexWrap = "wrap"
      links.style.alignItems = "center"
      links.style.columnGap = "18px"
      links.style.rowGap = "3px"
      links.style.fontSize = "12px"
      links.style.marginTop = "5px"

      const qidLink = createExternalLink(
        alternative.qid,
        `https://www.wikidata.org/wiki/${alternative.qid}`
      )
      qidLink.setAttribute("data-entity-alternative-qid", "")

      const wikipediaLink = createExternalLink("Wikipedia", "#")
      wikipediaLink.setAttribute(
        "data-entity-alternative-wikipedia",
        ""
      )
      wikipediaLink.style.display = "none"
      wikipediaLink.style.marginLeft = "0"

      links.appendChild(qidLink)
      links.appendChild(wikipediaLink)
      row.appendChild(links)
    } else {
      const missing = document.createElement("div")
      missing.textContent = "No entity linked"
      missing.style.fontSize = "13px"
      missing.style.color = "#72777d"
      missing.style.marginTop = "4px"
      row.appendChild(missing)
    }

    section.appendChild(row)
  })

  card.appendChild(section)
}

const createCard = (entity: LinkedEntity): HTMLDivElement => {
  const card = document.createElement("div")

  card.setAttribute("data-entity-linking-card", "")
  card.style.position = "absolute"
  card.style.width = entity.status === "conflict" ? "340px" : "280px"
  card.style.maxWidth = "calc(100vw - 24px)"
  card.style.boxSizing = "border-box"
  card.style.padding = "12px"
  card.style.background = "#ffffff"
  card.style.color = "#202122"
  card.style.border = "1px solid #a2a9b1"
  card.style.borderRadius = "8px"
  card.style.boxShadow = "0 4px 12px rgba(0, 0, 0, 0.15)"
  card.style.fontFamily =
    '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  card.style.zIndex = "2147483647"
  card.style.pointerEvents = "auto"
  card.style.maxHeight = "calc(100vh - 24px)"
  card.style.overflowY = "auto"

  const content = document.createElement("div")
  content.style.display = "flex"
  content.style.gap = "12px"
  content.style.alignItems = "flex-start"

  const textContent = document.createElement("div")
  textContent.style.flex = "1"
  textContent.style.minWidth = "0"

  const title = document.createElement("div")
  title.setAttribute("data-entity-card-title", "")
  title.textContent = entity.mention
  title.style.fontSize = "16px"
  title.style.fontWeight = "600"
  title.style.lineHeight = "1.3"

  const description = document.createElement("div")
  description.setAttribute("data-entity-card-description", "")
  description.textContent =
    entity.qid === null && entity.status !== "conflict"
      ? "No Wikidata entity linked"
      : entity.status === "conflict"
      ? ""
      : "Loading entity details..."
  description.style.marginTop = "4px"
  description.style.fontSize = "14px"
  description.style.lineHeight = "1.4"
  description.style.color = "#54595d"

  textContent.appendChild(title)

  const statusLabel = getStatusLabel(entity)
  if (statusLabel) {
    const status = document.createElement("div")
    status.textContent = statusLabel
    status.style.marginTop = "3px"
    status.style.fontSize = "12px"
    status.style.fontWeight = "600"
    status.style.color = "#72777d"
    textContent.appendChild(status)
  }

  if (entity.status === "conflict") {
    description.style.display = "none"
  }

  textContent.appendChild(description)

  const image = document.createElement("img")
  image.setAttribute("data-entity-card-image", "")
  image.alt = ""
  image.loading = "eager"
  image.decoding = "async"
  image.style.display = "none"
  image.style.width = "72px"
  image.style.height = "72px"
  image.style.objectFit = "cover"
  image.style.borderRadius = "6px"
  image.style.flexShrink = "0"

  content.appendChild(textContent)
  content.appendChild(image)
  card.appendChild(content)

  if (entity.qid && entity.status !== "conflict") {
    const moreButton = document.createElement("button")
    moreButton.type = "button"
    moreButton.setAttribute("data-entity-card-more", "")
    moreButton.textContent = "Show more"
    moreButton.style.display = "none"
    moreButton.style.marginTop = "10px"
    moreButton.style.padding = "0"
    moreButton.style.border = "none"
    moreButton.style.background = "transparent"
    moreButton.style.color = "#3366cc"
    moreButton.style.fontSize = "13px"
    moreButton.style.fontFamily = "inherit"
    moreButton.style.cursor = "pointer"

    const details = document.createElement("div")
    details.setAttribute("data-entity-card-details", "")
    details.style.display = "none"
    details.style.marginTop = "8px"
    details.style.paddingTop = "8px"
    details.style.borderTop = "1px solid #eaecf0"
    details.style.fontSize = "13px"
    details.style.lineHeight = "1.5"
    details.style.color = "#54595d"
    details.style.overflowWrap = "break-word"
    details.style.maxHeight = "160px"
    details.style.overflowY = "auto"
    details.style.overscrollBehavior = "contain"
    details.style.paddingRight = "5px"

    card.appendChild(moreButton)
    card.appendChild(details)
  }

  appendConflictAlternatives(card, entity)

  if (entity.qid) {
    const footer = document.createElement("div")
    footer.setAttribute("data-entity-card-footer", "")
    footer.style.display = "flex"
    footer.style.flexWrap = "wrap"
    footer.style.gap = "16px"
    footer.style.marginTop = "10px"
    footer.style.paddingTop = "8px"
    footer.style.borderTop = "1px solid #eaecf0"
    footer.style.fontSize = "13px"

    const wikidataLink = createExternalLink(
      `Wikidata ${entity.qid}`,
      `https://www.wikidata.org/wiki/${entity.qid}`
    )
    wikidataLink.setAttribute("data-entity-card-wikidata", "")

    const wikipediaLink = createExternalLink("Wikipedia", "#")
    wikipediaLink.setAttribute("data-entity-card-wikipedia", "")
    wikipediaLink.style.display = "none"

    footer.appendChild(wikidataLink)
    footer.appendChild(wikipediaLink)
    card.appendChild(footer)
  }

  return card
}

const updateConflictAlternatives = (
  card: HTMLDivElement,
  entity: LinkedEntity,
  loadEntityMetadata: EntityMetadataLoader
): void => {
  if (entity.status !== "conflict" || !entity.alternatives) return

  entity.alternatives.forEach((alternative, index) => {
    if (!alternative.qid) return

    const row = card.querySelector<HTMLElement>(
      `[data-entity-alternative="${index}"]`
    )

    if (!row) return

    const label = row.querySelector<HTMLElement>(
      "[data-entity-alternative-label]"
    )
    const wikipediaLink = row.querySelector<HTMLAnchorElement>(
      "[data-entity-alternative-wikipedia]"
    )

    loadEntityMetadata(alternative.qid)
      .then((metadata) => {
        if (label) {
          label.textContent = metadata.label ?? alternative.qid
        }

        if (wikipediaLink && metadata.wikipediaUrl) {
          wikipediaLink.href = metadata.wikipediaUrl
          wikipediaLink.style.display = "inline"
        }
      })
      .catch((error: unknown) => {
        console.error(
          "[Pipeline 2] Alternative metadata failed:",
          {
            qid: alternative.qid,
            error
          }
        )
      })
  })
}

type ImageFallbackState = {
  urls: string[]
  nextIndex: number
}

const imageFallbackStates = new WeakMap<
  HTMLImageElement,
  ImageFallbackState
>()

const tryNextImage = (image: HTMLImageElement): void => {
  const state = imageFallbackStates.get(image)
  if (!state) return

  const nextUrl = state.urls[state.nextIndex]
  if (!nextUrl) {
    image.style.display = "none"
    return
  }

  state.nextIndex += 1
  image.style.display = "block"
  image.src = nextUrl
}

const updateCard = (
  card: HTMLDivElement,
  entity: LinkedEntity,
  metadata: EntityMetadata
): void => {
  const title = card.querySelector<HTMLElement>(
    "[data-entity-card-title]"
  )
  const description = card.querySelector<HTMLElement>(
    "[data-entity-card-description]"
  )
  const image = card.querySelector<HTMLImageElement>(
    "[data-entity-card-image]"
  )
  const wikidataLink = card.querySelector<HTMLAnchorElement>(
    "[data-entity-card-wikidata]"
  )
  const wikipediaLink = card.querySelector<HTMLAnchorElement>(
    "[data-entity-card-wikipedia]"
  )

  if (title) {
    title.textContent = metadata.label ?? entity.mention
  }

  if (description) {
    if (metadata.description) {
      description.textContent = metadata.description
      description.style.display = "block"
    } else {
      description.textContent = ""
      description.style.display = "none"
    }
  }

  if (image) {
    const urls = [
      metadata.imageUrl,
      metadata.originalImageUrl
    ].filter((url): url is string => Boolean(url))

    imageFallbackStates.set(image, {
      urls: [...new Set(urls)],
      nextIndex: 0
    })

    image.alt = metadata.label ?? entity.mention
    image.onerror = () => tryNextImage(image)

    tryNextImage(image)
  }

  if (wikidataLink) {
    wikidataLink.href = metadata.wikidataUrl
  }

  if (wikipediaLink && metadata.wikipediaUrl) {
    wikipediaLink.href = metadata.wikipediaUrl
    wikipediaLink.style.display = "inline"
  }
}

const updateWikipediaCard = (
  card: HTMLDivElement,
  metadata: EntityMetadata,
  wikipedia: WikipediaMetadata
): void => {
  const image = card.querySelector<HTMLImageElement>(
    "[data-entity-card-image]"
  )

  if (image && wikipedia.thumbnailUrl) {
    const state = imageFallbackStates.get(image)

    if (state) {
      if (!state.urls.includes(wikipedia.thumbnailUrl)) {
        state.urls.push(wikipedia.thumbnailUrl)
      }

      if (image.style.display === "none") {
        tryNextImage(image)
      }
    }
  }

  const moreButton = card.querySelector<HTMLButtonElement>(
    "[data-entity-card-more]"
  )
  const details = card.querySelector<HTMLElement>(
    "[data-entity-card-details]"
  )

  const parsed = new DOMParser().parseFromString(
    wikipedia.extract ?? "",
    "text/html"
  )
  const firstParagraph = Array.from(
    parsed.body.querySelectorAll("p")
  ).find((paragraph) => (paragraph.textContent ?? "").trim().length > 0)

  const extract = firstParagraph?.textContent?.trim() ?? ""
  const description = metadata.description?.trim() ?? ""

  if (!moreButton || !details || !extract) return

  const normalize = (text: string) =>
    text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()

  const isRedundant =
    normalize(extract) === normalize(description)

  const hasAdditionalContent =
    extract.length >= Math.max(140, description.length + 80)

  if (isRedundant || !hasAdditionalContent) return

  details.textContent = extract
  moreButton.style.display = "block"
}

const showMetadataFallback = (card: HTMLDivElement): void => {
  const description = card.querySelector<HTMLElement>(
    "[data-entity-card-description]"
  )

  if (description) {
    description.textContent = "Entity on Wikidata"
    description.style.display = "block"
  }
}

export type EntityLinkingHoverController = {
  clear: () => void
}

export const setupEntityLinkingHover = (
  root: HTMLElement,
  entitiesById: Map<string, LinkedEntity>,
  loadEntityMetadata: EntityMetadataLoader,
  loadWikipediaMetadata: WikipediaMetadataLoader
): EntityLinkingHoverController => {
  let activeEntityId: string | null = null
  let card: HTMLDivElement | null = null
  let removeTimer: number | null = null
  let switchTimer: number | null = null

  const cancelRemoveCard = () => {
    if (removeTimer !== null) {
      window.clearTimeout(removeTimer)
      removeTimer = null
    }
  }

  const cancelSwitchCard = () => {
    if (switchTimer !== null) {
      window.clearTimeout(switchTimer)
      switchTimer = null
    }
  }

  const removeCard = () => {
    cancelRemoveCard()
    card?.remove()
    card = null
    activeEntityId = null
  }

  const scheduleRemoveCard = () => {
    cancelRemoveCard()

    removeTimer = window.setTimeout(() => {
      removeCard()
    }, 150)
  }

  const positionCard = (annotation: HTMLElement) => {
    if (!card) return

    const bounds = annotation.getBoundingClientRect()

    const width = card.offsetWidth
    const height = card.offsetHeight
    const padding = 12

    const left = Math.max(
      padding,
      Math.min(bounds.left, window.innerWidth - width - padding)
    )

    const below = bounds.bottom + 6
    const above = bounds.top - height - 6
    const top =
      below + height <= window.innerHeight - padding
        ? below
        : above >= padding
          ? above
          : Math.max(padding, window.innerHeight - height - padding)

    card.style.left = `${window.scrollX + left}px`
    card.style.top = `${window.scrollY + top}px`
  }

  const showCard = (
    annotation: HTMLElement,
    entityId: string,
    entity: LinkedEntity
  ) => {
    cancelRemoveCard()
    cancelSwitchCard()

    if (activeEntityId === entityId && card) {
      positionCard(annotation)
      return
    }

    removeCard()

    const currentCard = createCard(entity)

    updateConflictAlternatives(
      currentCard,
      entity,
      loadEntityMetadata
    )

    card = currentCard
    document.body.appendChild(currentCard)
    activeEntityId = entityId

    const moreButton = currentCard.querySelector<HTMLButtonElement>(
      "[data-entity-card-more]"
    )
    const details = currentCard.querySelector<HTMLElement>(
      "[data-entity-card-details]"
    )

    moreButton?.addEventListener("click", () => {
      if (!details) return

      const expanded = details.style.display !== "none"
      details.style.display = expanded ? "none" : "block"
      moreButton.textContent = expanded ? "Show more" : "Show less"
      positionCard(annotation)
    })

    currentCard.addEventListener("mouseenter", () => {
      cancelRemoveCard()
      cancelSwitchCard()
    })

    currentCard.addEventListener("mouseleave", (event) => {
      const nextAnnotation = getAnnotation(root, event.relatedTarget)

      if (nextAnnotation?.dataset.entityId === activeEntityId) return

      scheduleRemoveCard()
    })

    if (entity.qid) {
      loadEntityMetadata(entity.qid)
        .then((metadata) => {
          if (
            card !== currentCard ||
            activeEntityId !== entityId
          ) {
            return
          }

          updateCard(currentCard, entity, metadata)
          positionCard(annotation)

          if (!metadata.wikipediaUrl) return

          loadWikipediaMetadata(metadata.wikipediaUrl)
            .then((wikipedia) => {
              if (
                card !== currentCard ||
                activeEntityId !== entityId
              ) {
                return
              }

              updateWikipediaCard(currentCard, metadata, wikipedia)
              positionCard(annotation)
            })
            .catch(() => {
              // Wikipedia is optional; keep the Wikidata card unchanged.
            })
        })
        .catch((error: unknown) => {
          console.error(
            "[Pipeline 2] Entity metadata failed:",
            {
              qid: entity.qid,
              error
            }
          )

          if (
            card === currentCard &&
            activeEntityId === entityId
          ) {
            showMetadataFallback(currentCard)
          }
        })
    }

    positionCard(annotation)
  }

  root.addEventListener("mouseover", (event) => {
    const annotation = getAnnotation(root, event.target)
    const entityId = annotation?.dataset.entityId

    if (!annotation || !entityId) return

    const entity = entitiesById.get(entityId)

    if (!entity) return

    if (
      card &&
      activeEntityId !== null &&
      activeEntityId !== entityId
    ) {
      cancelSwitchCard()

      switchTimer = window.setTimeout(() => {
        switchTimer = null

        if (!annotation.matches(":hover")) return

        showCard(annotation, entityId, entity)
      }, 200)

      return
    }

    showCard(annotation, entityId, entity)
  })

  root.addEventListener("mouseout", (event) => {
    const annotation = getAnnotation(root, event.target)
    const entityId = annotation?.dataset.entityId

    if (!entityId || entityId !== activeEntityId) return

    const nextTarget = event.relatedTarget

    if (
      card &&
      nextTarget instanceof Node &&
      card.contains(nextTarget)
    ) {
      return
    }

    const nextAnnotation = getAnnotation(root, nextTarget)

    if (nextAnnotation?.dataset.entityId === entityId) return

    scheduleRemoveCard()
  })

  return {
    clear: () => {
      cancelSwitchCard()
      removeCard()
    }
  }
}
