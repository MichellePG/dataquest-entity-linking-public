export type DomTextRange = {
  node: Text
  start: number
  end: number
}

export type DomTextMap = {
  text: string
  ranges: DomTextRange[]
}

export const getDomTextRanges = (root: Node): DomTextRange[] => {
  const ranges: DomTextRange[] = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let offset = 0
  let node = walker.nextNode()

  while (node) {
    const textNode = node as Text
    const start = offset

    offset += textNode.data.length
    ranges.push({ node: textNode, start, end: offset })
    node = walker.nextNode()
  }

  return ranges
}

export const getDomTextMap = (
  roots: Node[],
  separator = "\n\n"
): DomTextMap => {
  const ranges: DomTextRange[] = []
  const textParts: string[] = []
  let offset = 0

  roots.forEach((root, index) => {
    const rootRanges = getDomTextRanges(root)
    const rootText = rootRanges.map(({ node }) => node.data).join("")

    rootRanges.forEach(({ node, start, end }) => {
      ranges.push({
        node,
        start: offset + start,
        end: offset + end
      })
    })

    textParts.push(rootText)
    offset += rootText.length

    if (index < roots.length - 1) {
      offset += separator.length
    }
  })

  return {
    text: textParts.join(separator),
    ranges
  }
}

export const getRangeFromOffsets = (
  ranges: DomTextRange[],
  start: number,
  end: number
): Range | null => {
  if (!Number.isInteger(start) || !Number.isInteger(end)) return null
  if (start < 0 || end <= start) return null

  const textLength = ranges.at(-1)?.end ?? 0

  if (end > textLength) return null

  const startRange = ranges.find(
    (range) => start >= range.start && start < range.end
  )
  const endRange = ranges.find(
    (range) => end > range.start && end <= range.end
  )

  if (!startRange || !endRange) return null

  const ownerDocument = startRange.node.ownerDocument

  if (!ownerDocument) return null

  try {
    const range = ownerDocument.createRange()

    range.setStart(startRange.node, start - startRange.start)
    range.setEnd(endRange.node, end - endRange.start)
    return range
  } catch {
    return null
  }
}

export const clearEntityLinkingAnnotations = (
  root: ParentNode
): number => {
  const annotations = Array.from(
    root.querySelectorAll<HTMLElement>('span[data-entity-linking="true"]')
  )

  const affectedParents = new Set<Node>()

  for (const annotation of annotations) {
    const parent = annotation.parentNode
    if (!parent) continue

    while (annotation.firstChild) {
      parent.insertBefore(annotation.firstChild, annotation)
    }

    parent.removeChild(annotation)
    affectedParents.add(parent)
  }

  for (const parent of affectedParents) {
    parent.normalize()
  }

  return annotations.length
}

const getAnnotationBackgroundStyle = (
  element: Element
): { neutral: string; intensity: number } => {
  let current: Element | null = element

  while (current) {
    const background = getComputedStyle(current).backgroundColor

    const match = background.match(
      /^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/
    )

    if (match) {
      const components = match.slice(1, 4).map(Number)
      const alpha = background.startsWith("rgba(")
        ? Number(background.split(",").at(-1)?.replace(")", "").trim())
        : 1

      if (alpha === 1) {
        const [red, green, blue] = components
        const brightness =
          0.2126 * red + 0.7152 * green + 0.0722 * blue

        const isDarkBackground = brightness < 128

        return {
          neutral: isDarkBackground ? "#ffffff" : "#000000",
          intensity: isDarkBackground ? 25 : 8
        }
      }
    }

    current = current.parentElement
  }

  return { neutral: "#000000", intensity: 8 }
}

export const annotateDomTextRange = (
  ranges: DomTextRange[],
  start: number,
  end: number,
  entityId: string,
  qid: string | null,
  status?: string | null
): boolean => {
  if (!getRangeFromOffsets(ranges, start, end)) return false

  const affectedRanges = ranges.filter(
    (range) => start < range.end && end > range.start
  )

  if (
    affectedRanges.length === 0 ||
    affectedRanges.some(
      ({ node, start, end }) =>
        !node.parentNode || node.data.length !== end - start
    )
  ) {
    return false
  }

  affectedRanges.reverse().forEach((textRange) => {
    const localStart = Math.max(start, textRange.start) - textRange.start
    const localEnd = Math.min(end, textRange.end) - textRange.start
    const { node } = textRange

    if (localEnd < node.data.length) node.splitText(localEnd)

    const fragment = localStart > 0 ? node.splitText(localStart) : node
    const annotation = node.ownerDocument.createElement("span")

    annotation.dataset.entityLinking = "true"
    annotation.dataset.entityId = entityId
    if (qid) annotation.dataset.qid = qid
    const parentElement = fragment.parentElement
    const { neutral, intensity } = parentElement
      ? getAnnotationBackgroundStyle(parentElement)
      : { neutral: "#000000", intensity: 8 }

    const isUnlinked = qid === null && status !== "conflict"
    const color = isUnlinked ? "#dc2626" : neutral
    const opacity = isUnlinked && intensity === 8 ? 12 : intensity

    const annotationBackground =
      `color-mix(in srgb, ${color} ${opacity}%, transparent)`

    annotation.style.backgroundColor = annotationBackground
    annotation.style.color = "inherit"
    annotation.style.borderRadius = "2px"
    annotation.style.cursor = "pointer"

    fragment.parentNode?.replaceChild(annotation, fragment)
    annotation.appendChild(fragment)
  })

  return true
}
