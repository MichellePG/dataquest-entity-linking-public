import type { LinkedEntity } from "~types/entityLinking"

const getAnnotation = (
  root: HTMLElement,
  target: EventTarget | null
): HTMLElement | null => {
  if (!(target instanceof Element)) return null

  const annotation = target.closest<HTMLElement>("[data-entity-linking]")

  return annotation && root.contains(annotation) ? annotation : null
}

export const setupEntityLinkingHover = (
  root: HTMLElement,
  entitiesById: Map<string, LinkedEntity>
): void => {
  let activeEntityId: string | null = null
  let card: HTMLDivElement | null = null

  const removeCard = () => {
    card?.remove()
    card = null
    activeEntityId = null
  }

  root.addEventListener("mouseover", (event) => {
    const annotation = getAnnotation(root, event.target)
    const entityId = annotation?.dataset.entityId

    if (!annotation || !entityId) return

    const entity = entitiesById.get(entityId)

    if (!entity) return

    if (activeEntityId !== entityId) {
      removeCard()
      card = document.createElement("div")
      card.textContent = entity.qid
        ? `${entity.mention} (${entity.qid})`
        : entity.mention
      card.style.position = "absolute"
      card.style.padding = "4px 6px"
      card.style.background = "white"
      card.style.border = "1px solid #ccc"
      card.style.zIndex = "2147483647"
      card.style.pointerEvents = "none"
      document.body.appendChild(card)
      activeEntityId = entityId
    }

    const bounds = annotation.getBoundingClientRect()

    if (card) {
      card.style.left = `${window.scrollX + bounds.left}px`
      card.style.top = `${window.scrollY + bounds.bottom + 4}px`
    }
  })

  root.addEventListener("mouseout", (event) => {
    const annotation = getAnnotation(root, event.target)
    const entityId = annotation?.dataset.entityId

    if (!entityId || entityId !== activeEntityId) return

    const nextAnnotation = getAnnotation(root, event.relatedTarget)

    if (nextAnnotation?.dataset.entityId === entityId) return

    removeCard()
  })
}
