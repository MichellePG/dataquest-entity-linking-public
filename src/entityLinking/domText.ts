export type DomTextRange = {
  node: Text
  start: number
  end: number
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
