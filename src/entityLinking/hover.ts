import type {
  EntityMetadata,
  LinkedEntity
} from "~types/entityLinking"

type EntityMetadataLoader = (qid: string) => Promise<EntityMetadata>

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

  return link
}

const createCard = (entity: LinkedEntity): HTMLDivElement => {
  const card = document.createElement("div")

  card.setAttribute("data-entity-linking-card", "")
  card.style.position = "absolute"
  card.style.width = "280px"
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
  description.textContent = entity.qid
    ? "Loading entity details..."
    : "Entity on Wikidata"
  description.style.marginTop = "4px"
  description.style.fontSize = "14px"
  description.style.lineHeight = "1.4"
  description.style.color = "#54595d"

  textContent.appendChild(title)
  textContent.appendChild(description)

  const image = document.createElement("img")
  image.setAttribute("data-entity-card-image", "")
  image.alt = ""
  image.loading = "lazy"
  image.decoding = "async"
  image.style.display = "none"
  image.style.width = "72px"
  image.style.height = "72px"
  image.style.objectFit = "cover"
  image.style.borderRadius = "6px"
  image.style.flexShrink = "0"

  image.addEventListener("error", () => {
    image.style.display = "none"
  })

  content.appendChild(textContent)
  content.appendChild(image)
  card.appendChild(content)

  if (entity.qid) {
    const footer = document.createElement("div")
    footer.setAttribute("data-entity-card-footer", "")
    footer.style.display = "flex"
    footer.style.flexWrap = "wrap"
    footer.style.gap = "10px"
    footer.style.marginTop = "10px"
    footer.style.paddingTop = "8px"
    footer.style.borderTop = "1px solid #eaecf0"
    footer.style.fontSize = "13px"

    const wikidataLink = createExternalLink(
      `Wikidata · ${entity.qid}`,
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

  if (image && metadata.imageUrl) {
    image.src = metadata.imageUrl
    image.alt = metadata.label ?? entity.mention
    image.style.display = "block"
  }

  if (wikidataLink) {
    wikidataLink.href = metadata.wikidataUrl
  }

  if (wikipediaLink && metadata.wikipediaUrl) {
    wikipediaLink.href = metadata.wikipediaUrl
    wikipediaLink.style.display = "inline"
  }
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

export const setupEntityLinkingHover = (
  root: HTMLElement,
  entitiesById: Map<string, LinkedEntity>,
  loadEntityMetadata: EntityMetadataLoader
): void => {
  let activeEntityId: string | null = null
  let card: HTMLDivElement | null = null
  let removeTimer: number | null = null

  const cancelRemoveCard = () => {
    if (removeTimer !== null) {
      window.clearTimeout(removeTimer)
      removeTimer = null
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

  root.addEventListener("mouseover", (event) => {
    const annotation = getAnnotation(root, event.target)
    const entityId = annotation?.dataset.entityId

    if (!annotation || !entityId) return

    cancelRemoveCard()

    const entity = entitiesById.get(entityId)

    if (!entity) return

    if (activeEntityId !== entityId) {
      removeCard()

      const currentCard = createCard(entity)

      card = currentCard
      document.body.appendChild(currentCard)
      activeEntityId = entityId

      currentCard.addEventListener("mouseenter", () => {
        cancelRemoveCard()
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
    }

    const bounds = annotation.getBoundingClientRect()

    if (card) {
      card.style.left = `${window.scrollX + bounds.left}px`
      card.style.top = `${window.scrollY + bounds.bottom + 6}px`
    }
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
}
