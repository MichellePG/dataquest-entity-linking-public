import type { LinkedEntity } from "~types/entityLinking"

const getAnnotation = (
  root: HTMLElement,
  target: EventTarget | null
): HTMLElement | null => {
  if (!(target instanceof Element)) return null

  const annotation = target.closest<HTMLElement>("[data-entity-linking]")

  return annotation && root.contains(annotation) ? annotation : null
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

  const title = document.createElement("div")
  title.textContent = entity.mention
  title.style.fontSize = "16px"
  title.style.fontWeight = "600"
  title.style.lineHeight = "1.3"

  const description = document.createElement("div")
  description.textContent = "Entity on Wikidata"
  description.style.marginTop = "4px"
  description.style.fontSize = "14px"
  description.style.lineHeight = "1.4"
  description.style.color = "#54595d"

  card.appendChild(title)
  card.appendChild(description)

  if (entity.qid) {
    const footer = document.createElement("div")
    footer.style.marginTop = "10px"
    footer.style.paddingTop = "8px"
    footer.style.borderTop = "1px solid #eaecf0"
    footer.style.fontSize = "13px"

    const wikidataLink = document.createElement("a")
    wikidataLink.textContent = `Wikidata · ${entity.qid}`
    wikidataLink.href = `https://www.wikidata.org/wiki/${entity.qid}`
    wikidataLink.target = "_blank"
    wikidataLink.rel = "noopener noreferrer"
    wikidataLink.style.color = "#3366cc"
    wikidataLink.style.textDecoration = "none"
    wikidataLink.style.cursor = "pointer"

    footer.appendChild(wikidataLink)
    card.appendChild(footer)
  }

  return card
}

export const setupEntityLinkingHover = (
  root: HTMLElement,
  entitiesById: Map<string, LinkedEntity>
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

      card = createCard(entity)
      document.body.appendChild(card)
      activeEntityId = entityId

      card.addEventListener("mouseenter", () => {
        cancelRemoveCard()
      })

      card.addEventListener("mouseleave", (event) => {
        const nextAnnotation = getAnnotation(root, event.relatedTarget)

        if (nextAnnotation?.dataset.entityId === activeEntityId) return

        scheduleRemoveCard()
      })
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
